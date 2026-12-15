/**
 * Lopes.Film for desktop: one window of tabs, a project in each, a chat on the left and Studio on the right, one page
 * per tab (tabs.mjs). A project is picked in Studio's projects window (the tabs' `+`), and its tab opens; with no tab
 * open, the window's page is the projects (HOME).
 *
 * Studio is the open-source one (the `lopesfilm` package), run in a utility process (studio.mjs). It serves the
 * window's page: Studio's editor, built together with the chat beside it (shell/), on Studio's own origin, so the
 * editor works as it does in a browser and the chat is a column of the same page. What happens between them happens
 * in the page (shell/bridge.ts); this process does what only the app can: the window, the agents, files on the disk,
 * ffmpeg, updates (preload.cjs). The window opens on the Projects.
 */
import { BaseWindow, Menu, Notification, WebContentsView, app, clipboard, contentTracing, dialog, ipcMain, nativeImage, nativeTheme, powerMonitor, safeStorage, screen, session, shell } from 'electron';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { migrateLegacyHome, seedProviders } from './legacy-home.mjs';
import { fileURLToPath } from 'node:url';
import { FLAVOR, IDENTITY, PRODUCT_NAME } from './flavor.mjs';
import { folderDialogOptions, programDialogOptions } from './folder-dialog.mjs';
import { childEnvironment, lastPathSource, loginShellEnvironment } from './environment.mjs';
import { gatherAppReport } from './app-report.mjs';
import { startWindowStudio } from './studio.mjs';
import { CHAT_MIN, STUDIO_MIN, WINDOW_MIN, placeOnDisplays, readWindowState, writeWindowState } from './window-state.mjs';
import { createPagePresentation, paintPage, preparePage, revealPage, syncPagePointer } from './page-presentation.mjs';
import { closeTabOrWindow, keepWindowOnClose, quitAfterStudio } from './window-lifecycle.mjs';
import { appLanguage } from './i18n/language.mjs';
import { applicationMenuTemplate } from './menu.mjs';
import { registerLocalAgentIpc } from './local-agents-ipc.mjs';
import { readPreferences, registerChatIpc } from './chat-ipc.mjs';
import { registerSkillsIpc } from './skills-ipc.mjs';
import { createRoster } from './agent-roster.mjs';
import { setAuthTrace, setClaudeTeam, AGENTS, checkAgentProgram, closeEverySession, closeEverySessionGently, diagnoseAgent, forgetAgentStatus, ensureGitBash, installClaudeCodeQuietly, listAgents, localAgent, openAgentInstaller, openAgentSignIn, setChosenPaths, setClaudeAccount, signOutAgent } from './agents.mjs';
import { agentUsage, forgetAgentUsage } from './agent-usage.mjs';
import { claudeUsage } from './claude-usage.mjs';
import { installLopesfilmCommand } from './lopesfilm-command.mjs';
import { keepTaskbarPin } from './taskbar-pin.mjs';
import { startUpdates } from './updates.mjs';
import { stepAside } from './update-launch.mjs';
import { ensureFfmpeg, ffmpegDir, ffmpegDownloadable, ffmpegIn, ffmpegOnPath, ffmpegPlan } from './ffmpeg-runtime.mjs';
import { PATH_SEP } from './environment.mjs';
import { firstWindowsApps } from './windows-apps.mjs';
import { createTabs, projectGone } from './tabs.mjs';
import { turnNotice } from './turn-notices.mjs';
import { playSound } from './sound-player.mjs';
import { noteStop, restartDelay } from './studio-restart.mjs';
import * as mediaAccess from './media-access.mjs';
import { createTrace } from './claude-trace.mjs';
import { createActivityMonitor } from './activity-monitor.mjs';
import { setSearchHost } from './search-window.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const mac = process.platform === 'darwin';
const windows = process.platform === 'win32';

/* HTML-in-Canvas in Studio's viewer, as in the renderer (the `lopesfilm` package's src/host.mjs) */
app.commandLine.appendSwitch('enable-blink-features', 'CanvasDrawElement');
if (mac) {
  /* Flush small Canvas2D batches: blur on hundreds of strokes otherwise queues gigabytes of intermediate
     textures. Keep GPU canvas-to-WebGL uploads fast without changing the rest of Graphite's batching. */
  const features = app.commandLine.getSwitchValue('enable-features');
  app.commandLine.appendSwitch('enable-features', [
    features,
    'Canvas2DAutoFlushParams:max_recorded_op_graphite_kb/4',
  ].filter(Boolean).join(','));
} else {
  app.commandLine.appendSwitch('disable-skia-graphite');
}

/* each flavour its own name, data folder and single-instance lock (flavor.mjs) */
app.setName(PRODUCT_NAME);
/* Windows shows a notification only for the app ID the Start menu shortcut carries: the installer's appId (release.mjs) */
if (windows) app.setAppUserModelId(IDENTITY.bundleId);
app.setPath('userData', IDENTITY.userData ?? join(app.getPath('appData'), PRODUCT_NAME));
const DATA = app.getPath('userData');
const LOGS = join(DATA, 'logs');
mkdirSync(LOGS, { recursive: true });
const log = (line) => { try { appendFileSync(join(LOGS, 'studio.log'), line); } catch { /* no log */ } };

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else if (mac && app.isPackaged && stepAside({ dir: DATA, version: app.getVersion(), bundleId: IDENTITY.bundleId, execPath: process.execPath, argv: process.argv })) {
  /* opened while the update quitting started is being installed: running now would stop it, so the new version opens
     when it is done (update-launch.mjs) */
  app.exit(0);
} else {
  app.on('second-instance', () => focusWindow());
  app.whenReady().then(start).catch((error) => {
    console.error(error);
    app.exit(1);
  });
}

/** @type {BaseWindow | null} */
let win = null;
/** @type {ReturnType<typeof createTabs> | null} */
let tabs = null;
/** the page of each tab that has one (a tab left behind long enough has none until it is shown again) */
/** @type {Map<string, WebContentsView>} */
const views = new Map();
let pagePresentation = null;
/** the page in front */
const activeView = () => views.get(pagePresentation?.currentId() ?? tabs?.activeId() ?? HOME) ?? null;
/** something every page is told (the theme, an update, the agents…) */
const broadcast = (channel, value) => { for (const v of views.values()) if (!v.webContents.isDestroyed()) v.webContents.send(channel, value); };
/** the tab whose page this is, or null */
const tabOf = (contents) => { for (const [id, v] of views) if (v.webContents === contents) return id; return null; };
/** a tab behind for this long lets its page go (it comes back when shown), unless an agent works in it or it exports */
const IDLE_PAGE_MS = 5 * 60_000;
/** How long the tabs of projects gone are gathered before they close together (several pages told at once). */
const GONE_TOGETHER_MS = 150;
/** @type {Awaited<ReturnType<typeof startWindowStudio>> | null} */
let studio = null;
let state = readWindowState(DATA);
let theme = 'dark';
/** whether Studio has ffmpeg: true, false, { state: 'downloading', progress } or { state: 'failed', message } (null: not known yet) */
let ffmpegFound = null;
/** ffmpeg is being downloaded (ffmpeg-runtime.mjs): Studio's "not found" at its start is not the last word */
let ffmpegFetching = false;
const tellFfmpeg = (state) => { ffmpegFound = state; broadcast('desktop:ffmpeg', state); };
/** @type {ReturnType<typeof startUpdates> | null} */
let updates = null;
let quitting = false;
let cancelWindowClose = () => {};
/** @type {ReturnType<typeof registerLocalAgentIpc> | null} */
let localAgents = null;
/** @type {ReturnType<typeof createRoster> | null} */
let roster = null;
/** what the person is using (activity-monitor.mjs): off until turned on in Settings → Privacy */
/** @type {ReturnType<typeof createActivityMonitor> | null} */
let activity = null;
let screenLocked = false;

/** the board Studio's panes sit on (its --bg-app), so the window never flashes another color */
const BACKGROUND = { light: '#e4e4e8', dark: '#141414' };

function focusWindow() {
  if (!win) return;
  cancelWindowClose();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

/** Each page fills the window (only the one in front shows). */
function layout() {
  if (!win) return;
  const { width, height } = win.getContentBounds();
  for (const v of views.values()) v.setBounds({ x: 0, y: 0, width, height });
}

function saveState() {
  if (!win) return;
  const maximized = win.isMaximized() || win.isFullScreen();
  state = { ...state, maximized, bounds: maximized ? state.bounds : win.getNormalBounds(), ...(tabs ? { tabs: tabs.saved() } : {}) };
  try { writeWindowState(DATA, state); } catch { /* kept until next time */ }
}

/** Links out of the page open in the person's browser; the page never navigates away from Studio. */
/**
 * Ctrl+Alt+Shift+P anywhere in the app: 15 s of what the app does, recorded the way Chrome's performance panel does,
 * written to logs/performance-<time>.json (a file to send when the app is slow: it shows where each frame went).
 */
let tracing = false;
function recordPerformance() {
  if (tracing) return;
  tracing = true;
  const say = (body) => { try { new Notification({ title: PRODUCT_NAME, body, icon: toastIcon() }).show(); } catch { /* no notifications */ } };
  const file = join(LOGS, `performance-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  contentTracing.startRecording({
    included_categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame',
      'disabled-by-default-devtools.timeline.stack', 'v8.execute', 'disabled-by-default-v8.cpu_profiler', 'blink.user_timing', 'toplevel', 'gpu', 'cc', 'latencyInfo'],
  }).then(() => {
    say('Gravando o desempenho por 15 s: use o app como sempre (toque, arraste, corte).');
    setTimeout(() => {
      contentTracing.stopRecording(file).then((saved) => { tracing = false; log(`performance recorded: ${saved}\n`); say(`Desempenho gravado em ${saved}`); shell.showItemInFolder(saved); },
        (e) => { tracing = false; log(`performance not recorded: ${e?.message ?? e}\n`); });
    }, 15_000);
  }, (e) => { tracing = false; log(`performance not recorded: ${e?.message ?? e}\n`); });
}

/** An address on this computer: Studio's (on any port), never sent to the person's browser. */
const LOOPBACK = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/i;

function guard(contents, allowed) {
  contents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.control && input.alt && input.shift && input.code === 'KeyP') { event.preventDefault(); recordPerformance(); }
  });
  contents.setWindowOpenHandler(({ url }) => {
    /* the timeline in a window of its own (studio ui lib/timeline-window): Studio's page, framed, where it was last */
    if (allowed(url) && new URL(url).searchParams.get('pane') === 'timeline') {
      const fallback = { width: 1400, height: 420 };
      const bounds = state.timelineBounds ? placeOnDisplays(state.timelineBounds, screen.getAllDisplays(), { ...state.timelineBounds }) : fallback;
      return { action: 'allow', overrideBrowserWindowOptions: { ...bounds, minWidth: 480, minHeight: 200, title: PRODUCT_NAME, backgroundColor: BACKGROUND[theme], autoHideMenuBar: true, ...(windows ? { icon: here('../build/icon.png') } : {}) } };
    }
    /* a page of Studio's own (a link that opens in a new tab: a file, a preview, the film's page) opens in a window of
       the app, never as a browser tab on localhost; another address on this computer is not opened at all */
    if (allowed(url)) return { action: 'allow', overrideBrowserWindowOptions: { width: 1280, height: 800, title: PRODUCT_NAME, backgroundColor: BACKGROUND[theme], autoHideMenuBar: true, ...(windows ? { icon: here('../build/icon.png') } : {}) } };
    if (LOOPBACK.test(url)) { log(`page: kept from the browser: ${url.replace(/key=[^&]+/, 'key=…')}\n`); return { action: 'deny' }; }
    if (/^(https?|mailto):/i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  contents.on('did-create-window', (child, details) => {
    guard(child.webContents, allowed);
    /* where the timeline's window was is kept; another page's window is not */
    if (!/[?&]pane=timeline(&|$)/.test(details?.url ?? '')) return;
    const keep = () => { if (!child.isDestroyed() && !child.isMinimized()) { state = { ...state, timelineBounds: child.getNormalBounds() }; saveState(); } };
    child.on('moved', keep);
    child.on('resized', keep);
    child.on('close', keep);
  });
  contents.on('will-navigate', (event, url) => {
    if (allowed(url)) return;
    event.preventDefault();
    if (LOOPBACK.test(url)) return;
    if (/^(https?|mailto):/i.test(url)) void shell.openExternal(url);
  });
  contents.on('will-attach-webview', (event) => event.preventDefault());
}

/** IPC only from a tab's page, its own main frame. */
const windowState = () => ({ maximized: Boolean(win?.isMaximized()), fullScreen: Boolean(win?.isFullScreen()) });
const fromPage = (event) => tabOf(event.sender) != null && event.senderFrame === event.sender.mainFrame;

/** A page for a tab: Studio's editor at its project (or its launcher), on Studio's origin. */
function makeView(tabId) {
  const v = new WebContentsView({
    webPreferences: {
      preload: here('./preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
      autoplayPolicy: 'no-user-gesture-required',
      devTools: !app.isPackaged,
    },
  });
  v.setBackgroundColor(BACKGROUND[theme]);
  // A newly attached view must not cover the current page with its initial blank frame.
  v.setVisible(false);
  views.set(tabId, v);
  win.contentView.addChildView(v);
  const { width, height } = win.getContentBounds();
  v.setBounds({ x: 0, y: 0, width, height });
  guard(v.webContents, (url) => Boolean(studio) && url.startsWith(`${studio.origin}/`));
  /* what went wrong with the page, for the log (logs/studio.log) */
  v.webContents.on('render-process-gone', (_event, details) => log(`page: renderer gone (${details.reason}, ${details.exitCode})\n`));
  v.webContents.on('did-fail-load', (_event, code, description, url, mainFrame) => { if (mainFrame && code !== -3 && pagePresentation?.wantedId() === tabId) log(`page: ${description} (${code}) loading ${url.replace(/key=[^&]+/, 'key=…')}\n`); });
  v.webContents.on('unresponsive', () => log('page: not responding\n'));
  /* the page gone (a crash): it comes back where it was; the agents' turns go on in this process meanwhile */
  v.webContents.on('render-process-gone', (_event, details) => { if (details.reason !== 'clean-exit' && !quitting) setTimeout(() => { if (!v.webContents.isDestroyed()) v.webContents.reload(); }, 500); });
  return v;
}

/** The page shown when no tab is open: Studio's projects (`/` with tabs). */
const HOME = 'home';
/** Where a tab's page opens: its project (no tab: the projects). */
const pageAddress = (tab, path = null) => `${studio.origin}/open?key=${studio.key}&to=${encodeURIComponent(path ?? (tab ? `/projects/${encodeURIComponent(tab.projectId)}` : '/'))}`;

/** Every page told of the tabs as they are now; kept for next time. */
function tellTabs() {
  if (!tabs) return;
  broadcast('desktop:tabs', tabs.list());
  saveState();
}

function presentation() {
  if (pagePresentation) return pagePresentation;
  const frameOptions = id => ({ readySelector: id === HOME ? '[data-titlebar]' : `[data-project-tab="${id}"], [data-page-ready="error"]` });
  const stage = (id, v, paint) => {
    // Restoring a hidden NSView invalidates its old surface. Refresh it underneath the outgoing page first.
    win.contentView.addChildView(v, 0);
    v.setVisible(true);
    v.webContents.setBackgroundThrottling(false);
    if (win.isFocused()) syncPagePointer(v.webContents, screen.getCursorScreenPoint(), win.getContentBounds());
    const settle = (failed = false) => {
      if (v.webContents.isDestroyed()) return;
      const current = pagePresentation?.currentId() === id;
      if (failed || current || pagePresentation?.wantedId() !== id) v.webContents.setBackgroundThrottling(true);
      if (!current && (failed || pagePresentation?.wantedId() !== id)) v.setVisible(false);
    };
    // Keep the destination painting until present() raises it; throttling it while still occluded can invalidate
    // the refreshed surface again. Obsolete/failed requests go back to sleep without ever being exposed.
    return paint().then(value => { settle(); return value; }, error => { settle(true); throw error; });
  };
  return pagePresentation ??= createPagePresentation({
    fallback: HOME,
    prepare(id) {
      const v = makeView(id);
      const url = pageAddress(id === HOME ? null : tabs?.get(id));
      // A covered Windows view can stop drawing. Load its document and let it paint after it is raised.
      const ready = windows
        ? preparePage(v.webContents, url, { waitForPaint: false })
        : stage(id, v, () => preparePage(v.webContents, url, frameOptions(id)));
      return { view: v, ready };
    },
    resume: windows ? undefined : (id, v) => stage(id, v, () => paintPage(v.webContents, frameOptions(id))),
    present(_id, v) {
      if (!win) return;
      revealPage(win.contentView, v, views.values());
      if (!windows) v.webContents.setBackgroundThrottling(true);
      /* Windows: a view just raised can stay blank until the next input event ("it opens when I press another button"):
         ask it to paint again right after it is shown, and twice more while it settles */
      if (windows) for (const ms of [0, 80, 300]) setTimeout(() => { if (!v.webContents.isDestroyed()) v.webContents.invalidate(); }, ms);
      /* the pages now behind it are told: one waiting to be covered (its projects window opening another tab) is done */
      for (const page of views.values()) if (page !== v && !page.webContents.isDestroyed()) page.webContents.send('desktop:tabs:covered');
    },
    discard: destroyView,
    onError: (error) => { if (!quitting) log(`page: could not prepare replacement (${String(error.message).replace(/key=[^&\s)]+/g, 'key=…')})\n`); },
  });
}

/** Keep only the lightweight projects page ready, without focusing it. */
function warmHome() {
  if (!tabs || !win || quitting) return;
  void presentation().warm(HOME);
}

/** A ready page replaces the old frame; a cold page is prepared before it covers it. */
function showPage(id) {
  if (!win || !studio) return Promise.resolve(false);
  return presentation().show(id).then((shown) => { if (shown && id !== HOME) warmHome(); return shown; });
}

/** Bring a tab to the front. */
function showTab(id) {
  if (!tabs || !tabs.activate(id)) return;
  showPage(id);
  tellTabs();
}

/** A project's tab (in front if it is open already). */
function newTab(projectId) {
  if (!tabs || typeof projectId !== 'string' || !projectId) return;
  showTab(tabs.open({ projectId }).id);
}

/** Let a tab's page go: closed, or behind too long (the tab stays). */
function destroyView(id) {
  const v = views.get(id);
  if (!v) return;
  views.delete(id);
  win?.contentView.removeChildView(v);
  if (!v.webContents.isDestroyed()) v.webContents.close();
}

function dropView(id) { if (pagePresentation) pagePresentation.drop(id); else destroyView(id); }

/** Close a tab; one whose agent is still at work, only once the person says so. */
async function closeTab(id) {
  if (!tabs || !win) return;
  const tab = tabs.get(id);
  if (!tab) return;
  if (tab.working) {
    const { response } = await dialog.showMessageBox(win, {
      type: 'warning', buttons: ['Close Tab', 'Cancel'], defaultId: 1, cancelId: 1,
      message: 'An agent is still working in this project.', detail: 'Closing the tab stops it.',
    });
    if (response !== 0) return;
  }
  const next = tabs.close(id);
  presentation().retire(id);
  if (next) showTab(next.id);
  else { showPage(HOME); tellTabs(); }
}

/**
 * Projects gone (deleted, here or elsewhere; their folders gone): their tabs close without asking, all those told within
 * a moment together, so the front never lands on a tab about to close, and none can be opened again (tabs.mjs
 * `closeProjects`). Each page of such a project says so, and the page that deleted them says which.
 */
const goneProjects = new Set();
let goneTimer = /** @type {NodeJS.Timeout | null} */ (null);
function projectsGone(/** @type {string[]} */ projectIds) {
  for (const id of projectIds) if (typeof id === 'string' && id) goneProjects.add(id);
  if (!goneTimer) goneTimer = setTimeout(closeGoneTabs, GONE_TOGETHER_MS);
}
function closeGoneTabs() {
  goneTimer = null;
  const ids = [...goneProjects];
  goneProjects.clear();
  if (!tabs || !win || !ids.length) return;
  const { closed, front } = tabs.closeProjects(ids);
  if (!closed.length) return;
  for (const id of closed) presentation().retire(id);
  if (front) showTab(front.id);
  else { showPage(HOME); tellTabs(); }
}

/**
 * Studio's "open this project" (`lopesfilm open`, File › Open Project…), heard by every page at once: once only. Its
 * tab comes to the front, opened if it is not.
 */
let lastOpen = { to: '', at: 0 };
function openInTabs(to) {
  if (!tabs || typeof to !== 'string') return;
  if (to === lastOpen.to && Date.now() - lastOpen.at < 2000) return;
  lastOpen = { to, at: Date.now() };
  const projectId = /^\/projects\/([\w-]+)/.exec(to)?.[1] ?? null;
  if (projectId) newTab(projectId);
}

/**
 * The window always opens on the Projects, never in the project last worked on: no tab is brought back (the person opens
 * what they want from the list).
 */
async function openTabs() {
  tabs = createTabs({ saved: null });
  showPage(HOME);
  tellTabs();
}

/** The projects the chat's agents work in, and wait for an answer in, by Studio's ids (from their folders), on each tab. */
let projectPaths = new Map();
/* one folder however it is written (Windows: C:\ or c:\, a slash at the end): an agent's folder must find its tab */
const folderKey = (/** @type {string} */ path) => { const r = resolve(String(path)).replace(/[\\/]+$/, ''); return process.platform === 'win32' ? r.toLowerCase() : r; };
const listProjects = async () => new Map((await studioApi('/api/projects').catch(() => ({ projects: [] }))).projects.map((p) => [folderKey(p.path), p.id]));
const agentFolders = { working: /** @type {string[]} */ ([]), asking: /** @type {string[]} */ ([]) };
async function tellTabsWorking({ working = agentFolders.working, asking = agentFolders.asking } = {}) {
  Object.assign(agentFolders, { working, asking });
  if (!tabs) return;
  if ([...working, ...asking].some((f) => !projectPaths.has(folderKey(f)))) projectPaths = await listProjects();
  const ids = (folders) => folders.map((f) => projectPaths.get(folderKey(f))).filter(Boolean);
  if (tabs.setAgents(ids(agentFolders.working), ids(agentFolders.asking))) tellTabs();
}

async function studioApi(path, method = 'GET', body = undefined) {
  const res = await fetch(`${studio.origin}${path}`, {
    method,
    headers: { 'x-studio-key': studio.key, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Studio answered ${res.status}`);
  return res.json();
}

/**
 * A folder picked by the person (null: cancelled): with no options, one to open as a project (any folder: one not yet
 * a project becomes one); with Studio's own words and starting folder, any other (see folder-dialog.mjs).
 */
async function pickFolder(options) {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, folderDialogOptions(options));
  return canceled || !filePaths[0] ? null : filePaths[0];
}

/** File › Open Project…: the folder picked, shown in the window (Studio switches its pages to it). */
async function openProjectFolder() {
  const folder = await pickFolder();
  if (!folder || !studio) return;
  try {
    await studioApi('/api/open', 'POST', { path: folder, fallback: 0 });
    focusWindow();
  } catch (error) {
    void dialog.showMessageBox(win, { type: 'warning', message: 'This folder can’t be opened as a project.', detail: error.message });
  }
}

/* the own key, sealed with the system's keychain where there is one (macOS Keychain, Windows DPAPI) */
const seal = (text) => (safeStorage.isEncryptionAvailable() ? Buffer.concat([Buffer.from('enc:'), safeStorage.encryptString(text)]) : Buffer.from(`raw:${text}`));
const unseal = (data) => {
  const kind = data.subarray(0, 4).toString();
  return kind === 'enc:' ? safeStorage.decryptString(data.subarray(4)) : data.subarray(4).toString();
};

/** The page's theme (Studio's), for the window behind it and the system's menus and dialogs. */
function setTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  nativeTheme.themeSource = theme;
  win?.setBackgroundColor(BACKGROUND[theme]);
  for (const v of views.values()) v.setBackgroundColor(BACKGROUND[theme]);
}

/**
 * Windows shows a toast only for an app ID it knows: the one a Start menu shortcut carries or one registered under
 * HKCU\\Software\\Classes\\AppUserModelId. The installer makes the shortcut; this makes sure of both on every start, so a
 * copy that was moved, repaired, or run from a folder still has notifications. Quiet: a failure only goes to the log.
 */
/** the brand's icon for notifications: as a picture for the toast itself, and as a file on disk for Windows (it cannot read the app's archive) */
const TOAST_ICON = here('../build/icon.png');
const toastIcon = () => { try { const img = nativeImage.createFromPath(TOAST_ICON); return img.isEmpty() ? undefined : img; } catch { return undefined; } };

/**
 * The taskbar shows a pin from what Explorer read at its own start (the shortcut in User Pinned\TaskBar and the Taskband
 * key), so a shortcut put back in the folder does not show until Explorer starts again. With the app pinned ('kept'), the
 * Taskband key is exported beside the copy of the shortcut; after an update that took the pin ('restored'), Explorer is
 * closed, the key imported and Explorer started again (a second of flicker, once per update; windows already open reopen
 * on their own, as after a crash). Quiet: a failure only goes to the log.
 * @param {'kept' | 'restored' | 'none'} kept
 */
function refreshTaskband(kept) {
  const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Taskband';
  const file = join(DATA, 'taskbar-pin', 'taskband.reg');
  const run = (/** @type {string} */ cmd, /** @type {string[]} */ args) => { try { execFileSync(cmd, args, { windowsHide: true, timeout: 15000, stdio: 'ignore' }); return true; } catch { return false; } };
  if (kept === 'kept') { if (!run('reg', ['export', key, file, '/y'])) log('taskbar: the Taskband key could not be exported\n'); return; }
  if (kept !== 'restored' || !existsSync(file)) return;
  run('taskkill', ['/F', '/IM', 'explorer.exe']);
  const imported = run('reg', ['import', file]);
  spawn(join(process.env.WINDIR ?? 'C:\\Windows', 'explorer.exe'), [], { detached: true, stdio: 'ignore', windowsHide: false }).unref();
  log(`taskbar: Explorer restarted to show the pin${imported ? '' : ' (the Taskband key could not be imported)'}\n`);
}

function registerToastIdentity() {
  if (!windows) return;
  /* pinned to the taskbar before an update, pinned after it */
  try {
    const kept = keepTaskbarPin({ appData: app.getPath('appData'), data: DATA, version: app.getVersion(), product: PRODUCT_NAME });
    if (kept === 'restored') log('taskbar: the update had unpinned the app; the pin is back\n');
    refreshTaskband(kept);
  } catch (error) { log(`taskbar: the pin could not be kept (${String(/** @type {Error} */ (error).message).slice(0, 160)})\n`); }
  const id = IDENTITY.bundleId;
  const key = `HKCU\\Software\\Classes\\AppUserModelId\\${id}`;
  const add = (/** @type {string} */ name, /** @type {string} */ value) => execFile('reg', ['add', key, '/v', name, '/t', 'REG_SZ', '/d', value, '/f'], { windowsHide: true },
    (error) => { if (error) log(`notification: could not register ${id} ${name} (${String(error.message).slice(0, 160)})\n`); });
  add('DisplayName', PRODUCT_NAME);
  /* the toast's picture is the one registered for its app ID: the brand's, not whatever an older install left there */
  try {
    const file = join(DATA, 'toast-icon.png');
    mkdirSync(DATA, { recursive: true });
    copyFileSync(TOAST_ICON, file);
    add('IconUri', file);
    add('IconBackgroundColor', '00FFFFFF');
  } catch (error) { log(`notification: the icon could not be put in place (${String(/** @type {Error} */ (error).message).slice(0, 160)})\n`); }
  try {
    const dirs = [join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'), join(process.env.ProgramData ?? 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs')];
    const found = dirs.map((d) => join(d, `${PRODUCT_NAME}.lnk`)).find((f) => existsSync(f));
    if (found) {
      /* the installer's shortcut: told its ID again, in case it lost it */
      shell.writeShortcutLink(found, 'update', { appUserModelId: id, icon: process.execPath, iconIndex: 0 });
    } else {
      shell.writeShortcutLink(join(dirs[0], `${PRODUCT_NAME}.lnk`), 'create', { target: process.execPath, cwd: dirname(process.execPath), appUserModelId: id, description: PRODUCT_NAME, icon: process.execPath, iconIndex: 0 });
    }
  } catch (error) { log(`notification: the Start menu shortcut could not be made (${String(/** @type {Error} */ (error).message).slice(0, 160)})\n`); }
}

/** the notifications shown and not yet clicked or closed: one let go is garbage collected, and its click lost (macOS) */
const notices = new Set();
/** how many of them a long session keeps: an older one is closed, in Notification Center and Action Center too */
const NOTICES_KEPT = 20;

/** When the system shows no notification: the window calls for attention itself (taskbar flash, Dock bounce, badge, a sound). */
function attention(/** @type {'done' | 'failed' | 'asking'} */ kind) {
  try {
    if (windows) win?.flashFrame(true);
    else { app.dock?.bounce(kind === 'done' ? 'informational' : 'critical'); app.setBadgeCount?.(1); }
    if (readPreferences(DATA).sound) void playSound(kind === 'failed' ? 'failed' : kind === 'asking' ? 'ask' : 'done');
  } catch { /* nothing more to try */ }
}

/**
 * A turn of the chat's done, stopped by an error, or waiting for the person's answer: a notification of the system's,
 * while the window is not in front and Settings › General leaves them on (turn-notices.mjs). Clicking it brings the
 * window back on that project's tab. The taskbar button flashes (Windows), the Dock icon bounces once (macOS).
 * @param {{ kind: 'done' | 'failed' | 'asking', agent: string, cwd: string, meta: any, error?: string }} turn
 */
async function noticeTurn({ kind, agent, cwd, meta, error }) {
  if (!win || quitting) return;
  if (!Notification.isSupported()) { log('notification: this system shows none\n'); attention(kind); return; }
  const project = typeof meta?.projectTitle === 'string' && meta.projectTitle ? meta.projectTitle : basename(cwd);
  const notice = turnNotice(kind, {
    project, agent: agent === 'byok' ? null : AGENTS[agent]?.label ?? agent, error, inFront: win.isFocused() && win.isVisible() && !readPreferences(DATA).notifyFront,
    on: readPreferences(DATA).notify, language: appLanguage(state.language, app.getPreferredSystemLanguages()),
  });
  if (!notice) return;
  const sound = readPreferences(DATA).sound;
  /* silent: the system's own chime is replaced by Lopes.Film's (src/sounds) */
  /* high priority: it is what the person is waiting for. An answer wanted or a failure stays until seen (Linux: urgent) */
  const shown = new Notification({ title: notice.title, body: notice.body, silent: sound, icon: toastIcon(), urgency: kind === 'done' ? 'normal' : 'critical', timeoutType: kind === 'done' ? 'default' : 'never' });
  if (sound) void playSound(kind === 'failed' ? 'failed' : kind === 'asking' ? 'ask' : 'done');
  const done = () => notices.delete(shown);
  shown.on('click', () => {
    done();
    focusWindow();
    void (async () => {
      if (!projectPaths.has(folderKey(cwd))) projectPaths = await listProjects();
      newTab(projectPaths.get(folderKey(cwd)));
    })();
  });
  shown.on('close', done);
  /* refused (Focus assist, a missing shortcut, a broken toast service): tried once more, then the window itself calls */
  let retried = false;
  shown.on('failed', (_e, error) => {
    log(`notification: the system refused it (${String(error).slice(0, 160)})\n`);
    if (retried) { attention(kind); return; }
    retried = true;
    setTimeout(() => { try { shown.show(); } catch { attention(kind); } }, 1500);
  });
  notices.add(shown);
  for (const old of notices) { if (notices.size <= NOTICES_KEPT) break; notices.delete(old); old.close(); }
  shown.show();
  if (windows) win.flashFrame(true);
  else app.dock?.bounce('informational');
}

/** Tell Studio which folders the chat's agents are working in now. */
function tellWorking(/** @type {string[]} */ folders) {
  studio?.child.postMessage({ type: 'working', folders });
  void tellTabsWorking({ working: folders });
}

/** Studio's questions for the person's agent that are being answered, by id: each stops with its controller. */
const asked = new Map();

/**
 * Studio asks an agent a question of its own. Canvas writing names its model; other requests use the chat's last
 * agent or the first one ready in Settings → Agents. None ready:
 * `code: 'no-agent'`, so Studio says to connect one.
 * @type {import('./studio.mjs').AskHandler}
 */
function answerStudio(message, reply) {
  if (message.type === 'ask-cancel') { asked.get(message.id)?.abort(); return; }
  const ready = (roster?.list() ?? []).filter((a) => a.status === 'ready').map((a) => a.id);
  const last = localAgents?.lastAgent();
  const agent = message.model?.agent ?? (last && ready.includes(last) ? last : ready[0]);
  if (!agent || !ready.includes(agent) || !localAgents) { reply({ type: 'answer', id: message.id, error: 'No agent is connected.', code: 'no-agent' }); return; }
  const stop = new AbortController();
  asked.set(message.id, stop);
  localAgents.ask(agent, String(message.text ?? ''), stop.signal, message.model?.options, message.images)
    .then((text) => reply({ type: 'answer', id: message.id, text }))
    .catch((error) => { if (!stop.signal.aborted) reply({ type: 'answer', id: message.id, error: error?.message ?? String(error), ...(error?.code ? { code: String(error.code) } : {}) }); })
    .finally(() => asked.delete(message.id));
}

/** when the running Studio started, and the wait before it did (studio-restart.mjs) */
let startedAt = 0;
let restartWait = 0;
/** when the Studio stopped lately (studio-restart.mjs) */
let studioStops = /** @type {number[]} */ ([]);

async function runStudio(env) {
  startedAt = Date.now();
  studio = await startWindowStudio({
    onAsk: answerStudio,
    home: env.LOPESFILM_HOME,
    port: IDENTITY.studioPort,
    /* Studio serves the window's page as its editor (shell/: its editor with the chat beside it) */
    /* its diagnostic file takes the app's own logs too (Studio's diagnostics.mjs) */
    env: { ...env, LOPESFILM_EDITOR_DIR: here('../shell/dist/'), LOPESFILM_APP_LOGS: LOGS },
    log,
    onOpen: (url) => {
      /* Studio would open a browser for an address of its own: the window already shows Studio */
      /* any Studio on this computer (this one, or one on another port while Studio restarts): never a browser tab */
      if ((studio && url.startsWith(studio.origin)) || LOOPBACK.test(url)) focusWindow();
      else if (/^https?:/i.test(url)) void shell.openExternal(url);
    },
    onBrowser: (message) => {
      if (message.type === 'ffmpeg') { if (!ffmpegFetching) tellFfmpeg(message.found); }
      else broadcast('desktop:studio-browser', message);
    },
    onExit: (code) => {
      if (quitting) return;
      /* stopping again and again at once: started again later each time (studio-restart.mjs) */
      studioStops = noteStop(studioStops, Date.now());
      restartWait = restartDelay(restartWait, Date.now() - startedAt, studioStops.length);
      log(`Studio stopped (${code}); starting it again in ${restartWait / 1000} s\n`);
      setTimeout(() => void runStudio(env).catch((error) => log(`Studio did not start again: ${error.message}\n`)), restartWait);
    },
  });
  /* a Studio started again hears where the agents are working */
  tellWorking(localAgents?.working() ?? []);
  /* the first time, the tabs; a Studio started again: each page stays where it was */
  if (!tabs) { await openTabs(); return; }
  for (const [id, v] of views) {
    const at = v.webContents.getURL();
    await v.webContents.loadURL(pageAddress(tabs.get(id), at.startsWith('http') ? new URL(at).pathname : null));
  }
}

async function start() {
  /* each slow step of a start, written down: the log says where a start of many seconds went */
  const startedAt = Date.now();
  let lastMark = startedAt;
  const mark = (step) => { const now = Date.now(); if (now - lastMark >= 300) log(`start: ${step} took ${now - lastMark} ms (at ${Math.round(process.uptime() * 1000)} ms)\n`); lastMark = now; };
  registerToastIdentity();
  /* the microphone and the camera for Studio's own pages, asked the system's way first (media-access.mjs) */
  session.defaultSession.setPermissionRequestHandler(mediaAccess.permissionHandler((origin) => Boolean(studio) && origin.startsWith(studio.origin), { log }));
  powerMonitor.on('lock-screen', () => { screenLocked = true; });
  powerMonitor.on('unlock-screen', () => { screenLocked = false; });
  activity = createActivityMonitor({
    dir: join(DATA, 'activity'),
    idleSeconds: () => { try { return powerMonitor.getSystemIdleTime(); } catch { return 0; } },
    locked: () => screenLocked,
    onChange: (snapshot) => broadcast('desktop:activity', snapshot),
    log,
  });
  /* updates (updates.mjs): Restart waits while an agent's turn runs or Studio exports, either would be lost */
  updates = startUpdates({
    dataDir: DATA,
    productName: PRODUCT_NAME,
    getWindow: () => win,
    onState: (next) => broadcast('desktop:update', next),
    prepareRestart: async () => {
      if (localAgents?.isBusy()) return { ok: false, error: 'agent-busy' };
      /* Studio's quit-when-idle answers 409 while it exports; otherwise the window's Studio stays (studio-process.mjs
         `stays`, 423), and is stopped in beforeInstall. No answer: no Studio, no export to lose. */
      const res = studio && await fetch(`${studio.origin}/api/quit`, {
        method: 'POST', headers: { 'x-studio-key': studio.key, 'content-type': 'application/json' },
        body: JSON.stringify({ whenIdle: true }), signal: AbortSignal.timeout(3000),
      }).catch(() => null);
      return res?.status === 409 ? { ok: false, error: 'exporting' } : { ok: true };
    },
    /* what before-quit would do, done first (`quitting`), so the quit Squirrel starts is not held up or cancelled */
    beforeInstall: async () => {
      quitting = true;
      /* the sign-ins copied before, and again after the agents have ended on their own: an update never cuts a Claude
         Code sign-in short (claude-keeper.mjs) */
      roster?.keepSessions();
      await closeEverySessionGently().catch(() => {});
      localAgents?.closeAll();
      closeEverySession();
      roster?.keepSessions();
      activity?.stop();
      for (const v of views.values()) v.webContents.on('will-prevent-unload', (event) => event.preventDefault());
      await studio?.quit();
      updates?.close();
    },
  });
  /* an update quitting did not install is installed now, before anything else opens (update-launch.mjs) */
  mark('window and settings');
  const launch = await updates.installAtLaunch({ language: state.language });
  mark('update check at launch');
  if (launch.installing) return;
  /* Windows' registered apps, read from now on: the first look at the agents and a conversation reopened at once wait for them */
  if (windows) void firstWindowsApps();

  /* a brand's folder starts empty: the services connected in another brand's are brought in once */
  if (!IDENTITY.studioHome && !process.env.LOPESFILM_HOME) {
    const ownHome = join(app.getPath('home'), IDENTITY.homeDir ?? '.lopesfilm');
    try { migrateLegacyHome(ownHome, { home: app.getPath('home') }); } catch { /* set up by hand then */ }
    /* then the providers that ship with the app, for a computer that has none of its own yet */
    seedProviders(ownHome, here('../build/providers.seed.json'));
  }

  /* Windows can keep the Videos folder somewhere other than ~/Videos (OneDrive, another disk): where the person's films
     are, when they are there, and not a second Lopes.Film folder made in ~/Videos beside it */
  if (windows && !process.env.LOPESFILM_VIDEOS) {
    try {
      const real = app.getPath('videos');
      const plain = join(homedir(), 'Videos');
      const holds = (dir) => ['Lopes.Film', 'GlobalFilm', 'VerkzFilm'].some((n) => existsSync(join(dir, n)));
      if (real && resolve(real) !== resolve(plain) && holds(real)) process.env.LOPESFILM_VIDEOS = real;
    } catch { /* ~/Videos then */ }
  }
  const inVideos = (path) => {
    const plain = join(homedir(), 'Videos');
    return process.env.LOPESFILM_VIDEOS && path && resolve(path).startsWith(plain) ? join(process.env.LOPESFILM_VIDEOS, resolve(path).slice(plain.length)) : path;
  };
  mark('home and folders');
  /* the person's PATH and proxy, read from the registry: no longer than 1.5 s at a start (the app's own PATH then) */
  const shellEnv = await loginShellEnvironment({ timeoutMs: 1500 });
  mark('PATH from the registry');
  const env = childEnvironment({
    shell: shellEnv,
    extra: {
      LOPESFILM_HOME: IDENTITY.studioHome ?? process.env.LOPESFILM_HOME ?? join(app.getPath('home'), IDENTITY.homeDir ?? '.lopesfilm'),
      /* the app is the editor: an agent's `lopesfilm open` shows the project in its window, never in a browser tab */
      LOPESFILM_NO_BROWSER: '1',
      /* this brand's Studio port (GlobalFilm 4787, VerkzFilm 4797): `lopesfilm` finds it even with run.json unreadable,
         and never takes another brand's Studio on 4747 for its own */
      LOPESFILM_STUDIO_PORT: String(IDENTITY.studioPort),
      ...(FLAVOR !== 'release' ? { LOPESFILM_ACCOUNT_DEVICE: PRODUCT_NAME } : {}),
      ...(process.env.LOPESFILM_VIDEOS ? { LOPESFILM_VIDEOS: process.env.LOPESFILM_VIDEOS } : {}),
      ...((IDENTITY.library ?? process.env.LOPESFILM_LIBRARY) ? { LOPESFILM_LIBRARY: inVideos(IDENTITY.library ?? process.env.LOPESFILM_LIBRARY) } : {}),
      /* a flavour with a home of its own still shares the person's library (src/locations.mjs) */
      ...(IDENTITY.sharedHome ? { LOPESFILM_SHARED_HOME: IDENTITY.sharedHome } : {}),
      /* the app names Studio's home, which would put exports inside it (Studio's rule for a home kept apart): the
         Desktop, where `lopesfilm` puts them, unless this is a flavour with a home of its own */
      ...(IDENTITY.studioHome || process.env.LOPESFILM_EXPORTS ? {} : { LOPESFILM_EXPORTS: app.getPath('desktop') }),
      /* another examples index (a file, to try one), passed through when run from source */
      ...(process.env.LOPESFILM_EXAMPLES_INDEX ? { LOPESFILM_EXAMPLES_INDEX: process.env.LOPESFILM_EXAMPLES_INDEX } : {}),
      /* another Lopes.Film service (a local one, to develop it), passed through when run from source */
      ...(process.env.LOPESFILM_API_URL ? { LOPESFILM_API_URL: process.env.LOPESFILM_API_URL } : {}),
    },
  });


  /* what the installer brings (scripts/release.mjs): ffmpeg and ffprobe, first on the PATH of Studio and of the
     agents' `lopesfilm` command, and the headless browser Studio and `lopesfilm` draw pages in. A build without them
     (from source): no ffmpeg on this computer, the app's own goes first on the PATH and is downloaded once the window
     is up (they find it the moment it lands); the browser, Studio downloads the first time (studio-process.mjs) */
  const runtime = app.isPackaged ? join(process.resourcesPath, 'runtime') : null;
  const ownFfmpeg = runtime && ffmpegIn(join(runtime, 'ffmpeg')) ? join(runtime, 'ffmpeg') : null;
  /* the copy downloaded before counts: without this the app "downloaded" at every start (a progress bar each time,
     and the whole ~100 MB zip again whenever one program had gone missing) */
  const fetchedPlan = !ownFfmpeg && ffmpegDownloadable() ? ffmpegPlan(ffmpegDir(DATA)) : 'ready';
  const needFfmpeg = !ownFfmpeg && fetchedPlan !== 'ready' && !ffmpegOnPath(env.PATH) && ffmpegDownloadable();
  const ffmpegRemoved = needFfmpeg && fetchedPlan === 'removed';
  const ffmpegHere = ownFfmpeg ?? (ffmpegIn(ffmpegDir(DATA)) || needFfmpeg ? ffmpegDir(DATA) : null);
  if (ffmpegHere) env.PATH = [ffmpegHere, env.PATH].join(PATH_SEP);
  const browsers = runtime && existsSync(join(runtime, 'ms-playwright')) ? { PLAYWRIGHT_BROWSERS_PATH: join(runtime, 'ms-playwright') } : {};
  Object.assign(env, browsers);

  const display = screen.getPrimaryDisplay().workArea;
  const width = Math.min(1480, display.width);
  const height = Math.min(920, display.height);
  const fallback = { x: display.x + Math.round((display.width - width) / 2), y: display.y + Math.round((display.height - height) / 2), width, height };
  const bounds = placeOnDisplays(state.bounds, screen.getAllDisplays(), fallback);

  /* the agent's web search shows as a panel in this window (search-window.mjs) */
  setSearchHost(() => win);
  win = new BaseWindow({
    ...bounds,
    minWidth: WINDOW_MIN.width,
    minHeight: WINDOW_MIN.height,
    show: false,
    title: PRODUCT_NAME,
    backgroundColor: BACKGROUND[theme],
    ...(mac ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 14, y: 14 } } : {}),
    /* Windows: no title bar and none of Windows' buttons: the app draws its own at the right of Studio's top bar
       (studio ui `WindowControls`, driven by `desktop:window-control`) */
    ...(windows ? { titleBarStyle: 'hidden', autoHideMenuBar: true, icon: here('../build/icon.png') } : {}),
  });
  if (state.maximized) win.maximize();
  launch.dismiss();

  win.on('resize', layout);
  /* the taskbar button a turn's notification set flashing (noticeTurn) stops once the window is in front */
  if (windows) win.on('focus', () => win?.flashFrame(false));
  win.on('resized', saveState);
  win.on('moved', saveState);
  win.on('enter-full-screen', () => { broadcast('desktop:full-screen', true); broadcast('desktop:window-state', windowState()); });
  win.on('leave-full-screen', () => { broadcast('desktop:full-screen', false); broadcast('desktop:window-state', windowState()); });
  for (const name of ['maximize', 'unmaximize']) win.on(name, () => broadcast('desktop:window-state', windowState()));
  /* the app's own minimize, maximize and close buttons (Windows) */
  ipcMain.on('desktop:window-control', (event, action) => {
    if (!fromPage(event) || !win || win.isDestroyed()) return;
    if (action === 'minimize') win.minimize();
    else if (action === 'maximize') (win.isMaximized() ? win.unmaximize() : win.maximize());
    else if (action === 'close') win.close();
  });
  cancelWindowClose = keepWindowOnClose(win, { mac, isQuitting: () => quitting, save: saveState });
  win.on('closed', () => { win = null; views.clear(); pagePresentation = null; app.quit(); });

  ipcMain.on('desktop:theme', (event, next) => { if (fromPage(event)) setTheme(next); });
  /* the page's language, kept for what the app shows before a page is up (the update installed at launch), and
     the menu bar's (showMenu) */
  let menuLanguage = null;
  /* the look the person chose, kept here too: a page's own storage can be lost, and the app is not */
  ipcMain.on('desktop:look-get', (event) => { event.returnValue = state.look ?? { theme: null, accent: null }; });
  ipcMain.on('desktop:look', (event, next) => {
    if (!fromPage(event) || !next || typeof next !== 'object') return;
    const pick = (value) => (typeof value === 'string' && value.length <= 20 ? value : null);
    state.look = { theme: pick(next.theme) ?? state.look?.theme ?? null, accent: pick(next.accent) ?? state.look?.accent ?? null };
    try { writeWindowState(DATA, state); } catch { /* kept until next time */ }
  });
  ipcMain.on('desktop:language', (event, next) => {
    if (!fromPage(event) || typeof next !== 'string' || next === state.language) return;
    state = { ...state, language: next.slice(0, 20) };
    try { writeWindowState(DATA, state); } catch { /* kept until next time */ }
    showMenu();
  });
  ipcMain.handle('desktop:hello', (event) => {
    if (!fromPage(event)) throw new Error('not the window\'s page');
    return { flavor: FLAVOR, version: app.getVersion(), ffmpeg: ffmpegFound, update: updates?.snapshot() ?? null, chatOpen: state.chatOpen, chatWidth: state.chatWidth, chatMin: CHAT_MIN, studioMin: STUDIO_MIN, fullScreen: Boolean(win?.isFullScreen()), maximized: Boolean(win?.isMaximized()) };
  });
  /* the chat's column as the person left it (the page sizes it; the window keeps it for next time) */
  ipcMain.on('desktop:layout', (event, next) => {
    if (!fromPage(event) || !next || typeof next !== 'object') return;
    const width = Number(next.chatWidth);
    state = { ...state, chatOpen: next.chatOpen === true, ...(Number.isFinite(width) ? { chatWidth: Math.max(CHAT_MIN, Math.round(width)) } : {}) };
    saveState();
  });
  /* the chat's record of each project (in the project's .film/chat and .film/logs) and the app's own preferences */
  registerChatIpc(ipcMain, {
    trusted: fromPage,
    projects: async () => { const { projects } = await studioApi('/api/projects'); return projects.filter((p) => !projectGone(projects, p.id)).map((p) => p.path); },
    dataDir: DATA,
    reveal: (path) => shell.showItemInFolder(path),
    trash: (path) => shell.trashItem(path),
    tell: (channel, value) => broadcast(channel, value),
    log,
    filmPutBack: async (dir, done = false) => {
      const { projects } = await studioApi('/api/projects');
      const found = projects.find((p) => p.path === dir);
      if (found) await studioApi(`/api/projects/${encodeURIComponent(found.id)}/history/put-back${done ? '/done' : ''}`, 'POST');
    },
  });
  /* the tabs, drawn by each page in Studio's top bar: asked for, and told of every change (tellTabs) */
  const tabHandle = (channel, fn) => ipcMain.handle(channel, (event, opts) => {
    if (!fromPage(event)) throw new Error('not the window\'s page');
    return fn(tabOf(event.sender), opts ?? {});
  });
  tabHandle('desktop:tabs:list', (self) => ({ self, tabs: tabs?.list() ?? [] }));
  tabHandle('desktop:tabs:new', (_self, { projectId }) => { newTab(projectId); return { ok: true }; });
  tabHandle('desktop:tabs:show', (_self, { id }) => { showTab(String(id)); return { ok: true }; });
  tabHandle('desktop:tabs:close', (self, { id }) => { void closeTab(typeof id === 'string' ? id : self); return { ok: true }; });
  tabHandle('desktop:tabs:move', (_self, { id, index }) => { if (tabs?.move(String(id), Number(index))) tellTabs(); return { ok: true }; });
  /* what a page shows now: its project's title, an export's progress; or its project gone */
  tabHandle('desktop:tabs:report', (self, { title, exporting, gone }) => {
    if (!tabs) return { ok: false };
    /* its project gone (deleted, in this page or another; its folder gone): its tab closes, without asking. Asked of
       Studio first: a tab closed stops its agent, and a project missing only film.html is not gone (tabs.mjs projectGone) */
    if (gone === true) {
      const tab = tabs.get(self);
      if (tab) {
        void studioApi('/api/projects').then(({ projects }) => { if (projectGone(projects, tab.projectId)) projectsGone([tab.projectId]); }, () => {});
      }
      return { ok: true };
    }
    tabs.report(self, { ...(typeof title === 'string' ? { title: title.slice(0, 200) } : {}), ...(exporting !== undefined ? { exporting: typeof exporting === 'number' ? exporting : null } : {}) });
    tellTabs();
    return { ok: true };
  });
  /* an export finished (or failed): the system's notification while the window is not in front (or always, when the person
     asked), and Lopes.Film's sound. `test`: a notification now, whatever the window, and what the system did with it */
  tabHandle('desktop:notify', async (self, { kind, title, body }) => {
    if (kind !== 'export' && kind !== 'export-failed' && kind !== 'test') return { ok: false };
    const prefs = readPreferences(DATA);
    const inFront = Boolean(win && win.isFocused() && win.isVisible()) && !prefs.notifyFront;
    if (prefs.sound && kind !== 'test') void playSound(kind === 'export' ? 'export' : 'failed');
    if (kind !== 'test' && !(prefs.notify && !inFront)) return { ok: true };
    if (!Notification.isSupported()) { log('notification: this system shows none\n'); attention(kind === 'export' ? 'done' : 'failed'); return { ok: false, result: 'unsupported' }; }
    const shown = new Notification({ title: String(title ?? '').slice(0, 120), body: String(body ?? '').slice(0, 240), silent: prefs.sound, icon: toastIcon(), urgency: kind === 'export' ? 'normal' : 'critical' });
    const done = () => notices.delete(shown);
    shown.on('click', () => { done(); focusWindow(); showTab(self); });
    shown.on('close', done);
    notices.add(shown);
    const result = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ result: 'unknown' }), 2500);
      shown.once('show', () => { clearTimeout(timer); resolve({ result: 'shown' }); });
      shown.once('failed', (_e, error) => { clearTimeout(timer); attention(kind === 'export' ? 'done' : 'failed'); log(`notification: the system refused it (${String(error).slice(0, 160)})\n`); resolve({ result: 'failed', error: String(error).slice(0, 160) }); });
      shown.show();
    });
    if (windows && kind !== 'test') win?.flashFrame(true);
    return { ok: true, ...result };
  });
  /* projects this page deleted: their tabs close together (projectsGone) */
  tabHandle('desktop:tabs:gone', (_self, { projectIds }) => {
    if (Array.isArray(projectIds)) projectsGone(projectIds.filter((id) => typeof id === 'string'));
    return { ok: true };
  });
  /* another tab's project renamed from this page's tabs: its title, also while that tab has no page to say it */
  tabHandle('desktop:tabs:retitle', (_self, { id, title }) => {
    if (typeof title === 'string' && tabs?.report(String(id), { title: title.slice(0, 200) })) tellTabs();
    return { ok: true };
  });
  /* Studio's "open this project", heard by each page: settled once here */
  tabHandle('desktop:tabs:open', (_self, { to }) => { openInTabs(to); return { ok: true }; });
  /* a tab left behind long enough lets its page go; it comes back when shown */
  setInterval(() => { for (const id of tabs?.idle(IDLE_PAGE_MS) ?? []) dropView(id); }, 60_000).unref?.();

  /* the agents: Studio's home and library go with them, so the `lopesfilm` they run finds this window's Studio */
  /* the person's own skills: Skills/ beside this app's projects (~/Movies/Lopes.Film/Skills), as its `lopesfilm` finds them */
  /* which official skills are installed and which skills are off: the prefs.json every Lopes.Film here shares (lopesfilm/skills usableSkills) */
  const prefsHome = env.LOPESFILM_SHARED_HOME || env.LOPESFILM_HOME;
  /* beside the projects' folder as the person chose it in Settings, else beside the default one */
  const mySkills = process.env.LOPESFILM_SKILLS || (await import('lopesfilm/skills')).mySkillsDir({ library: env.LOPESFILM_LIBRARY ?? null, ...(prefsHome ? { home: prefsHome } : {}) });
  /* skills that were made where the folder used to be (beside the default projects folder) come along to the new one */
  try {
    const { migrateMySkills, seedBundledSkills } = await import('lopesfilm/skills');
    /* the design and animation skills that come with the app, put among the installed ones once (skills-bundled/) */
    seedBundledSkills();
    const before = join(env.LOPESFILM_VIDEOS ?? join(homedir(), 'Videos'), 'Lopes.Film', 'Skills');
    if (!process.env.LOPESFILM_SKILLS && process.platform === 'win32' && resolve(before) !== resolve(mySkills)) migrateMySkills({ from: before, to: mySkills });
  } catch { /* they stay where they are */ }
  const binDir = installLopesfilmCommand(DATA, { ffmpeg: ffmpegHere, env: browsers });
  /* the app as a connector of the Claude app (claude-app-link.mjs, the package's `lopesfilm mcp`): Settings › General */
  ipcMain.handle('desktop:claude-app:link', async (event) => {
    if (!fromPage(event)) throw new Error('not the window\'s page');
    const { linkClaudeApp, serverEntry } = await import('./claude-app-link.mjs');
    const keep = Object.fromEntries(['LOPESFILM_HOME', 'LOPESFILM_SHARED_HOME', 'LOPESFILM_LIBRARY', 'LOPESFILM_VIDEOS', 'LOPESFILM_API_URL'].filter((k) => env[k]).map((k) => [k, env[k]]));
    const done = linkClaudeApp({ name: PRODUCT_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), entry: serverEntry({ binDir, env: { ...keep, LOPESFILM_STUDIO_PORT: String(IDENTITY.studioPort) } }) });
    log(`claude app link: ${done.ok ? done.files.join(', ') : done.error}\n`);
    return done;
  });
  localAgents = registerLocalAgentIpc(ipcMain, {
    trusted: fromPage,
    log,
    /* Studio refuses to delete a project an agent is working in */
    onWorking: tellWorking,
    /* a tab says when its agent waits for the person's answer */
    onAsking: (folders) => void tellTabsWorking({ asking: folders }),
    /* a turn done, stopped or waiting, told by the system while the window is not in front */
    onTurn: (turn) => void noticeTurn(turn),
    onConnectionResult: (id, error) => roster?.recordConnectionResult(id, error),
    /* the `lopesfilm` command first (with the app's ffmpeg and browser in it); the app's ffmpeg last, for a computer
       that has none of its own: the person's own ffmpeg and browsers are what the agent's commands use */
    binDir,
    fallbackDir: ffmpegHere,
    env: {
      LOPESFILM_HOME: env.LOPESFILM_HOME,
      ...(env.LOPESFILM_API_URL ? { LOPESFILM_API_URL: env.LOPESFILM_API_URL } : {}),
      ...(env.LOPESFILM_VIDEOS ? { LOPESFILM_VIDEOS: env.LOPESFILM_VIDEOS } : {}),
      ...(env.LOPESFILM_LIBRARY ? { LOPESFILM_LIBRARY: env.LOPESFILM_LIBRARY } : {}),
      ...(env.LOPESFILM_SHARED_HOME ? { LOPESFILM_SHARED_HOME: env.LOPESFILM_SHARED_HOME } : {}),
    },
    harness: async (id) => roster?.harness(id) ?? null,
    /* Developer mode: an agent whose own record lacks what its model got logs it here (agent-logs.mjs) */
    logDir: () => (readPreferences(DATA).developer ? join(DATA, 'agent-logs') : null),
    /* each session's skills: its maker's, Lopes.Film's, and of the person's own those let in (agent-skills.mjs) */
    skills: { dataDir: DATA, mine: mySkills, prefsHome },
  });
  /* the composer's Skills button */
  registerSkillsIpc(ipcMain, {
    trusted: fromPage,
    projects: async () => { const { projects } = await studioApi('/api/projects'); return projects.filter((p) => !projectGone(projects, p.id)).map((p) => p.path); },
    dataDir: DATA,
    mine: mySkills,
    prefsHome,
    oldMine: join(env.LOPESFILM_HOME, 'skills'),
    reveal: (path) => { void shell.openPath(path); },
    pickFolder: (words) => pickFolder(words),
    refreshSkills: (agent) => localAgents?.refreshSkills(agent),
    log,
  });
  /* Settings → Agents (in Studio's page) and the chat's agent menu: one roster, both told of every change */
  const authTrace = createTrace({ file: join(LOGS, 'login.log') });
  setAuthTrace(authTrace);
  authTrace('app started', { version: app.getVersion() });
  roster = createRoster({
    trace: authTrace,
    dataDir: DATA,
    localAgents: listAgents,
    localAgent,
    openSignIn: (id) => openAgentSignIn(id, { track: true }),
    /* Switch account: its own sign-out, with no window, before its sign-in */
    signOut: signOutAgent,
    /* an agent's official installer, in a terminal window, once the person agreed to it in Settings → Agents */
    openInstaller: openAgentInstaller,
    /* sessions closed on connecting, disconnecting and switching account: the next look at its usage is for whichever
       account is used now */
    closeSessions: (id) => { forgetAgentUsage(id); localAgents?.closeAgent(id); },
    resetAgent: (id) => { forgetAgentStatus(id); forgetAgentUsage(id); localAgents?.refreshSkills(id); },
    seal,
    unseal,
    onChange: (list) => broadcast('desktop:agents', list),
    /* the program the person points at, for an agent not found where it is looked for */
    usePaths: setChosenPaths,
    /* the Claude Code account in use: its own folder (CLAUDE_CONFIG_DIR) and program */
    useClaudeAccount: setClaudeAccount,
    useClaudeTeam: setClaudeTeam,
    claudeUsage: (dir) => claudeUsage(dir),
    pickProgram: async (_id, words) => {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, programDialogOptions(words));
      return canceled || !filePaths[0] ? null : filePaths[0];
    },
    checkProgram: checkAgentProgram,
    diagnose: (id) => diagnoseAgent(id, { appVersion: app.getVersion() }),
  });
  /* the Claude Code sign-ins copied every few minutes (claude-keeper.mjs): a token renewed since is kept too */
  setInterval(() => roster?.keepSessions(), 5 * 60_000).unref?.();
  const agentHandle = (channel, fn) => ipcMain.handle(channel, (event, opts) => {
    if (!fromPage(event)) throw new Error('not the window\'s page');
    return fn(opts ?? {});
  });
  agentHandle('desktop:agents:list', () => { void roster.refresh(); return roster.list(); });
  agentHandle('desktop:agents:refresh', () => roster.recheck());
  agentHandle('desktop:agents:connect', async ({ id }) => {
    /* Claude Code needs Git for Windows: made sure of before connecting, with the reason said when it cannot be */
    if (String(id) === 'claude') {
      const git = await ensureGitBash();
      if (!git.ok) { try { await shell.openExternal('https://git-scm.com/download/win'); } catch { /* the message says where */ } return git; }
    }
    if (String(id) === 'claude') {
      /* Claude Code not on this computer yet: installed now, not a button that does nothing */
      await roster.recheck();
      if (roster.list().find((a) => a.id === 'claude')?.status === 'missing') {
        const installed = await installClaudeCodeQuietly();
        await roster.recheck();
        if (roster.list().find((a) => a.id === 'claude')?.status === 'missing') {
          return { ok: false, error: `Não consegui instalar o Claude Code neste PC. ${installed.error ?? 'Instale em https://claude.com/download e tente de novo.'}`.trim() };
        }
      }
    }
    return roster.connect(String(id));
  });
  agentHandle('desktop:agents:cancel-sign-in', async ({ id }) => (await roster.cancelSignIn(String(id))) ?? { ok: true });
  agentHandle('desktop:agents:disconnect', async ({ id }) => (await roster.disconnect(String(id))) ?? { ok: true });
  agentHandle('desktop:agents:switch-account', ({ id }) => roster.switchAccount(String(id)));
  /* Claude Code's accounts: each signed in apart, chosen without signing anyone out */
  agentHandle('desktop:agents:claude-account-add', ({ name }) => roster.addClaudeAccount(String(name ?? '')));
  agentHandle('desktop:agents:claude-account-use', ({ id }) => roster.useClaudeAccount(id == null ? null : String(id)));
  agentHandle('desktop:agents:claude-account-share', ({ on }) => roster.setClaudeShare(on === true));
  agentHandle('desktop:agents:claude-account-own-off', ({ on }) => roster.setClaudeOwnOff(on === true));
  agentHandle('desktop:agents:claude-account-usage', () => roster.claudeAccountsUsage());
  agentHandle('desktop:agents:claude-account-balance', ({ idle }) => roster.balanceClaudeAccount({ idle: idle === true }));
  agentHandle('desktop:agents:claude-account-rotate', ({ until }) => roster.rotateClaudeAccount(until));
  agentHandle('desktop:agents:claude-account-rename', ({ id, name }) => roster.renameClaudeAccount(String(id), String(name ?? '')));
  agentHandle('desktop:agents:claude-account-remove', ({ id }) => roster.removeClaudeAccount(String(id)));
  agentHandle('desktop:agents:claude-account-program', ({ id, words }) => roster.chooseClaudeAccountProgram(String(id), words));
  agentHandle('desktop:agents:claude-account-program-clear', ({ id }) => roster.clearClaudeAccountProgram(String(id)));
  /* what is left of Claude Code's and Codex's plan, on Lopes.Film's sign-in (agent-usage.mjs); null when it can't say */
  agentHandle('desktop:agents:usage', ({ id, fresh }) => agentUsage(String(id), { fresh: fresh === true }));
  agentHandle('desktop:agents:locate', ({ id, words }) => roster.locate(String(id), words));
  agentHandle('desktop:agents:automatic', ({ id }) => roster.useAutomatic(String(id)));
  agentHandle('desktop:agents:install', ({ id }) => roster.install(String(id)));
  agentHandle('desktop:agents:diagnose', ({ id }) => roster.diagnose(String(id)));
  agentHandle('desktop:agents:setup', async ({ id }) => {
    if (id !== 'claude') return { ok: false, error: 'No desktop setup for this agent.' };
    /* the Claude app is here but Claude Code is not: install it quietly, look again, then sign in with the account */
    const installed = await installClaudeCodeQuietly();
    if (installed.ok) {
      await roster.recheck();
      const connected = await roster.connect('claude');
      return connected ?? { ok: true };
    }
    try { await shell.openExternal('claude://'); } catch { /* the app's own Code tab is the fallback */ }
    return { ok: false, error: installed.error };
  });
  /* the app's part of Studio's diagnostic report (app-report.mjs): the agents as found now, each one's --version */
  const appReport = () => gatherAppReport({ list: () => roster.refresh(), check: checkAgentProgram }, {
    version: app.getVersion(), flavor: FLAVOR, packaged: app.isPackaged, channel: updates?.snapshot()?.channel ?? null,
    electron: process.versions.electron, pathSource: lastPathSource(),
  });
  agentHandle('desktop:agents:report', appReport);
  /* the chat's "Copy diagnostic report" by a turn that failed: what Studio's report has (`lopesfilm doctor`, with the
     last week's problems) and the app's agents, on the clipboard (the chat's page may not be let write it) */
  agentHandle('desktop:diagnostics:copy', async () => {
    const [computer, own] = await Promise.all([
      studioApi('/api/doctor').then((r) => String(r.text ?? ''), () => ''),
      appReport().catch(() => ''),
    ]);
    const text = [computer, own].filter(Boolean).join('\n\n────────\n\n');
    if (!text) return { ok: false };
    clipboard.writeText(text);
    return { ok: true };
  });
  agentHandle('desktop:agents:shown', ({ id, shown }) => { roster.setShown(String(id), shown === true); return { ok: true }; });
  agentHandle('desktop:agents:own-model', ({ config }) => roster.saveOwnModel(config));
  agentHandle('desktop:agents:own-model-remove', ({ id }) => { roster.removeOwnModel(String(id)); return { ok: true }; });
  ipcMain.handle('desktop:reveal', (event, path) => { if (fromPage(event) && typeof path === 'string' && path) shell.showItemInFolder(path); });
  ipcMain.handle('desktop:pick-folder', (event, options) => (fromPage(event) ? pickFolder(options) : null));
  /* a picture of part of the window (the viewer, for a reference in the chat): what the person sees, as JPEG */
  ipcMain.handle('desktop:capture', async (event, rect) => {
    if (!fromPage(event) || !rect || typeof rect !== 'object') return null;
    const box = { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) };
    if (!Object.values(box).every((n) => Number.isFinite(n)) || box.width < 2 || box.height < 2 || box.width > 8000 || box.height > 8000) return null;
    const image = await event.sender.capturePage(box).catch(() => null);
    return image && !image.isEmpty() ? image.toJPEG(88).toString('base64') : null;
  });

  /* the system's permissions (media-access.mjs): the microphone, the camera, Accessibility */
  ipcMain.handle('desktop:media:status', (event, kind) => (fromPage(event) && mediaAccess.isKind(kind) ? mediaAccess.status(kind) : 'unknown'));
  ipcMain.handle('desktop:media:request', (event, kind) => (fromPage(event) && mediaAccess.isKind(kind) ? mediaAccess.request(kind) : 'unknown'));
  ipcMain.handle('desktop:media:settings', (event, kind) => (fromPage(event) && typeof kind === 'string' ? mediaAccess.openSettings(kind) : false));
  /* what the person is using (activity-monitor.mjs) */
  ipcMain.handle('desktop:activity:get', (event) => (fromPage(event) ? activity?.snapshot() ?? null : null));
  ipcMain.handle('desktop:activity:set', (event, next) => (fromPage(event) && next && typeof next === 'object' ? activity?.set({ enabled: next.enabled === true ? true : next.enabled === false ? false : undefined, titles: next.titles === true ? true : next.titles === false ? false : undefined }) ?? null : null));
  ipcMain.handle('desktop:activity:erase', (event) => (fromPage(event) ? activity?.erase() ?? null : null));
  ipcMain.handle('desktop:activity:day', (event, day) => (fromPage(event) && typeof day === 'string' ? activity?.day(day) ?? [] : []));

  /* as novidades da versão recém-instalada (update-changelog.mjs), mostradas uma vez */
  ipcMain.handle('desktop:changelog', (event) => (fromPage(event) ? updates?.changelog() ?? null : null));
  ipcMain.handle('desktop:changelog-seen', (event) => { if (fromPage(event)) updates?.changelogSeen(); });
  ipcMain.handle('desktop:update-restart', (event) => (fromPage(event) ? updates?.restart() : { ok: false }));
  /* Settings → About: the state now, and a check that answers with the state it ends in (no dialog) */
  ipcMain.handle('desktop:update-state', (event) => (fromPage(event) ? updates?.snapshot() ?? null : null));
  ipcMain.handle('desktop:update-check', (event) => (fromPage(event) ? updates?.check() ?? null : null));
  ipcMain.handle('desktop:update-set-channel', (event, next) => { if (fromPage(event)) updates?.setChannel(next === 'beta' ? 'beta' : 'stable'); return fromPage(event) ? updates?.snapshot() ?? null : null; });
  ipcMain.handle('desktop:update-set-enabled', (event, on) => { if (fromPage(event)) updates?.setEnabled(on === true); return fromPage(event) ? updates?.snapshot() ?? null : null; });

  /* the menu bar speaks the page's language (the system's until the page says), built again when it changes */
  function showMenu() {
    const language = appLanguage(state.language, app.getPreferredSystemLanguages());
    if (language === menuLanguage) return;
    menuLanguage = language;
    Menu.setApplicationMenu(Menu.buildFromTemplate(applicationMenuTemplate({
      language,
      productName: PRODUCT_NAME,
      packaged: app.isPackaged,
      toggleChat: () => activeView()?.webContents.send('desktop:toggle-chat'),
      openProject: () => void openProjectFolder(),
      openSettings: () => { focusWindow(); activeView()?.webContents.send('desktop:open-settings'); },
      reload: () => activeView()?.webContents.reload(),
      devTools: () => activeView()?.webContents.toggleDevTools(),
      tabs: {
        /* the projects window, in the page in front, to pick the project a new tab shows */
        open: () => activeView()?.webContents.send('desktop:tabs:pick') ?? views.get(HOME)?.webContents.focus(),
        close: () => closeTabOrWindow(win, { mac, activeId: tabs?.activeId(), closeTab }),
        reopen: () => { const tab = tabs?.reopen(); if (tab) showTab(tab.id); },
        step: (by) => {
          const list = tabs?.list() ?? [];
          const i = list.findIndex((t) => t.active);
          if (list.length > 1) showTab(list[(i + by + list.length) % list.length].id);
        },
        pick: (n) => { const list = tabs?.list() ?? []; const tab = n === 9 ? list.at(-1) : list[n - 1]; if (tab) showTab(tab.id); },
      },
      updates: updates.packaged ? {
        check: () => updates.manualCheck(menuLanguage),
        beta: updates.channel() === 'beta',
        setBeta: (on) => updates.setChannel(on ? 'beta' : 'stable'),
      } : null,
    })));
  }
  showMenu();

  win.show();
  if (ffmpegRemoved) {
    const message = `ffmpeg or ffprobe was removed from ${ffmpegDir(DATA)} after it was downloaded (an antivirus may have quarantined it). It is not downloaded again for a day: allow it in the antivirus, or install ffmpeg from ffmpeg.org.`;
    log(`${message}\n`);
    tellFfmpeg({ state: 'failed', message });
  } else if (needFfmpeg) {
    ffmpegFetching = true;
    let shownAt = 0;
    tellFfmpeg({ state: 'downloading', progress: 0 });
    void ensureFfmpeg(DATA, {
      onProgress: (progress) => { if (Date.now() - shownAt > 500) { shownAt = Date.now(); tellFfmpeg({ state: 'downloading', progress }); } },
    }).then(() => tellFfmpeg(true), (error) => { log(`ffmpeg did not download: ${error.message}\n`); tellFfmpeg({ state: 'failed', message: error.message }); })
      .finally(() => { ffmpegFetching = false; });
  }
  mark('agents and skills set up');
  try {
    await runStudio(env);
    mark('Studio started');
  } catch (error) {
    log(`Studio did not start: ${error.stack ?? error}\n`);
    const v = makeView('failed');
    v.setVisible(true);
    void v.webContents.loadFile(here('./failed.html'), { query: { message: String(error.message ?? error) } });
  }
}

/* a terminal's Ctrl-C, or the launcher passing one on: quit the way the menu does, so Studio writes its history */
/* an error nothing caught in the app itself is written to the log; Electron's default was a dialog box over the app */
process.on('uncaughtException', (e) => log(`uncaught: ${e?.stack ?? e}\n`));
process.on('unhandledRejection', (e) => log(`unhandled rejection: ${/** @type {any} */ (e)?.stack ?? e}\n`));
process.on('SIGINT', () => app.quit());
process.on('SIGTERM', () => app.quit());
app.on('activate', () => focusWindow());
app.on('window-all-closed', () => app.quit());
app.on('before-quit', (event) => {
  /* the activity added up so far, written before anything closes */
  activity?.flush();
  quitAfterStudio(event, {
    quitting, markQuitting: () => { quitting = true; }, studio,
    /* and the ones opened only to ask (signed in? its options?), which belong to no chat */
    closeAgents: () => {
      roster?.keepSessions();
      return closeEverySessionGently(2500).catch(() => {}).then(() => { localAgents?.closeAll(); closeEverySession(); roster?.keepSessions(); });
    },
    quit: () => app.quit(),
  });
});
