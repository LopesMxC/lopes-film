/**
 * A short record of what happens to the Claude Code sign-ins (login.log, in the app's logs folder), so that a sign-in
 * that is lost can be read afterwards: when each sign-in's token was renewed (a fingerprint of it, never the token),
 * when it runs out, what Claude Code answered each time it was asked, when a sign-in was put back from its copy, and
 * how the agent processes were ended. Kept on this computer; 256 KB at most (the older half goes first).
 * Reads no Electron module, so `node --test` can use it.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const MAX = 256 * 1024;

/** A fingerprint of a token (the first 8 hex of its hash): enough to see that it changed, nothing to use it with. @param {string} token */
export const fingerprint = (token) => createHash('sha256').update(String(token)).digest('hex').slice(0, 8);

/** What a sign-in's credentials text says, without its secrets: { fp, expires } or null. @param {string | null} text */
export function describeSignIn(text) {
  try {
    const o = JSON.parse(String(text))?.claudeAiOauth;
    if (!o || typeof o.refreshToken !== 'string') return null;
    return { fp: fingerprint(o.refreshToken), expires: Number.isFinite(o.expiresAt) ? new Date(o.expiresAt).toISOString() : null };
  } catch { return null; }
}

/** @param {{ file: string, now?: () => Date }} options @returns {(event: string, data?: Record<string, unknown>) => void} */
export function createTrace({ file, now = () => new Date() }) {
  return (event, data = {}) => {
    try {
      mkdirSync(dirname(file), { recursive: true });
      const line = `${now().toISOString()} ${event} ${Object.entries(data).map(([k, v]) => `${k}=${String(v ?? '-').replace(/\s+/g, ' ').slice(0, 160)}`).join(' ')}\n`;
      appendFileSync(file, line);
      if (statSync(file).size > MAX) { const all = readFileSync(file, 'utf8'); writeFileSync(file, all.slice(all.length / 2).replace(/^[^\n]*\n/, '')); }
    } catch { /* a record is never a failure */ }
  };
}
