/**
 * Studio, inside the app: an Electron utility process running the open-source Studio (the `lopesfilm` package's
 * `startStudio`), serving the window's page (shell/) as its editor. It is the machine's Studio (`advertise`): an
 * agent's `lopesfilm open` finds it and shows its project in the app's window, not in a browser.
 *
 * Talks to the main process over `process.parentPort`:
 *   → { type: 'ready', origin, filmOrigin, key }   listening
 *   → { type: 'failed', code, message }              could not start (code 'EADDRINUSE': the port is taken)
 *   → { type: 'browser', state: 'downloading' | 'ready' | 'failed', message? }   the headless browser pages draw in
 *   → { type: 'ffmpeg', found }                      whether ffmpeg and ffprobe are on the PATH (video pictures, sound, export)
 *   → { type: 'open', url }                          Studio wants something shown in the person's browser
 *   → { type: 'ask', id, text }                      a question for the person's agent's own model (askAgent)
 *   → { type: 'ask-cancel', id }                     that question no longer wanted
 *   ← { type: 'answer', id, text | error, code? }    its answer
 *   → { type: 'search', id, url, item, title, excerpt, query, showMs }   a web search in the app's browser window (search-window.mjs)
 *   → { type: 'search-cancel', id }                  that search stopped
 *   ← { type: 'searched', id, hits | error }         what it found
 *   ← { type: 'quit' }                               stop (history is written first)
 *   ← { type: 'working', folders }                   the folders the chat's agents are working in now (not deletable)
 */
import { spawn } from 'node:child_process';
import { constants, setPriority } from 'node:os';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { keepStudioAlive, startStudio } from 'lopesfilm/studio';
import { browserInstalled } from 'lopesfilm/host';

/* nothing uncaught ends the app's Studio over a file Windows holds (it had no handler at all: Node's default ended it) */
keepStudioAlive();

/* Studio and all it starts (the browsers that draw, ffmpeg) run below normal priority: an export may take every core
   that is free, but never from the app's window or the person's other programs (Windows hands the priority class on
   to the programs a process starts). On a computer without a graphics card the browsers draw on the processor. */
try { setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed here: normal priority */ }

const parent = process.parentPort;
const send = (message) => parent.postMessage(message);

let studio = null;
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await studio?.close().catch(() => {});
  process.exit(0);
}
/** the folders the chat's agents are working in, as the main process last told */
let working = [];
/** the questions asked of the person's agent, waiting for their answers, by id */
const asking = new Map();
parent.on('message', ({ data }) => {
  if (data?.type === 'quit') void stop();
  if (data?.type === 'working' && Array.isArray(data.folders)) working = data.folders.filter((f) => typeof f === 'string');
  if (data?.type === 'answer' || data?.type === 'searched') asking.get(data.id)?.(data);
});

/* the web search of `lopesfilm get` opens in the app's own browser window (providers/browser.mjs looks for this) */
globalThis.lopesfilmSearchWindow = (/** @type {Record<string, unknown>} */ request, /** @type {AbortSignal} */ signal) => {
  const id = randomUUID();
  return new Promise((resolve, reject) => {
    const cancel = () => { asking.delete(id); send({ type: 'search-cancel', id }); reject(signal.reason ?? new Error('stopped')); };
    asking.set(id, (answer) => {
      asking.delete(id);
      signal.removeEventListener('abort', cancel);
      if (Array.isArray(answer.hits)) resolve(answer.hits); else reject(new Error(String(answer.error ?? 'The search window gave nothing.')));
    });
    signal.addEventListener('abort', cancel, { once: true });
    send({ type: 'search', id, ...request });
  });
};

/**
 * One question answered by the person's agent's own model (the main process picks the agent and asks it, with no
 * chat): Studio's own work that needs a model, such as translating subtitles.
 * @param {string} text @param {AbortSignal} [signal] @param {import('./studio.mjs').WritingModel} [model]
 * @param {import('./studio.mjs').WritingImage[]} [images] @returns {Promise<string>}
 */
function askAgent(text, signal, model, images) {
  const id = randomUUID();
  return new Promise((resolve, reject) => {
    const cancel = () => { asking.delete(id); send({ type: 'ask-cancel', id }); reject(signal?.reason ?? new Error('stopped')); };
    asking.set(id, (answer) => {
      asking.delete(id);
      signal?.removeEventListener('abort', cancel);
      if (typeof answer.text === 'string') resolve(answer.text);
      else reject(Object.assign(new Error(String(answer.error ?? 'The agent did not answer.')), answer.code ? { code: answer.code } : {}));
    });
    signal?.addEventListener('abort', cancel, { once: true });
    send({ type: 'ask', id, text, model, images });
  });
}

const port = Number(process.env.LOPESFILM_STUDIO_PORT);
try {
  studio = await startStudio({
    port: Number.isInteger(port) ? port : 0,
    advertise: true,
    openBrowser: (url) => send({ type: 'open', url }),
    /* another app (or `lopesfilm open`) asked this Studio to stop: the window still needs it, so it stays and says so */
    stays: true,
    working: () => working,
    askAgent,
    /* the window's page, Studio's editor with the chat beside it (shell/), in place of the editor alone */
    ...(process.env.LOPESFILM_EDITOR_DIR ? { editorDir: process.env.LOPESFILM_EDITOR_DIR } : {}),
  });
  send({ type: 'ready', origin: studio.origin, filmOrigin: studio.filmOrigin, key: studio.key });
} catch (e) {
  send({ type: 'failed', code: e?.code ?? null, message: e?.message ?? String(e) });
  process.exit(1);
}

/* both asked at once, without holding Studio up (each start of a program on Windows waits on the antivirus) */
void Promise.all(['ffmpeg', 'ffprobe'].map((bin) => new Promise((done) => {
  const child = spawn(bin, ['-version'], { stdio: 'ignore', windowsHide: true });
  child.once('error', () => done(false));
  child.once('exit', () => done(true));
}))).then((found) => send({ type: 'ffmpeg', found: found.every(Boolean) }));

/* Studio draws pages' pictures in Playwright's headless browser: download it once, the first time (about 100 MB) */
/* looked for on disk: starting one just to see (Vulkan, Direct3D and a video tried on Windows) slowed every app start */
{
  if (browserInstalled()) send({ type: 'browser', state: 'ready' });
  else {
    send({ type: 'browser', state: 'downloading' });
    const lopesfilm = dirname(createRequire(import.meta.url).resolve('lopesfilm/package.json'));
    const cli = join(dirname(createRequire(join(lopesfilm, 'package.json')).resolve('playwright-core/package.json')), 'cli.js');
    const child = spawn(process.execPath, [cli, 'install', 'chromium-headless-shell'], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: 'ignore', windowsHide: true });
    child.once('exit', (code) => send(code === 0 ? { type: 'browser', state: 'ready' } : { type: 'browser', state: 'failed', message: `the download stopped (${code})` }));
    child.once('error', (error) => send({ type: 'browser', state: 'failed', message: error.message }));
  }
}

/* a Studio whose app is gone (ended from the Task Manager, crashed) ends too, with its browsers: one left behind
   holds its port, its memory and its browsers, and the next start is slower for it */
const appPid = process.ppid;
setInterval(() => {
  try { process.kill(appPid, 0); } catch { void stop(); setTimeout(() => process.exit(0), 3000).unref(); }
}, 5000).unref();
