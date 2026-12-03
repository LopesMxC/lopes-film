import { test } from 'node:test';
import assert from 'node:assert/strict';
import { integratedGraphics } from './ui-prefs.ts';

test('graphics built into the processor, or software, are light; a card of its own is not', () => {
  for (const r of ['ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)', 'Google SwiftShader', '']) assert.equal(integratedGraphics(r), true, r);
  for (const r of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3050 Laptop GPU Direct3D11)', 'ANGLE (AMD, AMD Radeon RX 6600 Direct3D11)', 'Apple M2']) assert.equal(integratedGraphics(r), false, r);
});
