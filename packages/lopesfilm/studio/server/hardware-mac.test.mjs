import { test } from 'node:test';
import assert from 'node:assert/strict';
import { macGpus, tierOf, UNIFIED_GPU_SHARE } from './hardware.mjs';

const APPLE = `Graphics/Displays:

    Apple M3 Max:

      Chipset Model: Apple M3 Max
      Type: GPU
      Bus: Built-In
      Total Number of Cores: 40
      Vendor: Apple (0x106b)
`;
const INTEL = `Graphics/Displays:

    Intel UHD Graphics 630:

      Chipset Model: Intel UHD Graphics 630
      VRAM (Dynamic, Max): 1536 MB

    AMD Radeon Pro 5500M:

      Chipset Model: AMD Radeon Pro 5500M
      VRAM (Total): 8 GB
`;

test('Apple chip: the unified memory the GPU may use counts as video memory', () => {
  const [gpu] = macGpus(APPLE, 64);
  assert.equal(gpu.name, 'Apple M3 Max (40 núcleos de GPU)');
  assert.equal(gpu.vramGb, Math.round(64 * UNIFIED_GPU_SHARE * 10) / 10);
  assert.equal(tierOf(64, gpu.vramGb), 'strong');
  assert.equal(tierOf(16, macGpus(APPLE, 16)[0].vramGb), 'balanced');
  assert.equal(tierOf(8, macGpus(APPLE, 8)[0].vramGb), 'light');
});

test('Intel Mac: each card with its own VRAM', () => {
  assert.deepEqual(macGpus(INTEL, 16), [{ name: 'Intel UHD Graphics 630', vramGb: 1.5 }, { name: 'AMD Radeon Pro 5500M', vramGb: 8 }]);
  assert.deepEqual(macGpus('', 16), []);
});
