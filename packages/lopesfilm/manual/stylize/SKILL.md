---
name: stylize
description: Drawn and stylized looks - footage made to look like anime or a cartoon (cel shading, ink lines), a pencil sketch, a comic book; paper collage animation (cut-out photos with sticker or torn edges, stop-motion, a sketch turned into a collage); anime speed lines, impact frames and sound words; animation on twos. Read it when the person asks for an anime, cartoon, drawn, sketch, comic, manga, collage, cut-out, vintage paper or hand-made look, or for anime effects on a video.
category: motion
---

# Stylize: anime, drawing, comics

Two ways, often together: **turn the footage** into a drawn look (a new clip made once with ffmpeg), and **draw over it** (pages of lines, words and frames).

## Turning the footage

Make a styled copy of the shot under `assets/video/` (`<name>-anime.mp4` and so on) and use it in place of the original: the shot only, trimmed first, never the whole recording. Try the filter on two or three stills first (`ffmpeg -ss <t> -i <clip> -frames:v 1 ...` with the same filter), look at them, then encode once (`-c:v libx264 -crf 18 -preset veryfast -c:a copy`).

- **Anime / cel**: flat colour areas and ink lines.
  `-filter_complex "[0:v]split[c][l];[c]bilateral=sigmaS=10:sigmaR=0.1,bilateral=sigmaS=10:sigmaR=0.1,eq=saturation=1.45:contrast=1.1,lutrgb=r='floor(val/40)*40+20':g='floor(val/40)*40+20':b='floor(val/40)*40+20'[p];[l]format=gray,gblur=sigma=1,edgedetect=low=0.08:high=0.2,negate,format=rgb24[e];[p][e]blend=all_mode=multiply,format=yuv420p"`
- **Comic book**: fewer, louder colours and thick lines. As anime with `/64)*64+32`, `saturation=1.7:contrast=1.3` and `erosion` after `negate` on the lines.
- **Pencil sketch**: `-vf "format=gray,gblur=sigma=0.8,edgedetect=low=0.04:high=0.12,negate,eq=gamma=1.2,noise=alls=12:allf=t,format=yuv420p"`
- Too many lines on skin or a busy wall: raise `low`/`high`. Lines missing: lower them, or `gblur` less.
- **On twos**: drawn animation holds each drawing two frames. `fps=12` before the filter (`-r 24` out) makes footage feel drawn; good with the anime look, wrong for talking.
- Better than filters, when the person has one: a video-to-anime model or service through `lopesfilm get` (media skill). Say what it costs before using it.

## Drawing over it

`speed-lines.html` (this skill's folder), a transparent page:

- `data-mode="focus"`: radial lines rushing to a point (a charge, a reveal), on the face or the object.
- `data-mode="impact"`: one ink flash frame then the lines, with a sound word (`data-text="DON!"`), on the hit. Put a 2-4 frame white flash and a 105% scale jump on the footage at the same moment.
- `data-mode="flow"`: horizontal streaks for running or a whip pan.
Lines re-draw on twos (12 per second); keep it.

Anime rhythm: a held pose, then the hit; a freeze frame with the sound word; a slow beat before the big move. Comic: panels are clips side by side with a white gutter and a black border (`border: 6px solid #000`), each a different shot or moment, with speech text in a rounded white box.

## Paper collage

A scene of cut-out pictures on paper, moving like stop-motion: vintage photos with a white sticker edge, torn photos and newspaper, birds and clouds drifting, a ship rocking, a moon. From a sketch, a storyboard or a line: each thing drawn or named becomes a cut-out.

1. The pictures: the person's, `get image-search` (old photos, engravings, public-domain archives), or `get image` ("vintage photograph of …, isolated"). Take the background out of every object (`lopesfilm get cutout`); rectangle photos and newspapers keep theirs and get a torn edge.
2. `collage.html` (this skill's folder) to `scenes/collage-01.html`; write one `<img class="cut">` per cut-out, far first, each with where it sits, when it arrives, from where, its depth and sway (the page's first comment says each). `data-paper="none"` lays it over footage.
3. Rhythm: one or two cut-outs arrive on each beat of the voice, never all at once; the scene holds on twos. Newsprint, halftone and serif headlines (a page of `design`) suit it; colours stay warm and faded.
4. Before/after: the sketch it came from as the "before" (`depth` skill, before and after).

Drawing a scene from nothing (a cartoon, a little story) is the craft skill's drawn graphics, or the `animate` skill in Discover.
