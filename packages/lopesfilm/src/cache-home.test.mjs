import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cacheOf, inSyncedFolder } from './cache-home.mjs';

test('a project in a synced folder keeps its cache on this computer; any other keeps it in .film/cache', () => {
  const env = { LOCALAPPDATA: '/local' };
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
  assert.equal(cacheOf('/home/u/OneDrive/x', { ...env, LOPESFILM_CACHE_IN_PROJECT: '1' }), join('/home/u/OneDrive/x', '.film', 'cache'));
});

test('a synced project brings its poster and length from its old cache once', async () => {
  const { adoptOldCache } = await import('./cache-home.mjs');
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const base = mkdtempSync(join(tmpdir(), 'adopt-'));
  const root = join(base, 'OneDrive', 'film');
  mkdirSync(join(root, '.film', 'cache'), { recursive: true });
  writeFileSync(join(root, '.film', 'cache', 'film-duration.json'), '{"duration":3}');
  const env = { LOCALAPPDATA: join(base, 'local') };
  adoptOldCache(root, env);
  const { cacheOf } = await import('./cache-home.mjs');
  assert.equal(readFileSync(join(cacheOf(root, env), 'film-duration.json'), 'utf8'), '{"duration":3}');
  assert.equal(existsSync(join(cacheOf(root, env), 'film-poster.jpg')), false);
});
