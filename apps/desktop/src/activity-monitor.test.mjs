import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { addSample, createActivityMonitor, dayOf, expired, parseLsappinfoFront, parseLsappinfoName, parseSample, summary, TITLES_PER_APP } from './activity-monitor.mjs';

test('lsappinfo: the app in front and its name', () => {
  assert.equal(parseLsappinfoFront('ASN:0x0-0x1d01d:\n'), 'ASN:0x0-0x1d01d:');
  assert.equal(parseLsappinfoFront(''), '');
  assert.equal(parseLsappinfoName('"LSDisplayName"="Google Chrome"\n'), 'Google Chrome');
  assert.equal(parseLsappinfoName('"LSDisplayName"="Say \\"hi\\""'), 'Say "hi"');
  assert.equal(parseLsappinfoName('nothing'), '');
});

test('a reader line: an app is needed, the title is cut short', () => {
  assert.deepEqual(parseSample('{"app":"Code","title":"main.mjs"}'), { app: 'Code', title: 'main.mjs' });
  assert.equal(parseSample('{"app":"","title":"x"}'), null);
  assert.equal(parseSample('not json'), null);
  assert.equal(parseSample(JSON.stringify({ app: 'A', title: 'x'.repeat(500) })).title.length, 200);
});

test('a day adds up per app, titles only when kept, the least used dropped', () => {
  const day = { day: '2026-11-27', apps: {} };
  addSample(day, { app: 'Safari', title: 'Docs' }, 5, false);
  addSample(day, { app: 'Safari', title: 'Docs' }, 5, true);
  addSample(day, { app: 'Code', title: '' }, 30, true);
  assert.equal(day.apps.Safari.seconds, 10);
  assert.deepEqual(day.apps.Safari.titles, { Docs: 5 });
  assert.deepEqual(summary(day).map((r) => r.app), ['Code', 'Safari']);
  for (let i = 0; i < TITLES_PER_APP + 5; i++) addSample(day, { app: 'Code', title: `f${i}` }, i + 1, true);
  assert.equal(Object.keys(day.apps.Code.titles).length, TITLES_PER_APP);
  assert.ok(!('f0' in day.apps.Code.titles));
});

test('days older than 30 are the ones to erase', () => {
  const now = new Date(2026, 10, 27);
  assert.deepEqual(expired(['2026-10-01.json', '2026-11-20.json', 'settings.json'], now), ['2026-10-01.json']);
  assert.equal(dayOf(now), '2026-11-27');
});

test('the monitor: off at first, counts only while on and not idle, writes and erases its days', () => {
  const dir = mkdtempSync(join(tmpdir(), 'activity-'));
  let t = new Date(2026, 10, 27, 10, 0, 0).getTime();
  let idle = 0;
  const m = createActivityMonitor({ dir, idleSeconds: () => idle, platform: 'test', now: () => new Date(t) });
  try {
  assert.equal(m.snapshot().enabled, false);
  m.set({ enabled: true, titles: true });
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')), { enabled: true, titles: true });
  m._took({ app: 'Figma', title: 'Tela' });
  t += 5000; m._took({ app: 'Figma', title: 'Tela' });
  t += 5000; m._took({ app: 'Chrome', title: '' });
  t += 5000; m._took({ app: 'Chrome', title: '' });
  idle = 300;
  t += 5000; m._took({ app: 'Chrome', title: '' });
  t += 5000; m._took({ app: 'Chrome', title: '' });
  const today = m.snapshot().today;
  assert.deepEqual(today.map((r) => [r.app, r.seconds]), [['Figma', 10], ['Chrome', 5]]);
  assert.deepEqual(today[0].titles, [{ title: 'Tela', seconds: 10 }]);
  m.set({ enabled: false });
  assert.ok(readdirSync(dir).includes('2026-11-27.json'));
  assert.equal(m.snapshot().now, null);
  m.erase();
  assert.ok(!readdirSync(dir).includes('2026-11-27.json'));
  assert.deepEqual(m.snapshot().today, []);
  } finally { m.stop(); }
  writeFileSync(join(dir, 'settings.json'), '{bad');
  assert.equal(createActivityMonitor({ dir, idleSeconds: () => 0, platform: 'test' }).snapshot().enabled, false);
});
