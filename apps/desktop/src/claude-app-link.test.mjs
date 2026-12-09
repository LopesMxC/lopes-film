import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claudeConfigFiles, linkClaudeApp, serverEntry } from './claude-app-link.mjs';

test('the connector is added to the Claude app\'s settings, the rest kept; a broken file is left alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'claude-link-'));
  const file = join(dir, 'Claude', 'claude_desktop_config.json');
  mkdirSync(join(dir, 'Claude'));
  writeFileSync(file, JSON.stringify({ mcpServers: { other: { command: 'x' } }, theme: 'dark' }));
  const entry = serverEntry({ binDir: 'C:\\app\\bin', env: { LOPESFILM_HOME: 'C:\\h' }, platform: 'win32' });
  assert.deepEqual(entry.args.slice(-1), ['mcp']);
  assert.equal(entry.env.LOPESFILM_NO_BROWSER, '1');
  assert.deepEqual(linkClaudeApp({ name: 'verkzfilm', entry, files: [file] }), { ok: true, files: [file] });
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(saved.theme, 'dark');
  assert.deepEqual(Object.keys(saved.mcpServers), ['other', 'verkzfilm']);
  writeFileSync(file, '{ broken');
  assert.equal(linkClaudeApp({ name: 'verkzfilm', entry, files: [file] }).ok, false);
  assert.equal(readFileSync(file, 'utf8'), '{ broken');
  const home = mkdtempSync(join(tmpdir(), 'claude-home-'));
  assert.deepEqual(claudeConfigFiles({ platform: 'win32', env: { APPDATA: join(home, 'R'), LOCALAPPDATA: join(home, 'L') }, home }), [join(home, 'R', 'Claude', 'claude_desktop_config.json')]);
});
