import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nearItsEnd, oneRenewal } from './claude-renewal.mjs';

const signIn = (file, expiresAt) => writeFileSync(file, JSON.stringify({ claudeAiOauth: { accessToken: 'a', refreshToken: 'r'.repeat(20), expiresAt } }));

test('sessions of one account whose token is near its end renew it one at a time; a fresh one goes at once', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'renew-')), '.credentials.json');
  signIn(file, Date.now() - 60_000);
  assert.equal(nearItsEnd(file), true);
  assert.equal(nearItsEnd(join(tmpdir(), 'none', '.credentials.json')), false, 'none to read (a Mac): never held');
  const order = [];
  let inside = 0, most = 0;
  const session = (name, renews) => oneRenewal(file, async () => {
    inside++; most = Math.max(most, inside); order.push(name);
    await new Promise((r) => setTimeout(r, 40));
    if (renews) signIn(file, Date.now() + 8 * 3_600_000);
    await new Promise((r) => setTimeout(r, 200));
    inside--;
  }, { pollMs: 10 });
  const t0 = Date.now();
  await Promise.all([session('a', true), session('b'), session('c')]);
  assert.equal(order[0], 'a', 'the first renews alone');
  assert.ok(most >= 2, 'once renewed, the rest go together');
  assert.ok(Date.now() - t0 < 600, 'they waited for the renewal, not for the first to end');
  signIn(file, Date.now() + 3_600_000);
  let ran = false;
  await oneRenewal(file, async () => { ran = true; });
  assert.equal(ran, true);
});
