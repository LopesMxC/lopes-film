/**
 * Lopes.Film as a connector of the Claude app (the package's `lopesfilm mcp`): written into the Claude app's own
 * settings file (claude_desktop_config.json, `mcpServers`), so the Claude app, with the person's account, memory and
 * projects, edits films in this app's Studio. The Claude app reads it when it starts again. Every other line of the
 * file is kept as it was. Reads no Electron module.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const FILE = 'claude_desktop_config.json';

/** Where the Claude app keeps its settings on this computer: each folder there is (the Store's too), else the usual one. */
export function claudeConfigFiles({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  if (platform === 'darwin') return [join(home, 'Library', 'Application Support', 'Claude', FILE)];
  if (platform !== 'win32') return [join(env.XDG_CONFIG_HOME || join(home, '.config'), 'Claude', FILE)];
  const usual = join(env.APPDATA || join(home, 'AppData', 'Roaming'), 'Claude', FILE);
  const packages = join(env.LOCALAPPDATA || join(home, 'AppData', 'Local'), 'Packages');
  let store = [];
  try { store = readdirSync(packages).filter((n) => /^Claude_/i.test(n)).map((n) => join(packages, n, 'LocalCache', 'Roaming', 'Claude', FILE)); } catch { /* no Store app */ }
  const there = [usual, ...store].filter((f) => existsSync(dirname(f)));
  return there.length ? there : [usual];
}

/** The server's entry: the app's own `lopesfilm` command, `mcp`, with the app's home and Studio. */
export function serverEntry({ binDir, env, platform = process.platform }) {
  const base = platform === 'win32'
    ? { command: 'cmd.exe', args: ['/d', '/c', join(binDir, 'lopesfilm.cmd'), 'mcp'] }
    : { command: join(binDir, 'lopesfilm'), args: ['mcp'] };
  return { ...base, env: { ...env, LOPESFILM_NO_BROWSER: '1' } };
}

/**
 * The entry written under `name` in each settings file: `{ ok, files }`, or `{ ok: false, error }` for a file that is
 * there but not JSON (left as it is, never overwritten).
 */
export function linkClaudeApp({ name, entry, files = claudeConfigFiles() }) {
  const written = [];
  for (const file of files) {
    let config = {};
    if (existsSync(file)) {
      try { config = JSON.parse(readFileSync(file, 'utf8') || '{}'); } catch { return { ok: false, error: `${file} is not valid JSON: fix it or remove it, then try again.` }; }
      if (!config || typeof config !== 'object' || Array.isArray(config)) return { ok: false, error: `${file} is not a settings file.` };
    }
    const next = { ...config, mcpServers: { ...(config.mcpServers ?? {}), [name]: entry } };
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(`${file}.${process.pid}.tmp`, `${JSON.stringify(next, null, 2)}\n`);
    renameSync(`${file}.${process.pid}.tmp`, file);
    written.push(file);
  }
  return { ok: true, files: written };
}
