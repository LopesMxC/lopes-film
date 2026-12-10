import test from 'node:test';
import assert from 'node:assert/strict';
import { hitsIn } from './claudecode.mjs';

test('the pages in Claude Code\'s answer are read from its JSON list, prose around it or not', () => {
  const hits = hitsIn('Here you go:\n[{"title":"A","url":"https://a.com","excerpt":"one"},{"title":"bad","url":"ftp://x"}]\nDone.');
  assert.deepEqual(hits.map((h) => h.url), ['https://a.com']);
  assert.deepEqual(hitsIn('no list here'), []);
  assert.deepEqual(hitsIn('[not json]'), []);
});
