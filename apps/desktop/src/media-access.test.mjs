import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

/* electron stood in for: what the system answers is set by each test (globalThis.__media) */
const stub = `const m = () => globalThis.__media;
export const systemPreferences = {
  getMediaAccessStatus: (k) => m().status[k],
  askForMediaAccess: async (k) => { m().asked.push(k); m().status[k] = m().answer; return m().answer === 'granted'; },
  isTrustedAccessibilityClient: (prompt) => { if (prompt) m().asked.push('accessibility'); return m().trusted; },
};
export const shell = { openExternal: async (url) => { m().opened.push(url); } };`;
const loader = `export async function resolve(s, c, next) { if (s === 'electron') return { url: 'data:text/javascript,' + encodeURIComponent(${JSON.stringify(stub)}), shortCircuit: true }; return next(s, c); }`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, import.meta.url);
const media = await import('./media-access.mjs');

const fresh = (status = {}, answer = 'granted', trusted = false) => {
  globalThis.__media = { status: { microphone: 'not-determined', camera: 'not-determined', ...status }, answer, trusted, asked: [], opened: [] };
  return globalThis.__media;
};
const ask = (handler, details) => new Promise((done) => handler(null, 'media', done, details));

test('a Mac asks the system only when it was not determined', async () => {
  let s = fresh();
  assert.equal(await media.request('microphone', 'darwin'), 'granted');
  assert.deepEqual(s.asked, ['microphone']);
  s = fresh({ camera: 'denied' });
  assert.equal(await media.request('camera', 'darwin'), 'denied');
  assert.deepEqual(s.asked, []);
  s = fresh({}, 'granted', true);
  assert.equal(await media.request('accessibility', 'darwin'), 'granted');
  assert.equal(media.status('accessibility', 'linux'), 'granted');
});

test('the page asks for sound and picture: each asked first on a Mac, refused if one is', async () => {
  const handler = media.permissionHandler((o) => o.startsWith('http://127.0.0.1:4317'), { platform: 'darwin' });
  let s = fresh();
  assert.equal(await ask(handler, { securityOrigin: 'http://127.0.0.1:4317/', mediaTypes: ['audio', 'video'] }), true);
  assert.deepEqual(s.asked, ['microphone', 'camera']);
  s = fresh({ camera: 'denied' });
  assert.equal(await ask(handler, { securityOrigin: 'http://127.0.0.1:4317/', mediaTypes: ['audio', 'video'] }), false);
  fresh();
  assert.equal(await ask(handler, { securityOrigin: 'https://elsewhere.example/', mediaTypes: ['audio'] }), false);
  assert.equal(await new Promise((done) => handler(null, 'notifications', done, {})), true);
});

test('the settings pane of each kind', async () => {
  const s = fresh();
  assert.equal(await media.openSettings('camera', 'darwin'), true);
  assert.match(s.opened[0], /Privacy_Camera$/);
  assert.equal(await media.openSettings('camera', 'win32'), true);
  assert.equal(s.opened[1], 'ms-settings:privacy-webcam');
  assert.equal(await media.openSettings('accessibility', 'linux'), false);
});
