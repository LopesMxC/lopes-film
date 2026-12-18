// @ts-check
/**
 * A picture's background taken out on this computer: IS-Net (general use) finds what the picture is of, at the side it was made for (1024 × 1024) on the
 * library's WebAssembly onnxruntime (local-asr.mjs RUNTIME), and the mask it gives, scaled back to the picture's own
 * size, becomes the alpha of a PNG of the whole picture. ffmpeg reads and writes the pictures. Nothing is sent anywhere.
 */
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { modelFile } from './local-models.mjs';
import { RUNTIME, runtimeFolder, threads } from './local-asr.mjs';

const run = promisify(execFile);
/** The side the model looks at the picture in, when it does not say. */
const DEFAULT_SIDE = 512;
/**
 * How each model wants the picture and gives the mask: IS-Net (DIS, Apache-2.0) takes pixels minus 0.5 at a square side
 * and answers with a mask between 0 and 1, stretched here to its own lowest and highest (`stretch`); MODNet (portrait
 * matting, Apache-2.0) takes the picture at its own shape, the shorter side 512 and both sides multiples of 32
 * (`short`), and answers with a true matte (hair, soft edges), kept as it is. A model that answers with logits
 * (`logits: true`) has them turned into a mask by the sigmoid.
 * @type {Record<string, { mean: number[], std: number[], logits: boolean, stretch: boolean, short?: number }>}
 */
const PROFILES = {
  'isnet-general': { mean: [0.5, 0.5, 0.5], std: [1, 1, 1], logits: false, stretch: true },
  'modnet-portrait': { mean: [0.5, 0.5, 0.5], std: [0.5, 0.5, 0.5], logits: false, stretch: false, short: 512 },
};

/** The size a model looks at a width × height picture in: its square side, or its shape with the shorter side `short`. */
export function modelSize(/** @type {number} */ width, /** @type {number} */ height, /** @type {{ short?: number }} */ profile, /** @type {number} */ side) {
  if (!profile.short) return { w: side, h: side };
  const k = profile.short / Math.min(width, height), at32 = (/** @type {number} */ v) => Math.max(32, Math.round((v * k) / 32) * 32);
  return { w: at32(width), h: at32(height) };
}

/**
 * The mask cleaned: the model's faint haze round the subject goes to nothing and its nearly-solid inside to solid
 * (`low`..`high` stretched to 0..1). With the last frame's mask (`prev`, a video), where the two nearly agree they are
 * mixed, so the edge stops shimmering from frame to frame; where the subject moved they differ and the new one wins
 * (no ghost). Pure, for the test.
 * @param {Float32Array} a mask 0..1 @param {Uint8Array | null} prev @returns {Buffer}
 */
export function cleanMask(a, prev, low = 0.06, high = 0.94) {
  const out = Buffer.alloc(a.length);
  for (let i = 0; i < a.length; i++) {
    let v = Math.min(255, Math.max(0, ((a[i] - low) / (high - low)) * 255));
    if (prev && Math.abs(v - prev[i]) < 64) v = v * 0.65 + prev[i] * 0.35;
    out[i] = Math.round(v);
  }
  return out;
}

/** The model, loaded once per process: a video's frames (cutoutMany) all use the same session. */
const sessions = new Map();
/** @param {string} id @param {string} [file] the model's file, models/<id>/model.onnx unless named @returns {Promise<{ ort: any, session: any }>} */
async function sessionOf(id, file = `models/${id}/model.onnx`) {
  const key = `${id}/${file}`;
  if (!sessions.has(key)) {
    sessions.set(key, (async () => {
      const ort = await import(pathToFileURL(modelFile(RUNTIME)).href);
      ort.env.wasm.wasmPaths = runtimeFolder();
      ort.env.wasm.numThreads = threads();
      /* its notes on how it optimized the graph are not ours to print */
      ort.env.logLevel = 'error';
      const session = await ort.InferenceSession.create(readFileSync(modelFile(file)), { logSeverityLevel: 3 });
      return { ort, session };
    })());
  }
  return sessions.get(key);
}

/**
 * Every picture of the folder `inDir` (by name) cut out into `outDir` under the same name, with the model loaded once.
 * Prints a line `{"progress":n,"of":total}` after each, for whoever started it to show.
 * @param {string} id @param {string} inDir @param {string} outDir
 */
export async function cutoutMany(id, inDir, outDir) {
  const { readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const names = readdirSync(inDir).filter((f) => /\.png$/i.test(f)).sort();
  let n = 0;
  /** @type {Uint8Array | null} */
  let prev = null;
  for (const f of names) {
    prev = (await cutout(id, join(inDir, f), join(outDir, f), prev)).mask;
    console.log(JSON.stringify({ progress: ++n, of: names.length }));
  }
  return { frames: n };
}

/**
 * The picture `src` as a PNG at `out`, its background transparent, by the model `id`. Returns its width and height,
 * how much of it was kept (0 to 1: none means the model found nothing it is of), and the mask at the model's size (for
 * the next frame of a video, `prev`). The mask is scaled back to the picture with its edge refined on the picture
 * itself (ffmpeg's guided filter), so it follows the real edge instead of a blurred one.
 * @param {string} id @param {string} src @param {string} out @param {Uint8Array | null} [prev]
 */
export async function cutout(id, src, out, prev = null) {
  const { stdout: probe } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]);
  const [width, height] = probe.trim().split(',').map(Number);
  if (!width || !height) throw new Error(`${src} is not a picture ffmpeg can read.`);
  const { ort, session } = await sessionOf(id);
  const profile = PROFILES[id] ?? PROFILES['isnet-general'];
  /* the side the model was made for (1024 in the Hugging Face one), else 512 */
  const shape = /** @type {unknown[] | undefined} */ (session.inputMetadata?.[session.inputNames[0]]?.shape ?? session.inputMetadata?.find?.((/** @type {any} */ m) => m.name === session.inputNames[0])?.shape);
  const { w, h } = modelSize(width, height, profile, typeof shape?.[2] === 'number' && shape[2] > 0 ? shape[2] : DEFAULT_SIDE);
  const { stdout: rgb } = await run('ffmpeg', ['-v', 'error', '-nostdin', '-i', src, '-frames:v', '1', '-vf', `scale=${w}:${h}:flags=bicubic`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { encoding: 'buffer', maxBuffer: 64 << 20 });
  const n = w * h;
  const input = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) input[c * n + i] = (rgb[i * 3 + c] / 255 - profile.mean[c]) / profile.std[c];
  const result = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, h, w]) });
  const logits = /** @type {Float32Array} */ (result[session.outputNames[0]].data);

  const probability = new Float32Array(n);
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = profile.logits ? 1 / (1 + Math.exp(-logits[i])) : logits[i];
    probability[i] = a;
    if (a < low) low = a;
    if (a > high) high = a;
  }
  let kept = 0;
  for (let i = 0; i < n; i++) {
    if (profile.stretch && high > low) probability[i] = (probability[i] - low) / (high - low);
    kept += Math.min(1, Math.max(0, probability[i]));
  }
  if (prev && prev.length !== n) prev = null;
  const mask = cleanMask(probability, prev);
  await writeCutout(src, out, width, height, mask, w, h);
  return { width, height, kept: Math.round((kept / n) * 1000) / 1000, mask };
}

/**
 * The picture `src` written to `out` with `mask` (w × h, one byte a pixel; `crop`: the part of it that covers the
 * picture, when the model padded it) as its alpha, scaled to the picture and its edge refined on the picture itself
 * (ffmpeg's guided filter: the guide first, then what it smooths), so it follows the real edge, not a blurred one.
 * @param {string} src @param {string} out @param {number} width @param {number} height @param {Buffer} mask @param {number} w @param {number} h
 * @param {{ w: number, h: number }} [crop] @param {{ x: number, y: number, w: number, h: number }} [place] the part of the picture the mask covers (none: all of it)
 */
export async function writeCutout(src, out, width, height, mask, w, h, crop, place) {
  const r = Math.max(2, Math.round(width / 400));
  const merge = (/** @type {boolean} */ guided) => new Promise((done, fail) => {
    /* the mask refined on its own part of the picture, then set in the whole of it (nothing leaks outside that part) */
    const p = place ?? { x: 0, y: 0, w: width, h: height };
    const scale = `[1:v]${crop ? `crop=${crop.w}:${crop.h}:0:0,` : ''}scale=${p.w}:${p.h}:flags=bicubic,format=gray[m0]`;
    const guide = `[0:v]crop=${p.w}:${p.h}:${p.x}:${p.y},format=gray[g]`;
    /* pad's black on a gray picture is 16 (video range): back to 0, or the whole picture shows faintly */
    const whole = place ? `,pad=${width}:${height}:${p.x}:${p.y}:black,lut=y='if(lte(val,16),0,val)'` : '';
    const graph = guided
      ? `${scale};${guide};[g][m0]guided=radius=${r}:eps=0.01:guidance=on${whole}[m];[0:v]format=rgba[c];[c][m]alphamerge`
      : `${scale};[m0]null${whole}[m];[0:v]format=rgba[c];[c][m]alphamerge`;
    const proc = execFile('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${w}x${h}`, '-i', '-',
      '-filter_complex', graph, '-frames:v', '1', out], (e) => (e ? fail(e) : done(undefined)));
    proc.stdin?.end(mask);
  });
  /* an ffmpeg older than 5.0 has no guided filter: the plain scaled mask then */
  await merge(true).catch(() => merge(false));
}

/** SlimSAM (Segment Anything, pruned; Apache-2.0): its two parts and how it wants the picture. */
export const SAM = { id: 'slimsam', encoder: 'models/slimsam/onnx/vision_encoder.onnx', decoder: 'models/slimsam/onnx/prompt_encoder_mask_decoder.onnx',
  side: 1024, mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225], maskSide: 256 };

/**
 * The part of the picture SAM looks at: the box grown by a tenth each way (that margin is background, which is how the
 * right mask is told from one that runs into the things round it), and which of its sides have such a margin (a box
 * at the picture's edge has none there). No box: the whole picture. All 0..1. Pure, for the test.
 * @param {number[] | undefined} box [x0, y0, x1, y1]
 */
export function samRegion(box) {
  if (!box) return { x0: 0, y0: 0, x1: 1, y1: 1, sides: [false, false, false, false] };
  const [x0, y0, x1, y1] = box, mx = (x1 - x0) * 0.1, my = (y1 - y0) * 0.1;
  const r = { x0: Math.max(0, x0 - mx), y0: Math.max(0, y0 - my), x1: Math.min(1, x1 + mx), y1: Math.min(1, y1 + my) };
  /* top, bottom, left, right */
  return { ...r, sides: [r.y0 > 0, r.y1 < 1, r.x0 > 0, r.x1 < 1] };
}

/**
 * What the person or the agent said to cut out, read and checked (pure, for the test): `box` "x0,y0,x1,y1" and `point`
 * "x,y", several split by ";" and a "!" in front of one that is not on the thing; all 0..1 of the picture.
 * @param {{ box?: string, point?: string }} a @returns {{ box?: number[], points?: number[][] }}
 */
export function samPromptOf(a) {
  const nums = (/** @type {string} */ s, /** @type {number} */ n, /** @type {string} */ what) => {
    const v = s.split(',').map((x) => Number(x.trim()));
    if (v.length !== n || v.some((x) => !Number.isFinite(x) || x < 0 || x > 1)) throw new Error(`${what} is ${n === 4 ? 'x0,y0,x1,y1' : 'x,y'}, each 0 to 1 of the picture`);
    return v;
  };
  /** @type {{ box?: number[], points?: number[][] }} */
  const p = {};
  if (a.box) {
    p.box = nums(a.box, 4, '--box');
    if (p.box[2] - p.box[0] < 0.01 || p.box[3] - p.box[1] < 0.01) throw new Error('--box is x0,y0,x1,y1 with x1 right of x0 and y1 below y0');
  }
  if (a.point) p.points = a.point.split(';').filter((s) => s.trim()).map((s) => { const off = s.trim().startsWith('!'); return [...nums(s.trim().replace(/^!/, ''), 2, '--point'), off ? 0 : 1]; });
  if (!p.box && !p.points?.length) throw new Error('say what to cut out: --box round it, or --point on it');
  if (p.points && !p.points.some((q) => q[2])) throw new Error('--point needs one point on the thing (one without "!")');
  return p;
}

/**
 * Which of SAM's masks is the thing (pure, for the test). Each candidate: the model's confidence (`iou`), how much of
 * the region's margin it covers (`border`: the thing is inside the box, so little), and how much of the box it fills
 * (`fill`: neither a speck nor the whole box). Highest score wins.
 * @param {{ iou: number, border: number, fill: number }[]} c
 */
export function samPick(c) {
  const score = (/** @type {{ iou: number, border: number, fill: number }} */ m) => m.iou - 2 * m.border - (m.fill < 0.05 ? 1 : 0) - (m.fill > 0.92 ? 0.6 : 0) + 0.15 * Math.min(m.fill, 0.7);
  let best = 0; for (let i = 1; i < c.length; i++) if (score(c[i]) > score(c[best])) best = i;
  return best;
}

/**
 * The thing in the picture `src` that the prompt points at, cut out to `out` (a PNG with transparency) by SlimSAM, for
 * a busy picture where the whole-picture models pick the wrong thing. Only the box's region (grown a tenth) is looked
 * at, at SAM's full 1024: small things keep their detail. Points the person or the agent gave (0..1 of the picture;
 * [x, y, 1] on the thing, [x, y, 0] off it) are used as they are; with a box alone, points across its middle are
 * tried, each with the region's corners as background, and the mask that stays inside the box and fills it best wins
 * (the decoder is quick; the picture is read once). `prev`: the last frame's mask, on a video.
 * @param {string} src @param {string} out @param {{ box?: number[], points?: number[][] }} prompt @param {Uint8Array | null} [prev]
 */
export async function samCutout(src, out, prompt, prev = null) {
  if (!prompt.box && !prompt.points?.length) throw new Error('say what to cut out: a box round it, or a point on it');
  const { stdout: probe } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]);
  const [width, height] = probe.trim().split(',').map(Number);
  if (!width || !height) throw new Error(`${src} is not a picture ffmpeg can read.`);
  const reg = samRegion(prompt.box);
  const cx = Math.round(reg.x0 * width), cy = Math.round(reg.y0 * height);
  const cw = Math.max(8, Math.round((reg.x1 - reg.x0) * width)), ch = Math.max(8, Math.round((reg.y1 - reg.y0) * height));
  const S = SAM.side, k = S / Math.max(cw, ch), rw = Math.max(1, Math.round(cw * k)), rh = Math.max(1, Math.round(ch * k));
  const { stdout: rgb } = await run('ffmpeg', ['-v', 'error', '-nostdin', '-i', src, '-frames:v', '1', '-vf', `crop=${cw}:${ch}:${cx}:${cy},scale=${rw}:${rh}:flags=bicubic`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { encoding: 'buffer', maxBuffer: 64 << 20 });
  const n = S * S;
  /* the region normalized, at the top left of the 1024 square, the rest 0 (the padding SAM was made with) */
  const pixels = new Float32Array(3 * n);
  for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
    const i = (y * rw + x) * 3, o = y * S + x;
    for (let c = 0; c < 3; c++) pixels[c * n + o] = (rgb[i + c] / 255 - SAM.mean[c]) / SAM.std[c];
  }
  const enc = await sessionOf(SAM.id, SAM.encoder), dec = await sessionOf(SAM.id, SAM.decoder), { ort } = enc;
  const seen = await enc.session.run({ pixel_values: new ort.Tensor('float32', pixels, [1, 3, S, S]) });
  /* the region's own 0..1 → SAM's 1024 frame */
  const at = (/** @type {number} */ x, /** @type {number} */ y) => [((x - reg.x0) / (reg.x1 - reg.x0)) * rw, ((y - reg.y0) / (reg.y1 - reg.y0)) * rh];
  const e = 0.03, corners = prompt.box ? [[e, e], [1 - e, e], [e, 1 - e], [1 - e, 1 - e]].map(([u, v]) => [reg.x0 + u * (reg.x1 - reg.x0), reg.y0 + v * (reg.y1 - reg.y0), 0]) : [];
  const given = prompt.points ?? [], box = prompt.box ?? [0, 0, 1, 1];
  const tries = given.length ? [given] : [[0.5, 0.5], [0.35, 0.5], [0.65, 0.5], [0.5, 0.35], [0.5, 0.65], [0.38, 0.38], [0.62, 0.62]]
    .map(([u, v]) => [[box[0] + u * (box[2] - box[0]), box[1] + v * (box[3] - box[1]), 1]]);
  const M = SAM.maskSide, mw = Math.max(1, Math.round((M * rw) / S)), mh = Math.max(1, Math.round((M * rh) / S));
  /* the box inside the region, in mask pixels, for how much of it a mask fills */
  const [bx0, by0] = prompt.box ? at(prompt.box[0], prompt.box[1]).map((v) => (v * M) / S) : [0, 0];
  const [bx1, by1] = prompt.box ? at(prompt.box[2], prompt.box[3]).map((v) => (v * M) / S) : [mw, mh];
  const t = Math.max(1, Math.round(Math.min(mw, mh) * 0.04));
  /** @type {{ iou: number, border: number, fill: number, logits: Float32Array }[]} */
  const found = [];
  for (const points of tries) {
    const all = [...points, ...corners];
    const answer = await dec.session.run({
      input_points: new ort.Tensor('float32', Float32Array.from(all.flatMap(([x, y]) => at(x, y))), [1, 1, all.length, 2]),
      input_labels: new ort.Tensor('int64', BigInt64Array.from(all.map(([, , on = 1]) => BigInt(on ? 1 : 0))), [1, 1, all.length]),
      image_embeddings: seen.image_embeddings, image_positional_embeddings: seen.image_positional_embeddings,
    });
    const scores = /** @type {Float32Array} */ (answer.iou_scores.data), masks = /** @type {Float32Array} */ (answer.pred_masks.data);
    for (let q = 0; q < scores.length; q++) {
      const logits = masks.subarray(q * M * M, (q + 1) * M * M);
      let edge = 0, edges = 0, inBox = 0, boxArea = 0;
      for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
        const on = logits[y * M + x] > 0;
        const side = (y < t && reg.sides[0]) || (y >= mh - t && reg.sides[1]) || (x < t && reg.sides[2]) || (x >= mw - t && reg.sides[3]);
        if (side) { edges++; if (on) edge++; }
        if (x >= bx0 && x < bx1 && y >= by0 && y < by1) { boxArea++; if (on) inBox++; }
      }
      found.push({ iou: scores[q], border: edges ? edge / edges : 0, fill: boxArea ? inBox / boxArea : 0, logits });
    }
  }
  const pick = found[samPick(found)];
  /* the mask for the region only (SAM's square cropped to it); outside the region nothing is kept */
  const probability = new Float32Array(mw * mh);
  let kept = 0;
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const v = 1 / (1 + Math.exp(-pick.logits[y * M + x])); probability[y * mw + x] = v; kept += v; }
  if (prev && prev.length !== mw * mh) prev = null;
  const mask = cleanMask(probability, prev);
  await writeCutout(src, out, width, height, mask, mw, mh, undefined, { x: cx, y: cy, w: cw, h: ch });
  return { width, height, kept: Math.round((kept / (mw * mh)) * 1000) / 1000, sure: Math.round(pick.iou * 1000) / 1000, mask };
}

/**
 * Every frame of `inDir` cut out by SlimSAM into `outDir`, each with its own box (`boxes`, in the frames' order: the
 * subject tracked through the clip), steadied by the frame before.
 * @param {string} inDir @param {string} outDir @param {number[][]} boxes
 */
export async function samMany(inDir, outDir, boxes) {
  const { readdirSync } = await import('node:fs');
  const { join } = await import('node:path');
  const names = readdirSync(inDir).filter((f) => /\.png$/i.test(f)).sort();
  /** @type {Uint8Array | null} */ let prev = null;
  let n = 0;
  for (const f of names) {
    prev = (await samCutout(join(inDir, f), join(outDir, f), { box: boxes[Math.min(n, boxes.length - 1)] }, prev)).mask;
    console.log(JSON.stringify({ progress: ++n, of: names.length }));
  }
  return { frames: n };
}
