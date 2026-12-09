// @ts-check
/**
 * `lopesfilm mcp`: Lopes.Film as a connector of the Claude app (an MCP server on stdin/stdout, newline-delimited
 * JSON-RPC). The Claude app, with the person's account, memory and projects, edits films here through the same
 * `lopesfilm` commands the app's own agents run, on the Studio of this app. Two tools: the projects, and a command.
 * Written by hand: three methods do not need the SDK.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../bin/lopesfilm.mjs', import.meta.url));
/** what one command answers, at most: a long one is cut (the start and the end kept) */
const TEXT_MAX = 40_000;
const IMAGES_MAX = 4;
const COMMAND_MS = 10 * 60_000;

export const INSTRUCTIONS = 'Lopes.Film edits films (film.html) in the person\'s video editor, Studio, open on this computer. '
  + 'Before changing a film, run the lopesfilm tool with no args in its project folder and follow the manual it prints (it ends with how this person edits). '
  + 'Find the folder with list_projects. Never run `open` or `render`: Studio is already open and the person exports from it.';

const TOOLS = [
  {
    name: 'list_projects',
    description: 'The films in the person\'s Studio: each one\'s name and folder (the folder is what the lopesfilm tool runs in).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'lopesfilm',
    description: 'Run one lopesfilm command in a project\'s folder, as in a terminal: no args prints the manual; then `edit`, `look <seconds>`, `get …` and the rest, as the manual says. Pictures that `look` makes come back with the answer.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: 'The project\'s folder (full path), from list_projects.' },
        args: { type: 'array', items: { type: 'string' }, description: 'The command\'s words after `lopesfilm`, e.g. ["look", "3.5"]. Empty: the manual.' },
      },
      required: ['project'],
      additionalProperties: false,
    },
  },
];

/** One command, its words and pictures. @param {string} cwd @param {string[]} args */
export function runCommand(cwd, args, { cli = CLI, node = process.execPath, env = process.env } = {}) {
  return new Promise((done) => {
    const child = spawn(node, [cli, ...args], {
      cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      /* the Claude app's own: never a browser tab, and named in what Studio shows */
      env: { ...env, LOPESFILM_NO_BROWSER: '1', LOPESFILM_AGENT: env.LOPESFILM_AGENT || 'claude-app' },
    });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const timer = setTimeout(() => child.kill(), COMMAND_MS);
    child.once('error', (e) => { clearTimeout(timer); done({ code: 1, out: e.message }); });
    child.once('close', (code) => { clearTimeout(timer); done({ code: code ?? 1, out }); });
  });
}

/** The pictures a command's answer names (full paths to .png files that are there). @param {string} out @param {string} cwd */
export function picturesIn(out, cwd) {
  const found = [...out.matchAll(/([A-Za-z]:[\\/][^\s"'`]+?\.png|\/[^\s"'`]+?\.png|[^\s"'`]+?\.png)/g)].map((m) => (isAbsolute(m[1]) ? m[1] : resolve(cwd, m[1])));
  return [...new Set(found)].filter((f) => existsSync(f)).slice(0, IMAGES_MAX);
}

const cut = (/** @type {string} */ s) => (s.length <= TEXT_MAX ? s : `${s.slice(0, TEXT_MAX / 2)}\n… (cut) …\n${s.slice(-TEXT_MAX / 2)}`);

/** @param {string} name @param {any} input @param {{ projects: () => Promise<any[]>, run: typeof runCommand }} deps */
export async function callTool(name, input, deps) {
  if (name === 'list_projects') {
    const list = await deps.projects();
    return { content: [{ type: 'text', text: list.length ? list.map((p) => `${p.name}\t${p.path}`).join('\n') : 'No projects yet.' }] };
  }
  if (name === 'lopesfilm') {
    const project = typeof input?.project === 'string' ? input.project : '';
    if (!project || !isAbsolute(project) || !existsSync(project)) return { isError: true, content: [{ type: 'text', text: 'project: the full path of a project folder (list_projects).' }] };
    const args = Array.isArray(input?.args) ? input.args.map(String) : [];
    if (args[0] === 'open') return { isError: true, content: [{ type: 'text', text: 'Studio is already open: no `open`.' }] };
    const { code, out } = await deps.run(project, args);
    const pictures = picturesIn(out, project).map((f) => ({ type: 'image', data: readFileSync(f).toString('base64'), mimeType: 'image/png' }));
    return { ...(code === 0 ? {} : { isError: true }), content: [{ type: 'text', text: cut(out.trim() || `(exit ${code})`) }, ...pictures] };
  }
  return { isError: true, content: [{ type: 'text', text: `No tool ${name}.` }] };
}

/** One JSON-RPC message in, its answer out (null: a notification). @param {any} m @param {Parameters<typeof callTool>[2]} deps @param {string} version */
export async function answer(m, deps, version) {
  if (!m || typeof m !== 'object' || m.id === undefined) return null;
  const ok = (/** @type {any} */ result) => ({ jsonrpc: '2.0', id: m.id, result });
  switch (m.method) {
    case 'initialize':
      return ok({ protocolVersion: m.params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'lopesfilm', version }, instructions: INSTRUCTIONS });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS });
    case 'tools/call':
      try { return ok(await callTool(m.params?.name, m.params?.arguments ?? {}, deps)); }
      catch (e) { return ok({ isError: true, content: [{ type: 'text', text: e instanceof Error ? e.message : String(e) }] }); }
    default: return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: `no method ${m.method}` } };
  }
}

/** The server on stdin/stdout, until stdin ends. */
export async function serveMcp() {
  const { ensureStudio } = await import('../studio/client.mjs');
  const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  const deps = {
    projects: async () => {
      const run = await ensureStudio(() => {});
      const res = await fetch(`${run.origin}/api/projects`, { headers: { 'x-studio-key': run.key } });
      return ((await res.json())?.projects ?? []).filter((/** @type {any} */ p) => !p.missing).map((/** @type {any} */ p) => ({ name: p.name, path: p.path }));
    },
    run: runCommand,
  };
  let buffer = '';
  /** answers still being worked out: the server ends only after them */
  const pending = new Set();
  /* the Claude app gone mid-answer: nothing to write to, not a crash */
  process.stdout.on('error', () => {});
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buffer += chunk;
    for (let at = buffer.indexOf('\n'); at >= 0; at = buffer.indexOf('\n')) {
      const line = buffer.slice(0, at).trim();
      buffer = buffer.slice(at + 1);
      if (!line) continue;
      let m;
      try { m = JSON.parse(line); } catch { continue; }
      const p = answer(m, deps, version).then((r) => { if (r) process.stdout.write(`${JSON.stringify(r)}\n`); }).finally(() => pending.delete(p));
      pending.add(p);
    }
  });
  await new Promise((done) => process.stdin.once('end', done));
  await Promise.all(pending);
}
