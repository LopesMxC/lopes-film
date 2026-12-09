import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { answer, picturesIn } from './mcp.mjs';

test('the connector answers initialize, lists its tools, runs a command in a project and brings back its pictures', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-'));
  writeFileSync(join(dir, 'a.png'), Buffer.from([137, 80, 78, 71]));
  const ran = [];
  const deps = { projects: async () => [{ name: 'Film', path: dir }], run: async (cwd, args) => { ran.push([cwd, args]); return { code: 0, out: `✓ 1 check(s) passed\n${join(dir, 'a.png')}\n` }; } };
  const init = await answer({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, deps, '1.0.0');
  assert.equal(init.result.serverInfo.name, 'lopesfilm');
  assert.equal(await answer({ jsonrpc: '2.0', method: 'notifications/initialized' }, deps, '1'), null);
  const list = await answer({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, deps, '1');
  assert.deepEqual(list.result.tools.map((t) => t.name), ['list_projects', 'lopesfilm']);
  const projects = await answer({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_projects', arguments: {} } }, deps, '1');
  assert.match(projects.result.content[0].text, /Film\t/);
  const look = await answer({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'lopesfilm', arguments: { project: dir, args: ['look', '2'] } } }, deps, '1');
  assert.deepEqual(ran, [[dir, ['look', '2']]]);
  assert.equal(look.result.content[1].type, 'image');
  const open = await answer({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'lopesfilm', arguments: { project: dir, args: ['open'] } } }, deps, '1');
  assert.equal(open.result.isError, true);
  const nowhere = await answer({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'lopesfilm', arguments: { project: 'relative' } } }, deps, '1');
  assert.equal(nowhere.result.isError, true);
  assert.deepEqual(picturesIn('nothing here', dir), []);
});
