/**
 * What the person is using: the app in front (and, if they let it, its window's title), every few seconds, added up
 * per day. Off until the person turns it on (Settings → Privacy); kept only on this computer, in the app's data folder
 * (activity/AAAA-MM-DD.json, 30 days), and erased by "Erase history".
 *
 *   Mac      the app in front by `lsappinfo` (no permission). Window titles by System Events, which asks the person
 *            once (Automation) and needs Accessibility on (media-access.mjs).
 *   Windows  one PowerShell kept running, reading the window in front (user32) every few seconds: no permission.
 *   Linux    xdotool, where it is installed (X11; Wayland does not tell other apps' windows).
 *
 * Time while the computer is idle (no key or mouse for IDLE_S) or locked is not counted.
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const EVERY_S = 5;
export const IDLE_S = 120;
export const KEEP_DAYS = 30;
/** the titles kept per app (the longest used), so a day's file stays small */
export const TITLES_PER_APP = 40;

/** @typedef {{ app: string, title: string }} Sample */
/** @typedef {{ day: string, apps: Record<string, { seconds: number, titles: Record<string, number> }> }} Day */
/** @typedef {{ enabled: boolean, titles: boolean }} ActivitySettings */

/** @param {Date} at */
export const dayOf = (at) => `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;

/** `lsappinfo info -only name …`'s answer: `"LSDisplayName"="Safari"` → Safari. @param {string} out */
export function parseLsappinfoName(out) {
  return /"LSDisplayName"\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(out)?.[1]?.replace(/\\"/g, '"') ?? '';
}

/** `lsappinfo front`'s answer: the app's ASN (`ASN:0x0-0x1d01d:`), or '' . @param {string} out */
export const parseLsappinfoFront = (out) => /ASN:0x[0-9a-f]+-0x[0-9a-f]+:?/i.exec(out)?.[0] ?? '';

/** One line of JSON from a reader ({ app, title }), or null. @param {string} line @returns {Sample | null} */
export function parseSample(line) {
  try {
    const v = JSON.parse(line);
    const app = typeof v?.app === 'string' ? v.app.trim() : '';
    if (!app) return null;
    return { app: app.slice(0, 120), title: typeof v.title === 'string' ? v.title.trim().slice(0, 200) : '' };
  } catch { return null; }
}

/**
 * A sample's seconds added to its day (titles only when they are kept; the least used ones dropped past the limit).
 * @param {Day} day @param {Sample} sample @param {number} seconds @param {boolean} titles
 */
export function addSample(day, sample, seconds, titles) {
  const app = (day.apps[sample.app] ??= { seconds: 0, titles: {} });
  app.seconds += seconds;
  if (titles && sample.title) {
    app.titles[sample.title] = (app.titles[sample.title] ?? 0) + seconds;
    const all = Object.entries(app.titles);
    if (all.length > TITLES_PER_APP) app.titles = Object.fromEntries(all.sort((a, b) => b[1] - a[1]).slice(0, TITLES_PER_APP));
  }
  return day;
}

/** A day as a list, the most used first. @param {Day} day */
export function summary(day) {
  return Object.entries(day.apps)
    .map(([app, v]) => ({ app, seconds: Math.round(v.seconds), titles: Object.entries(v.titles).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([title, s]) => ({ title, seconds: Math.round(s) })) }))
    .sort((a, b) => b.seconds - a.seconds);
}

/** The day files older than KEEP_DAYS. @param {string[]} files @param {Date} now */
export function expired(files, now) {
  const oldest = dayOf(new Date(now.getTime() - KEEP_DAYS * 86_400_000));
  return files.filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) < oldest);
}

/** @param {string} file @param {string[]} args @param {number} [ms] @returns {Promise<string>} */
const run = (file, args, ms = 4000) => new Promise((resolve) => {
  try { execFile(file, args, { timeout: ms, windowsHide: true, maxBuffer: 1 << 20 }, (err, out) => resolve(err ? '' : String(out))); } catch { resolve(''); }
});

/* System Events: the process in front and its first window's name (needs Automation and Accessibility) */
const JXA = `const se = Application('System Events'); const p = se.applicationProcesses.whose({ frontmost: true })[0];
let t = ''; try { t = p.windows[0].name() || ''; } catch (e) {}
JSON.stringify({ app: p.displayedName ? p.displayedName() : p.name(), title: t });`;

/** The Mac's app in front (and its window's title when asked and allowed). @param {boolean} titles @returns {Promise<Sample | null>} */
async function macFront(titles) {
  if (titles) {
    const out = await run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', JXA]);
    const got = parseSample(out.trim());
    if (got) return got;
  }
  const asn = parseLsappinfoFront(await run('/usr/bin/lsappinfo', ['front']));
  if (!asn) return null;
  const app = parseLsappinfoName(await run('/usr/bin/lsappinfo', ['info', '-only', 'name', asn]));
  return app ? { app, title: '' } : null;
}

/** Linux (X11) with xdotool: the window in front's name and its program. @returns {Promise<Sample | null>} */
async function linuxFront() {
  const title = (await run('xdotool', ['getactivewindow', 'getwindowname'])).trim();
  const pid = (await run('xdotool', ['getactivewindow', 'getwindowpid'])).trim();
  let app = '';
  if (/^\d+$/.test(pid)) { try { app = readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { /* gone */ } }
  return app || title ? { app: app || title, title } : null;
}

/** The PowerShell that tells the window in front, one line of JSON every EVERY_S seconds. */
export const WINDOWS_SCRIPT = `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class LfFront {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
}
"@
$names = @{}
while ($true) {
  $h = [LfFront]::GetForegroundWindow(); $sb = New-Object System.Text.StringBuilder 512
  [void][LfFront]::GetWindowText($h, $sb, 512); $p = [uint32]0; [void][LfFront]::GetWindowThreadProcessId($h, [ref]$p)
  $app = ''
  if ($names.ContainsKey($p)) { $app = $names[$p] } else {
    try { $pr = Get-Process -Id $p -ErrorAction Stop; $app = $pr.ProcessName; try { $d = $pr.MainModule.FileVersionInfo.FileDescription; if ($d) { $app = $d } } catch {} } catch {}
    $names[$p] = $app
  }
  [Console]::Out.WriteLine((@{ app = $app; title = $sb.ToString() } | ConvertTo-Json -Compress)); [Console]::Out.Flush()
  Start-Sleep -Seconds ${EVERY_S}
}`;

/**
 * @param {{ dir: string, idleSeconds: () => number, locked?: () => boolean, onChange?: (snapshot: ReturnType<ReturnType<typeof createActivityMonitor>['snapshot']>) => void,
 *           log?: (line: string) => void, platform?: string, now?: () => Date }} opts
 */
export function createActivityMonitor({ dir, idleSeconds, locked = () => false, onChange = () => {}, log = () => {}, platform = process.platform, now = () => new Date() }) {
  const settingsFile = join(dir, 'settings.json');
  /** @type {ActivitySettings} */
  let settings = { enabled: false, titles: false };
  try { const raw = JSON.parse(readFileSync(settingsFile, 'utf8')); settings = { enabled: raw.enabled === true, titles: raw.titles === true }; } catch { /* first time: off */ }
  /** @type {Day | null} */
  let today = null;
  /** @type {Sample | null} */
  let current = null;
  let last = 0;
  let dirty = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;
  /** @type {ReturnType<typeof setInterval> | null} */
  let flushTimer = null;
  /** @type {import('node:child_process').ChildProcess | null} */
  let ps = null;
  let reading = false;

  const fileOf = (day) => join(dir, `${day}.json`);
  /** @param {string} day @returns {Day} */
  const load = (day) => { try { const v = JSON.parse(readFileSync(fileOf(day), 'utf8')); if (v && v.apps) return { day, apps: v.apps }; } catch { /* none */ } return { day, apps: {} }; };
  const flush = () => {
    if (!today || !dirty) return;
    try { mkdirSync(dir, { recursive: true }); writeFileSync(fileOf(today.day), JSON.stringify(today)); dirty = false; } catch (e) { log(`activity: ${/** @type {Error} */ (e).message}\n`); }
  };
  const prune = () => {
    try { for (const f of expired(readdirSync(dir), now())) rmSync(join(dir, f), { force: true }); } catch { /* no folder yet */ }
  };

  /** A sample taken: the seconds since the last one go to what was in front then (not while idle or locked). @param {Sample | null} sample */
  const took = (sample) => {
    const at = now();
    const t = at.getTime();
    const away = idleSeconds() >= IDLE_S || locked();
    if (current && last && !away) {
      const seconds = Math.min((t - last) / 1000, EVERY_S * 3);
      const day = dayOf(at);
      if (!today || today.day !== day) { flush(); today = load(day); }
      addSample(today, current, seconds, settings.titles);
      dirty = true;
    }
    current = away ? null : sample;
    last = t;
    onChange(snapshot());
  };

  const poll = async () => {
    if (reading) return;
    reading = true;
    try { took(platform === 'darwin' ? await macFront(settings.titles) : platform === 'linux' ? await linuxFront() : null); } finally { reading = false; }
  };

  const startWindows = () => {
    const encoded = Buffer.from(WINDOWS_SCRIPT, 'utf16le').toString('base64');
    ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    let rest = '';
    ps.stdout?.setEncoding('utf8');
    ps.stdout?.on('data', (chunk) => {
      rest += chunk;
      const lines = rest.split(/\r?\n/);
      rest = lines.pop() ?? '';
      for (const line of lines) { const s = parseSample(line); if (s) took(settings.titles ? s : { app: s.app, title: '' }); }
    });
    ps.on('exit', (code) => { log(`activity: reader ended (${code})\n`); ps = null; if (settings.enabled && timer) setTimeout(() => { if (settings.enabled && !ps) startWindows(); }, 10_000); });
  };

  const start = () => {
    if (timer || ps) return;
    prune();
    today = load(dayOf(now()));
    current = null; last = 0;
    if (platform === 'win32') { startWindows(); timer = setInterval(() => {}, 60_000); }
    else { timer = setInterval(() => void poll(), EVERY_S * 1000); void poll(); }
    flushTimer = setInterval(flush, 60_000);
    log('activity: on\n');
  };
  const stop = () => {
    if (timer) clearInterval(timer);
    if (flushTimer) clearInterval(flushTimer);
    timer = null; flushTimer = null;
    if (ps) { const p = ps; ps = null; try { p.kill(); } catch { /* gone */ } }
    flush();
    current = null; last = 0;
  };

  function snapshot() {
    const day = today && today.day === dayOf(now()) ? today : load(dayOf(now()));
    return { ...settings, platform, now: settings.enabled ? current : null, today: summary(day) };
  }

  /** @param {Partial<ActivitySettings>} next */
  function set(next) {
    if (typeof next.titles === 'boolean') settings.titles = next.titles;
    if (typeof next.enabled === 'boolean') settings.enabled = next.enabled;
    try { mkdirSync(dir, { recursive: true }); writeFileSync(settingsFile, JSON.stringify(settings)); } catch { /* kept for this run */ }
    if (settings.enabled) start(); else stop();
    const s = snapshot();
    onChange(s);
    return s;
  }

  /** Every day's file gone (the settings stay). */
  function erase() {
    try { for (const f of readdirSync(dir)) if (/^\d{4}-\d{2}-\d{2}\.json$/.test(f)) rmSync(join(dir, f), { force: true }); } catch { /* none */ }
    today = { day: dayOf(now()), apps: {} };
    dirty = false;
    const s = snapshot();
    onChange(s);
    return s;
  }

  /** A day kept (AAAA-MM-DD), as a list. @param {string} day */
  const dayList = (day) => (/^\d{4}-\d{2}-\d{2}$/.test(day) && existsSync(fileOf(day)) ? summary(load(day)) : []);

  if (settings.enabled) start();
  return { snapshot, set, erase, day: dayList, stop, flush, _took: took };
}
