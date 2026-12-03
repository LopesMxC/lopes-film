import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cacheOf, inSyncedFolder } from './cache-home.mjs';

test('every project keeps its cache in .film/cache; a synced one goes to this computer only when asked', () => {
  assert.equal(cacheOf('/home/u/OneDrive/Videos/film', { LOCALAPPDATA: '/local' }), join('/home/u/OneDrive/Videos/film', '.film', 'cache'));
  const env = { LOCALAPPDATA: '/local', LOPESFILM_CACHE_LOCAL: '1' };
  assert.equal(inSyncedFolder('/home/u/OneDrive/Videos/film', env), true);
  assert.equal(inSyncedFolder('/home/u/OneDrive - Verkz/film', env), true);
  assert.equal(inSyncedFolder('/home/u/Dropbox/film', env), true);
  assert.equal(inSyncedFolder('/home/u/Videos/film', env), false);
  assert.equal(inSyncedFolder('/data/clips/film', { OneDrive: '/data/clips' }), true, 'wherever Windows says OneDrive is');
  assert.equal(cacheOf('/home/u/Videos/film', env), join('/home/u/Videos/film', '.film', 'cache'));
  const synced = cacheOf('/home/u/OneDrive/Videos/film', env);
  assert.ok(!synced.includes('OneDrive'), synced);
  assert.equal(synced, cacheOf('/home/u/OneDrive/Videos/film', env), 'the same folder every time');
  assert.notEqual(synced, cacheOf('/home/u/OneDrive/Videos/other', env));
});

test('a synced project brings its poster and length from its old cache once', async () => {
  const { adoptOldCache } = await import('./cache-home.mjs');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const base = mkdtempSync(join(tmpdir(), 'adopt-'));
  const root = join(base, 'OneDrive', 'film');
  mkdirSync(join(root, '.film', 'cache'), { recursive: true });
  writeFileSync(join(root, '.film', 'cache', 'film-duration.json'), '{"duration":3}');
  const env = { LOCALAPPDATA: join(base, 'local'), LOPESFILM_CACHE_LOCAL: '1' };
  adoptOldCache(root, env);
  const { cacheOf } = await import('./cache-home.mjs');
  assert.equal(readFileSync(join(cacheOf(root, env), 'film-duration.json'), 'utf8'), '{"duration":3}');
  assert.equal(existsSync(join(cacheOf(root, env), 'film-poster.jpg')), false);
});

test('the caches those versions left on this computer are removed by the system, outside Studio', async () => {
  const { mkdirSync, writeFileSync, existsSync } = await import('node:fs');
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const local = mkdtempSync(join(tmpdir(), 'lf-drop-'));
  const env = { LOCALAPPDATA: local };
  const { dropLocalCaches, cacheOf: localCache } = await import('./cache-home.mjs');
  const dir = localCache('/home/u/OneDrive/x', { ...env, LOPESFILM_CACHE_LOCAL: '1' });
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'proxy.mp4'), 'x');
  dropLocalCaches(env);
  for (let i = 0; i < 50 && existsSync(dir); i += 1) await new Promise((r) => setTimeout(r, 100));
  assert.equal(existsSync(dir), false);
});
