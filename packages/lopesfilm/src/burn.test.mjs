import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the burn page imports only the files copied next to it (a stray import broke H.264 export: "cacheOf is not defined")', () => {
  const src = readFileSync(new URL('./burn.mjs', import.meta.url), 'utf8');
  const page = src.slice(src.indexOf('<script type="module">'), src.indexOf('</script>'));
  const imports = [...page.matchAll(/^import .* from '(.+)';$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ['./film-subtitle.mjs']);
  assert.match(src.slice(0, src.indexOf('export const even')), /import \{ cacheOf \} from '\.\/cache-home\.mjs';/);
});
