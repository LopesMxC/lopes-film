import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filmHtml } from '../../src/film-doc.mjs';
import { EMPTY_FILM } from './film.mjs';
import { createTimeline, listTimelines, timelinePath } from './timelines.mjs';

const project = () => { const d = mkdtempSync(join(tmpdir(), 'tl-')); writeFileSync(join(d, 'film.html'), filmHtml(EMPTY_FILM)); return d; };

test('a project has its main timeline, and new ones appear beside it', async () => {
  const d = project();
  assert.deepEqual((await listTimelines(d)).timelines.map((t) => [t.main, t.current]), [[true, true]]);
  const made = await createTimeline(d, 'Versão curta');
  assert.match(made.folder, /^parts\/tl-Versão-curta$/);
  assert.ok(existsSync(join(d, made.folder, 'film.html')));
  const second = await createTimeline(d, 'Versão curta');
  assert.notEqual(second.folder, made.folder);
  const { timelines } = await listTimelines(d);
  assert.equal(timelines.length, 3);
  assert.equal(timelines[1].name, 'Versão curta');
});

test('from inside a timeline the list is the same project, with that one current; compound clips are not timelines', async () => {
  const d = project();
  const made = await createTimeline(d, 'Teaser');
  mkdirSync(join(d, 'parts', 'compound'), { recursive: true });
  writeFileSync(join(d, 'parts', 'compound', 'film.html'), filmHtml(EMPTY_FILM));
  const { timelines } = await listTimelines(made.path);
  assert.deepEqual(timelines.map((t) => [t.main, t.current]), [[true, false], [false, true]]);
});

test('only a timeline of the project can be opened', async () => {
  const d = project();
  const made = await createTimeline(d, 'A');
  assert.equal(timelinePath(d, ''), d);
  assert.equal(timelinePath(made.path, made.folder), made.path);
  assert.throws(() => timelinePath(d, 'parts/compound'), /not a timeline/);
  assert.throws(() => timelinePath(d, 'parts/tl-nope'), /not a timeline/);
  assert.throws(() => timelinePath(d, '../x'), /not a timeline/);
});

test('a new timeline takes the project\'s format; a copy keeps every clip and names its files from its own folder', async () => {
  const d = mkdtempSync(join(tmpdir(), 'tl-'));
  writeFileSync(join(d, 'film.html'), filmHtml({ stage: { w: 1080, h: 1920 }, tracks: [{ clips: [{ id: 'a', src: 'assets/a.mp4', time: [0, 4] }] }] }));
  const empty = await createTimeline(d, 'Reels 9:16');
  const { readFileSync } = await import('node:fs');
  const { readFilmFile } = await import('../../src/film-doc.mjs');
  const blank = readFilmFile(readFileSync(join(d, empty.folder, 'film.html'), 'utf8')).value;
  assert.deepEqual(blank.stage, { w: 1080, h: 1920 }, 'the project\'s stage, not 16:9');
  assert.equal(blank.tracks.length, 0);
  const copy = await createTimeline(d, 'Cópia', { from: '' });
  const copied = readFilmFile(readFileSync(join(d, copy.folder, 'film.html'), 'utf8')).value;
  assert.equal(copied.tracks[0].clips[0].src, '../../assets/a.mp4');
  const copyOfCopy = await createTimeline(d, 'Cópia 2', { from: copy.folder });
  const again = readFilmFile(readFileSync(join(d, copyOfCopy.folder, 'film.html'), 'utf8')).value;
  assert.equal(again.tracks[0].clips[0].src, '../../assets/a.mp4');
  const list = (await listTimelines(d)).timelines;
  assert.deepEqual(list.map((t) => t.name), ['', 'Reels 9:16', 'Cópia', 'Cópia 2']);
  assert.equal(list[2].clips, 1);
  assert.equal(list[2].durationMs, 4000);
});

test('names keep any character, the main one can be named, and the order is the person\'s', async () => {
  const { renameTimeline, orderTimelines, forgetTimeline } = await import('./timelines.mjs');
  const d = project();
  const a = await createTimeline(d, 'A');
  const b = await createTimeline(d, 'B');
  await renameTimeline(d, a.folder, 'Versão #1 — "final"');
  await renameTimeline(d, '', 'Corte principal');
  await orderTimelines(d, [b.folder, a.folder]);
  let list = (await listTimelines(d)).timelines;
  assert.deepEqual(list.map((t) => t.name), ['Corte principal', 'B', 'Versão #1 — "final"']);
  assert.equal(a.folder, (await listTimelines(d)).timelines[2].folder, 'a rename never moves the folder');
  await forgetTimeline(d, b.folder);
  list = (await listTimelines(d)).timelines;
  assert.equal(list[2].name, 'B', 'a folder still there is still listed (last), by its folder name');
});
