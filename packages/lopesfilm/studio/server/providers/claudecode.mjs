// @ts-check
/**
 * Claude Code as the web search, as LS Chat searches: `claude -p` with the person's own Claude account and its own
 * WebSearch (the search the agent has in their terminal), asked for the pages as JSON. No key: connected while the
 * `claude` command is on this computer. Pages are read here, with no service (web.mjs `readPage`).
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { HITS, fetched, hitOf, queriesOf, readPage, searched, urlsOf } from './web.mjs';

/** @typedef {import('./contract.mjs').Provider} Provider */

const NAME = 'Claude Code';
const MODELS = { 'web-search': [{ id: 'haiku', name: 'Haiku' }, { id: 'sonnet', name: 'Sonnet' }] };

/** The `claude` command: on PATH, else where its installer puts it. null: not on this computer. */
export function claudeCli(env = process.env) {
  /* LOPESFILM_CLAUDE_CLI: the command to use, or '' for none (tests, where the machine's own must not count) */
  if (env.LOPESFILM_CLAUDE_CLI !== undefined) return env.LOPESFILM_CLAUDE_CLI || null;
  const win = process.platform === 'win32';
  const names = win ? ['claude.exe', 'claude.cmd'] : ['claude'];
  const dirs = [...(env.PATH ?? env.Path ?? '').split(delimiter).filter(Boolean), join(homedir(), '.local', 'bin'), join(homedir(), '.claude', 'local'),
    ...(win && env.APPDATA ? [join(env.APPDATA, 'npm')] : [])];
  for (const dir of dirs) for (const name of names) { const p = join(dir, name); if (existsSync(p)) return p; }
  return null;
}
let found = /** @type {string | null | undefined} */ (undefined);
const cli = () => (found === undefined ? (found = claudeCli()) : found);

/** The pages in Claude's answer: the JSON list in it, wherever it starts. @param {string} answer */
export function hitsIn(answer) {
  const start = answer.indexOf('['), end = answer.lastIndexOf(']');
  if (start < 0 || end <= start) return [];
  try {
    const list = JSON.parse(answer.slice(start, end + 1));
    return (Array.isArray(list) ? list : []).filter((h) => h && typeof h.url === 'string' && /^https?:\/\//.test(h.url)).slice(0, HITS).map(hitOf);
  } catch { return []; }
}

/** One `claude -p` run: the prompt on stdin, its JSON result's text back. @param {string} prompt @param {string} model @param {AbortSignal} signal */
function ask(prompt, model, signal) {
  const path = cli();
  if (!path) return Promise.reject(new Error('Claude Code is not on this computer (install it and sign in to search with it).'));
  const args = ['-p', '--output-format', 'json', '--model', model, '--allowedTools', 'WebSearch', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}'];
  return new Promise((resolve, reject) => {
    /* a .cmd runs through the shell on Windows; the folder is a blank one, so no project's CLAUDE.md is read */
    const child = spawn(path, args, { cwd: tmpdir(), shell: /\.cmd$/i.test(path), windowsHide: true, signal });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', reject);
    child.on('close', () => {
      const line = out.trim().split('\n').reverse().find((l) => l.trim().startsWith('{'));
      let r = null;
      try { r = line ? JSON.parse(line) : null; } catch { /* below */ }
      if (r && !r.is_error && typeof r.result === 'string') return resolve(r.result);
      const why = String(r?.result ?? (err.trim() || out.trim()) ?? 'no answer').slice(0, 300);
      reject(new Error(/login|auth|401/i.test(why) ? 'Claude Code is not signed in: sign in to your Claude account in it.' : `Claude Code: ${why}`));
    });
    child.stdin.end(prompt);
  });
}

/** @type {Provider} */
export default {
  id: 'claudecode',
  name: NAME,
  env: 'CLAUDE_CODE_SEARCH',
  keysUrl: 'https://claude.com/claude-code',
  billingUrl: 'https://claude.ai/settings/usage',
  verbs: ['web-search', 'web-fetch'],
  models: MODELS,
  ready: () => Boolean(cli()),
  async run(verb, args, ctx) {
    if (verb === 'web-search') {
      const { queries, ignored } = queriesOf(args);
      const model = MODELS['web-search'].find((m) => m.id === ctx.model)?.id ?? 'haiku';
      const rows = await Promise.all(queries.map(async (query) => {
        const prompt = `Search the web with your WebSearch tool for: ${query.slice(0, 400)}\n\nAnswer with only a JSON array of the best ${HITS} results, nothing else: [{"title": "...", "url": "https://...", "excerpt": "what the page says about it, one or two sentences"}]`;
        return { query, hits: hitsIn(await ask(prompt, model, ctx.signal)) };
      }));
      return searched('claudecode', rows, ignored);
    }
    if (verb === 'web-fetch') {
      const { urls, ignored } = urlsOf(args);
      const read = await Promise.all(urls.map(async (url) => {
        try { return { url, page: await readPage(url, ctx), why: '' }; } catch (e) {
          if (ctx.signal.aborted) throw e;
          return { url, page: null, why: /** @type {Error} */ (e).message };
        }
      }));
      return fetched('local', read.flatMap((r) => r.page ? [r.page] : []), read.flatMap((r) => r.page ? [] : [{ url: r.url, why: r.why }]), ignored);
    }
    throw new Error(`${NAME} does not do ${verb}.`);
  },
};
