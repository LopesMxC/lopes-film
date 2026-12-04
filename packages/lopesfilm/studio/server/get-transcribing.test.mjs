import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localTranscription } from './get.mjs';

test('asking again for a transcription going on waits on the same one, it does not start over', async () => {
  let runs = 0; let finish;
  const provider = { run: () => { runs += 1; return new Promise((r) => { finish = r; }); } };
  const a = localTranscription('/p', { src: 'v.mp4' }, provider, { model: 'whisper-small', signal: new AbortController().signal });
  const b = localTranscription('/p', { src: 'v.mp4' }, provider, { model: 'whisper-small', signal: new AbortController().signal });
  assert.equal(runs, 1);
  assert.equal(a, b);
  finish({ text: '', words: [] });
  await a.done.catch(() => {});
  localTranscription('/p', { src: 'v.mp4' }, provider, { model: 'whisper-small' });
  assert.equal(runs, 2, 'a finished one is not kept');
});
