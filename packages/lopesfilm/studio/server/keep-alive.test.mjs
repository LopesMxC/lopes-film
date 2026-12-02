import { test } from 'node:test';
import assert from 'node:assert/strict';
import { survivable } from './keep-alive.mjs';

test('a refused system call or a broken browser pipe keeps Studio serving; anything else ends it', () => {
  const held = Object.assign(new Error("EPERM, Permission denied: 'C:\\Users\\x\\.verkzfilm\\models\\anicraft-0.3.0'"), { code: 'EPERM', syscall: 'rm' });
  assert.equal(survivable(held), 'system');
  assert.equal(survivable(Object.assign(new Error('spawn UNKNOWN'), { code: 'UNKNOWN', syscall: 'spawn' })), 'system');
  const pipe = new Error('Target closed'); pipe.stack = 'Error\n    at x (node_modules/playwright-core/lib/a.js:1:1)';
  assert.equal(survivable(pipe), 'browser');
  assert.equal(survivable(new TypeError('x is not a function')), null);
});
