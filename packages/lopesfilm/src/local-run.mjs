// @ts-check
/**
 * A Local model run in a process of its own (studio/server/providers/local.mjs), so its memory (a gigabyte or two) is
 * given back when it is done, and the Studio that asked goes on meanwhile. Prints what it made as one line of JSON, or
 * `{ error }`.
 *
 *   node src/local-run.mjs asr <model> <samples>          samples: 16 kHz mono 32-bit float, little-endian (ffmpeg f32le)
 *   node src/local-run.mjs cutout <model> <picture> <out.png>
 *   node src/local-run.mjs cutout-many <model> <in folder> <out folder>   (the model loaded once; a progress line per picture)
 *   node src/local-run.mjs sam - <picture> <out.png> <prompt JSON>        ({ box?, points? }, 0..1; SlimSAM)
 *   node src/local-run.mjs sam-many - <in folder> <out folder> <boxes JSON file>   (a box per frame, in order)
 */
import { readFileSync } from 'node:fs';

const [verb, id, ...rest] = process.argv.slice(2);
try {
  if (verb === 'asr') {
    const { transcribe } = await import('./local-asr.mjs');
    const bytes = readFileSync(rest[0]);
    const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + (bytes.length & ~3)));
    console.log(JSON.stringify(await transcribe(id, samples)));
  } else if (verb === 'cutout') {
    const { cutout } = await import('./local-cutout.mjs');
    const { mask: _mask, ...made } = await cutout(id, rest[0], rest[1]);
    console.log(JSON.stringify(made));
  } else if (verb === 'cutout-many') {
    const { cutoutMany } = await import('./local-cutout.mjs');
    console.log(JSON.stringify(await cutoutMany(id, rest[0], rest[1])));
  } else if (verb === 'sam') {
    const { samCutout } = await import('./local-cutout.mjs');
    const { mask: _mask, ...made } = await samCutout(rest[0], rest[1], JSON.parse(rest[2]));
    console.log(JSON.stringify(made));
  } else if (verb === 'sam-many') {
    const { samMany } = await import('./local-cutout.mjs');
    console.log(JSON.stringify(await samMany(rest[0], rest[1], JSON.parse(readFileSync(rest[2], 'utf8')))));
  } else throw new Error(`no such run: ${verb}`);
} catch (e) {
  console.log(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }));
  process.exitCode = 1;
}
