// @ts-check
/**
 * Timelines of a project: its own film (the main one) and others made beside it, each a film.html in a folder of its own
 * under parts/ (`parts/tl-<name>`, as a compound clip's film is, parts.mjs). Each opens in the project's window; each
 * leads back to the project it belongs to, whose assets they all use.
 *
 * Their names (any characters, the main one's too) and their order are kept in `parts/timelines.json`, so a rename or a
 * reorder never moves a folder: the folder name is only where it lives. A new timeline takes the project's own stage,
 * rate and looks (an empty film of the same format), or is a copy of another timeline, its files named from its own
 * folder. Author: Lopes.
 */
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { FILM_FILE, filmHtml, readFilmFile } from '../../src/film-doc.mjs';
import { PARTS, srcInto, srcOutOf } from './compound.mjs';
import { EMPTY_FILM } from './film.mjs';
import { compoundOuter, writePartFilm } from './parts.mjs';

/** What a timeline's folder starts with, to tell it from a compound clip's film. */
export const TIMELINE_PREFIX = 'tl-';
/** Where the names and the order are kept, under the project's parts/. */
export const TIMELINES_META = 'timelines.json';

/** @typedef {{ folder: string, name: string, main: boolean, current: boolean, clips: number, durationMs: number }} Timeline */
/** @typedef {{ names: Record<string, string>, order: string[] }} Meta */

/** A timeline's name as its folder reads, when none was kept: `tl-versao-curta` → `versao curta`. @param {string} folderName */
export const timelineName = (folderName) => folderName.replace(TIMELINE_PREFIX, '').replace(/-+/g, ' ').trim() || folderName;

/** @param {string} root @returns {Promise<Meta>} */
async function readMeta(root) {
  try {
    const raw = JSON.parse(await readFile(join(root, PARTS, TIMELINES_META), 'utf8'));
    return {
      names: raw && typeof raw.names === 'object' && raw.names ? Object.fromEntries(Object.entries(raw.names).filter(([, v]) => typeof v === 'string')) : {},
      order: Array.isArray(raw?.order) ? raw.order.filter((/** @type {unknown} */ x) => typeof x === 'string') : [],
    };
  } catch { return { names: {}, order: [] }; }
}

/** @param {string} root @param {Meta} meta */
async function writeMeta(root, meta) {
  await mkdir(join(root, PARTS), { recursive: true });
  await writeFile(join(root, PARTS, TIMELINES_META), `${JSON.stringify(meta, null, 2)}\n`);
}

/** A film's clip count and length, for the tabs (nothing thrown). @param {string} at */
async function factsOf(at) {
  try {
    const { value } = readFilmFile(await readFile(join(at, FILM_FILE), 'utf8'));
    const tracks = /** @type {Array<{ clips?: Array<{ time?: [number, number] }> }>} */ (value?.tracks ?? []);
    let clips = 0, end = 0;
    for (const tr of tracks) for (const c of tr.clips ?? []) { clips++; if (Array.isArray(c.time)) end = Math.max(end, Number(c.time[1]) || 0); }
    return { clips, durationMs: Math.round(end * 1000) };
  } catch { return { clips: 0, durationMs: 0 }; }
}

/** A name kept to one line and 60 characters. @param {unknown} name */
const clean = (name) => String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);

/**
 * The timelines of the project `projectPath` belongs to (the main one first, then in the person's order), and which of
 * them it is.
 * @param {string} projectPath @returns {Promise<{ root: string, timelines: Timeline[] }>}
 */
export async function listTimelines(projectPath) {
  const root = compoundOuter(projectPath);
  const here = resolve(projectPath);
  const meta = await readMeta(root);
  /** @type {Timeline[]} */
  const others = [];
  const entries = await readdir(join(root, PARTS), { withFileTypes: true }).catch(() => []);
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || !entry.name.startsWith(TIMELINE_PREFIX) || !existsSync(join(root, PARTS, entry.name, FILM_FILE))) continue;
    const folder = `${PARTS}/${entry.name}`;
    others.push({ folder, name: meta.names[folder] || timelineName(entry.name), main: false, current: here === resolve(root, PARTS, entry.name), ...(await factsOf(join(root, folder))) });
  }
  const rank = (/** @type {string} */ f) => { const i = meta.order.indexOf(f); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
  others.sort((a, b) => rank(a.folder) - rank(b.folder));
  const main = { folder: '', name: meta.names[''] || '', main: true, current: here === resolve(root), ...(await factsOf(root)) };
  return { root, timelines: [main, ...others] };
}

/** The film to start a timeline with: the project's own format with no clips, or a copy of `from` named from `into`. */
async function startingFilm(/** @type {string} */ root, /** @type {string | undefined} */ from, /** @type {string} */ into) {
  const source = from === undefined ? root : from === '' ? root : join(root, from);
  const { value } = readFilmFile(await readFile(join(source, FILM_FILE), 'utf8').catch(() => ''));
  if (!value) return { ...EMPTY_FILM, tracks: [] };
  if (from === undefined) {
    /* empty, in the project's format: its stage, its rate, its looks (the head comes from writePartFilm) */
    const { tracks: _tracks, ...rest } = /** @type {Record<string, unknown>} */ (value);
    return { ...rest, tracks: [] };
  }
  /* a copy: every clip's file named again from the new folder (`assets/a.mp4` → `../../assets/a.mp4`) */
  const film = JSON.parse(JSON.stringify(value));
  for (const tr of film.tracks ?? []) for (const clip of tr.clips ?? []) {
    if (typeof clip.src !== 'string') continue;
    const fromRoot = from ? srcOutOf(clip.src, from) : clip.src;
    clip.src = srcInto(fromRoot, into);
  }
  return film;
}

/**
 * A new timeline beside the project's own film: empty in the project's format, or a copy of the timeline `from` ('' the
 * main one). Returns where it is and its name.
 * @param {string} projectPath @param {string} name @param {{ from?: string }} [options]
 */
export async function createTimeline(projectPath, name, { from } = {}) {
  const root = compoundOuter(projectPath);
  const display = clean(name) || 'Timeline';
  if (from) timelinePath(root, from);
  /* the folder the film will land in decides how its files are named: the same rule writePartFilm uses */
  const stem = `${TIMELINE_PREFIX}${display}`;
  const probe = await writePartFilm(root, stem, { ...EMPTY_FILM, tracks: [] });
  const film = await startingFilm(root, from, probe);
  const own = await readFile(join(root, probe, FILM_FILE), 'utf8');
  /* the head writePartFilm made (the project's looks) kept, the body the starting film's */
  const head = own.slice(0, own.indexOf('<body'));
  await writeFile(join(root, probe, FILM_FILE), filmHtml(/** @type {any} */ (film), `${head}<body>\n</body>\n</html>\n`));
  const meta = await readMeta(root);
  meta.names[probe] = display;
  meta.order = [...meta.order.filter((f) => f !== probe), probe];
  await writeMeta(root, meta);
  return { root, folder: probe, path: join(root, probe), name: display };
}

/** A timeline given another name (the main one too: `folder` ''). @param {string} projectPath @param {string} folder @param {string} name */
export async function renameTimeline(projectPath, folder, name) {
  const root = compoundOuter(projectPath);
  if (folder) timelinePath(root, folder);
  const display = clean(name);
  const meta = await readMeta(root);
  if (display) meta.names[folder] = display; else delete meta.names[folder];
  await writeMeta(root, meta);
  return { folder, name: display };
}

/** The timelines put in this order (the main one always stays first). @param {string} projectPath @param {string[]} folders */
export async function orderTimelines(projectPath, folders) {
  const root = compoundOuter(projectPath);
  const meta = await readMeta(root);
  meta.order = folders.filter((f) => typeof f === 'string' && f && existsSync(join(root, f, FILM_FILE)));
  await writeMeta(root, meta);
  return meta.order;
}

/** A timeline taken off the names and the order (its folder is deleted by the caller). @param {string} projectPath @param {string} folder */
export async function forgetTimeline(projectPath, folder) {
  const root = compoundOuter(projectPath);
  const meta = await readMeta(root);
  delete meta.names[folder];
  meta.order = meta.order.filter((f) => f !== folder);
  await writeMeta(root, meta);
}

/**
 * Where a timeline is: the project's own folder for the main one (`folder` empty), else a timeline's under parts/.
 * @param {string} projectPath @param {string} folder
 */
export function timelinePath(projectPath, folder) {
  const root = compoundOuter(projectPath);
  if (!folder) return root;
  const m = new RegExp(`^${PARTS}/(${TIMELINE_PREFIX}[^/\\\\]+)$`).exec(folder);
  if (!m || !existsSync(join(root, folder, FILM_FILE))) throw new Error('not a timeline of this project');
  return join(root, folder);
}

