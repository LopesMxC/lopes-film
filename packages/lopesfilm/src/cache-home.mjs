// @ts-check
/**
 * Where a project keeps what can be made again (frames, proxies, posters, waveforms, look and render output): its
 * `.film/cache`, or, when the project is in a folder a cloud service syncs (OneDrive, Dropbox, Google Drive, iCloud),
 * a folder of its own on this computer instead. A cache synced to the cloud is gigabytes uploaded for nothing, a sync
 * client that holds files while Studio writes them (a frame that fails to save, a slow preview), and disk and network
 * busy while editing. The project itself, its media and its history stay where they are.
 * Author: Lopes.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { studioHomeDir } from './locations.mjs';

/** Folder names a sync client keeps in the cloud. */
const SYNCED = /[\\/](OneDrive( - [^\\/]+)?|Dropbox|Google Drive|GoogleDrive|My Drive|Meu Drive|iCloud ?Drive|Mobile Documents|Box|pCloud Drive|MEGA)([\\/]|$)/i;

/** Whether `folder` is inside a folder a cloud service syncs. @param {string} folder @param {NodeJS.ProcessEnv} [env] */
export function inSyncedFolder(folder, env = process.env) {
  const abs = resolve(folder);
  const roots = [env.OneDrive, env.OneDriveConsumer, env.OneDriveCommercial].filter((r) => typeof r === 'string' && r);
  const low = (/** @type {string} */ p) => (process.platform === 'win32' ? p.toLowerCase() : p);
  if (roots.some((r) => low(abs) === low(resolve(/** @type {string} */ (r))) || low(abs).startsWith(low(resolve(/** @type {string} */ (r))) + sep))) return true;
  return SYNCED.test(abs);
}

/** Where caches of synced projects go: the computer's own app data (never synced), else the app's home. */
const localBase = (/** @type {NodeJS.ProcessEnv} */ env) => (process.platform === 'win32' && env.LOCALAPPDATA
  ? join(env.LOCALAPPDATA, 'Lopes.Film', 'project-cache')
  : join(studioHomeDir() || join(homedir(), '.lopesfilm'), 'project-cache'));

/**
 * The cache folder of the project at `root`: its `.film/cache`. Only with LOPESFILM_CACHE_LOCAL=1 does a synced
 * project's cache go to this computer. That was the default for a while and every synced project then built all its
 * proxies and frames again in the new place: tens of GB written, memory and disk full.
 * @param {string} root @param {NodeJS.ProcessEnv} [env]
 */
export function cacheOf(root, env = process.env) {
  if (env.LOPESFILM_CACHE_LOCAL === '1' && inSyncedFolder(root, env)) {
    return join(localBase(env), createHash('sha1').update(resolve(root).toLowerCase()).digest('hex').slice(0, 12));
  }
  return join(root, '.film', 'cache');
}

/**
 * The few small things worth keeping from the cache a synced project had in its own `.film/cache` before its cache moved
 * here (the projects list's poster and length, the history's file index): copied over once, so the list does not
 * draw every project again at the first start. The big things (proxies, frames) are made again when needed.
 * @param {string} root @param {NodeJS.ProcessEnv} [env]
 */
export function adoptOldCache(root, env = process.env) {
  const now = cacheOf(root, env);
  const old = join(root, '.film', 'cache');
  if (now === old) return;
  for (const name of ['film-poster.jpg', 'film-duration.json', 'history-files.json']) {
    const from = join(old, name), to = join(now, name);
    try { if (!existsSync(to) && existsSync(from)) { mkdirSync(now, { recursive: true }); copyFileSync(from, to); } } catch { /* a cache: made again */ }
  }
}

/**
 * The caches those versions built on this computer, removed in the background (all of it can be made again, and the
 * projects use their own `.film/cache` again). Nothing when LOPESFILM_CACHE_LOCAL=1. @param {NodeJS.ProcessEnv} [env]
 */
export function dropLocalCaches(env = process.env) {
  if (env.LOPESFILM_CACHE_LOCAL === '1') return;
  const dir = localBase(env);
  if (!existsSync(dir)) return;
  /* by the system, in a process of its own: Node's own removal of tens of GB took every file worker Studio has, and
     exports (and every page) waited behind it, "Waiting…" without end. A file still held stays for the next start. */
  const [cmd, args] = process.platform === 'win32' ? ['cmd.exe', ['/d', '/c', 'rmdir', '/s', '/q', dir]] : ['rm', ['-rf', dir]];
  try { spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true }).on('error', () => {}).unref(); } catch { /* next start */ }
}
