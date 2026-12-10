/**
 * One renewal of a Claude sign-in at a time. A Claude Code sign-in's access token lasts hours and is renewed with a
 * refresh token that works once: several sessions of one account opened together with the token run out (the app's
 * crew opens three at once) each renew it, the first wins, and the rest find their refresh token spent: "OAuth session
 * expired and could not be refreshed", and Claude Code signs that account out (seen in login.log, three sessions of
 * the computer's own account opened in the same second, its token two hours past). So while an account's token is near
 * its end, its sessions start and ask one at a time, until the file shows a new one. Reads no Electron module.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { folderOf } from './claude-keeper.mjs';

/** A token this close to its end is renewed by the next request. */
const NEAR_MS = 10 * 60_000;
/** The longest one session holds the others while it renews. */
const HOLD_MS = 90_000;

/** The account's sign-in file (the computer's own: CLAUDE_CONFIG_DIR, or ~/.claude). */
export const signInFile = (/** @type {string | null | undefined} */ configDir, env = process.env) => join(folderOf(configDir ?? null, env), '.credentials.json');

/** Whether the sign-in in `file` needs renewing: false when there is none to read (a Mac keeps it in its keychain). */
export function nearItsEnd(/** @type {string} */ file, now = Date.now()) {
  try {
    const at = Number(JSON.parse(readFileSync(file, 'utf8'))?.claudeAiOauth?.expiresAt);
    return Number.isFinite(at) && at - now < NEAR_MS;
  } catch { return false; }
}

/** @type {Map<string, Promise<void>>} */
const renewing = new Map();

/**
 * Run `work` (a session's start, or its turn) for the account whose sign-in is `file`: at once when its token is
 * fresh; else after any other session renewing it, alone until the file shows it renewed (or `work` ends, or HOLD_MS).
 * @template T @param {string | null} file @param {() => Promise<T>} work @returns {Promise<T>}
 */
export async function oneRenewal(file, work, { holdMs = HOLD_MS, pollMs = 500 } = {}) {
  if (!file || !nearItsEnd(file)) return work();
  for (let other = renewing.get(file); other; other = renewing.get(file)) {
    await other;
    if (!nearItsEnd(file)) return work();
  }
  let release = () => {};
  const held = new Promise((done) => { release = () => done(undefined); });
  renewing.set(file, held);
  const watch = setInterval(() => { if (!nearItsEnd(file)) end(); }, pollMs);
  const limit = setTimeout(() => end(), holdMs);
  limit.unref?.();
  function end() {
    clearInterval(watch);
    clearTimeout(limit);
    if (renewing.get(file) === held) renewing.delete(file);
    release();
  }
  try { return await work(); } finally { end(); }
}
