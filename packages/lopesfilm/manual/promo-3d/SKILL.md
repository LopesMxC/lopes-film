---
name: promo-3d
description: 3D motion promos and kinetic type in 3D - a camera flying through extruded 3D words, a 3D phone showing the app or the profile, a glowing logo badge, neon glow, depth of field and motion blur, bars and giant outlined words, a logo reveal; cut to the music or the voice. Read it when the person asks for a 3D video, a 3D promo or ad, 3D text, kinetic typography in 3D, a phone mockup in 3D, an app or brand promo, a lyric video in 3D, or "motion with many elements".
category: motion
---

# Promo 3D

A run of short 3D shots (1 to 3 s each) cut on the beat or the words: a phone turning with the product on its screen, the camera diving into it, the logo as a lit tile, the key words of the voice in 3D type the camera flies through, a last shot of the logo glowing on black. Every shot is one copy of `scene-3d.html` (this skill's folder): objects in a 3D world and a camera on keyframes. Its first comment documents every setting.

## Building a shot

1. Copy `scene-3d.html` to `scenes/3d-01.html`, `-02`… and replace what is inside `#world` with the shot's objects:
   - `<div class="w">word</div>`: extruded 3D type (`data-color`, `data-glow` for neon, `data-size`, `data-depth`).
   - `<div class="phone" data-screen="../assets/…">`: a phone with a picture or a video on its screen (a screenshot of the profile, the app, a reel).
   - `<div class="badge">`: a lit rounded tile with a logo PNG (`data-img`) or two letters.
   Place each with `data-pos` / `data-rot`, bring it in with `data-at` + `data-from` (depth, pop, none), keep it turning with `data-spin`.
2. The camera on `<body>`: `data-cam` keyframes `{t, pos, rot, focus}`. The move makes the shot: a slow push (pos z 1500 → 900), an orbit (x and rot y together), a dive into the phone's screen (end with pos almost on it, focus on it), a whip past a word (a fast move: the smear blurs it).
3. The ground: `data-bg` two colours for a lit centre (`#0a3cff #000814` electric blue, `#1a0205 #000` red dark), `data-backtext` giant outlined words far behind, `data-bars` bars in front (a cell, a cage, "trapped").
4. One clip per shot on a track, end to end; cuts on the beats (the music's beats from the media skill) or on the words of the voice. A white flash of 2 frames or a fast camera move between shots, one kind for the whole film.

## Look

- Black or one deep colour per shot, light coming from the objects (glow on the words that matter, the badge lit from inside).
- Depth: always something near and something far; focus on the hero (`focus` = its distance from the camera), the rest soft (`data-dof` 1 to 1.5).
- Words: one to three per shot, the voice's key words, 2 colours at most (yellow and blue, white and red). Lyrics: each line its own shot.
- Phones and logos are the person's: their screenshots, their logo. Never another brand's.
- Sound: whooshes on camera moves, a hit on each word (`freesound`), the music driving the cuts.

Check: `lopesfilm look` one frame in the middle of each shot (the hero sharp, readable on a phone) and one in a camera move (the smear not hiding a word that must be read).
