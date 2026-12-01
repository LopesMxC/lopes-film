import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fingerprint, describeSignIn, createTrace } from './claude-trace.mjs';

test('fingerprint is short and never the token', () => {
  const fp = fingerprint('secret-token-value');
  assert.equal(fp.length, 8);
  assert.ok(!fp.includes('secret'));
});

test('describeSignIn reads fingerprint and expiry, null when missing', () => {
  const text = JSON.stringify({ claudeAiOauth: { refreshToken: 'r1', accessToken: 'a1', expiresAt: 1234 } });
  const d = describeSignIn(text);
  assert.ok(d?.fp);
  assert.equal(describeSignIn(null), null);
  assert.equal(describeSignIn('not json'), null);
});

test('trace appends events to the file', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'trace-')), 'login.log');
  const t = createTrace({ file });
  t('app started', { version: '1' });
  assert.match(readFileSync(file, 'utf8'), /app started/);
});
