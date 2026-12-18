---
name: depth
description: Depth edits on real footage, the "composited" short-form look - captions, text and objects that go behind and around a person, a sentence that spirals round them in 3D, a glowing ring orbiting them, a huge word behind the head, glass cards, inflated 3D words, 3D models in the room, a "replying to a comment" opener and a before/after. Read it when the person asks for captions or text behind someone, 3D text, a spiral, objects in the scene, a comment reply video, or this kind of edit.
category: motion
---

# Depth: text and objects in the person's space

The look: the person stands *inside* the graphics. Words wind round them, sit behind their head, a 3D object enters the room, and it opens on a comment it answers. Every trick is the same stack of tracks, top first:

1. a comment card (`comment-card.html`), the first 2-3 s only
2. what goes **in front** of the person: the front half of a spiral, a word that pops out
3. the **cut-out person**: `lopesfilm get cutout-video --src assets/a.mp4` (a transparent WebM, the same length, at the clip's rate up to 30 fps). With MODNet installed (Settings → Services → Local services; made for people: hair, soft edges, steady edge) up to 900 frames (30 s at 30 fps); with IS-Net alone 240. Do it per shot, on the shot that needs it, trimmed first. If the person asks for a better cut-out and MODNet is not installed, tell them to install it there

   **A thing in a busy scene** (one person in a crowd, a product on a cluttered table, not the main subject): say which. Look at the picture or the first frame (`get video-watch`, or a still) and give `--box x0,y0,x1,y1` round it (0 to 1 of the picture; a tenth of margin is fine) and/or `--point x,y` on it (`;` between points, `!` in front of one off it): `get cutout --src assets/p.jpg --box 0.52,0.03,1,0.8`, `get cutout-video --src assets/a.mp4 --box ...` (the box on the first frame, followed through the clip; slow, at most 300 frames: trim first). It needs SlimSAM installed (Settings → Services → Local services). In Studio: the file's tools, "Cut out an object".
4. what goes **behind** the person: the back half of the spiral, `inflated-text.html`, a 3D model
5. the footage itself, graded

The cut-out (3) is the same clip as (5), at the same `at` and the same `#t=` in, so they line up frame for frame. Check one still of the stack (`lopesfilm look`) at a moment when the person moves: the edge must hold.

## The pieces, in this skill's folder

Copy a piece into the project's `scenes/` and set it on its `<body>`; each says its settings in its first comment. All are transparent pages whose picture depends only on t.

- `spiral-text.html`: a sentence on a tilted 3D helix turning round the person, the far letters seen from behind. Put **two copies** with the same settings: `data-layer="back"` on track 4, `data-layer="front"` on track 2. Centre it on the body (`data-x`, `data-y`, read off a `look` frame), radius about the shoulders' width. Wrap the word that matters in `*stars*` for the accent colour.
- `inflated-text.html`: one or two words in fat glossy 3D letters that pop in and float. Behind the head reads as "in the room"; over the shoulder as "popping out". Chrome: `--base: #d9dde3; --deep: #6b7280`.
- `comment-card.html`: the opener, a generic comment card (name, time, comment, heart). Write the comment the video answers; never copy a real person's name or picture.
- `stack-title.html`: one huge thin word with a small line above and below ("real estate / pro / for listing reels"), behind the head on track 4 so the head covers part of it; an optional glass tag (`data-tag`) pointing at a spot. The word of the moment, not a sentence.
- `glow-ring.html`: a band of light orbiting the waist, chest or head with a comet running round it, optional words riding it (`data-text`). Two copies like the spiral: `data-layer="back"` under the cut-out, `"front"` over it. Centre it on the body, `data-width` a little wider than the shoulders.
- `glass-cards.html`: two to five phone-shaped glass cards with the project's pictures or videos (`data-items`, paths relative to the page), fanned in front of the person, popping in one by one. For results, examples, "what I made". Over the cut-out, low in the frame, beside the hands.
- `face-hud.html`: a tracking frame that follows the face (corner brackets with small readouts, or a dashed box), a big word pinned over it ("10x") and a line under it. Run `lopesfilm get face-track` on the clip first and give the page its JSON (`data-track`) and the clip's in point (`data-from`); it needs the video filling the frame. Over everything, on the line it illustrates.
- `glow-ring.html` with `data-mode="ribbon"`: a solid satin band wrapping the person instead of light (`--color: #8a5a2b; data-thick=".03"`), front and back halves the same way.
- 3D objects: a `.glb` on a track (motion skill, "3D models") makes `scenes/3d-<name>.html`; set its `CAMERA` and update function so the object enters from the edge and settles in the room, under or over the cut-out as the depth needs. Get a model the person may use: one they give, or one free to use (CC0) with `lopesfilm get web-download`.

## Captions behind the presenter

A caption track is drawn over the tracks below it and under the ones above (SPEC: Captions), so the captions pass behind the person when the cut-out sits on a track just above the caption track: footage, then the captions, then the cut-out. In Studio it is one button on the video clip (Inspector, video tools: "Captions behind you"): it takes the background out and puts the cut-out there, its sound off. Yourself: `get cutout-video` on the presenter's file, then `lopesfilm edit` an `insert` of the presenter clip's copy with the new `src` (same `#t=`, `at`, box, style, `volume` 0) on a new track (`"track": {"insert": <the caption track's index>}`). Put the words where the body covers part of them (low on the chest, across the shoulders): fully hidden words cannot be read. Refine a soft or flickering edge with the cut-out clip's Mask (a shape round the person, feathered), or mask the person by hand with it when the cut-out misses.

## A new room

"Put me in another room": the cut-out person (step 3) over a new background instead of the footage. The room is a picture or a short video the person gives, or `get image` / `get video` ("moody living room at night, warm lamps, shallow depth of field, eye-level, empty"), framed like the shot (same height of camera, same lens feel). Make the person belong there: grade them to the room's light (warm lamps → `sepia(.15) saturate(1.1) brightness(.92)`), a soft shadow under them (a blurred dark ellipse page), the room a little out of focus (`filter: blur(2px)` on it) and the same grain over both (`film-look.html`). Check the edge against the new background on a fast move.

## Mixed-type captions

Captions that mix a serif italic with a heavy sans read as designed, not generated: in the caption track's STYLE, `::cue { font: 800 64px Inter }` and `::cue(.s) { font: italic 400 72px 'Playfair Display', serif }`, and wrap the one word to set apart in `<c.s>word</c.s>`. One serif word per line, the word that carries it. Behind the head, as above.

## Before and after

Open or close on the raw take beside the result: the raw clip with `filter: grayscale(1) contrast(1.1)` and a small "BEFORE" label, cut to the graded stack with an "AFTER" label (a plain text clip, the project's font, a pill). Two to three seconds of "before" is enough.

## Rhythm

- One depth trick per sentence, on the word that carries it (the transcript gives the times). Six tricks in fifteen seconds read as noise.
- Things arrive on a word and leave on the next cut. Spirals turn slowly (0.1-0.2 turns/s); pops settle in 0.6 s.
- Light: what sits behind the person takes the room's light (`--deep` darker, the grade over it); what is in front may glow.
- Last: `qc` on the export, watching the cut-out's edge on a fast move.
