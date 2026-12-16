---
name: cinematic
description: A cinematic look and pace for real footage - wide bars, film grain and vignette, a graded palette (teal and orange, bleach bypass, warm nostalgia, cold thriller), halation, slow push-ins, J and L cuts, title cards. Read it when the person asks for something cinematic, film-like, a trailer feel, a short film, a movie look or "like a film".
category: edit
---

# Cinematic

Cinema is a choice of what not to show, slowly. The look is the last 20%; the pace and the shots are the rest.

## Pace and cuts

- Hold shots longer than social edits: 2-5 s, the longest on the emotional beat. Cut on movement or on a look, not on the word.
- **J and L cuts**: the next shot's sound starts 0.3-1 s before its picture (J), or this shot's sound runs under the next picture (L). Most dialogue cuts in a film are one of these.
- **Push-in**: a slow scale of 100% to 106-110% over the whole shot (`animation` with `scale`, linear), on the line that matters. Never on every shot.
- Silence and room tone are allowed. A breath before the last line.
- Titles: small, wide-spaced caps or a serif, centred, a long fade (0.8-1.2 s) in and out, on black or over a dark part of the picture.

## The look, on top

`film-look.html` (this skill's folder) on the top track for the whole scene: bars at 2.39 (`data-aspect`), grain (`data-grain` .2-.4), vignette, an optional warm light leak. In a vertical film use `data-aspect="0"` (no bars) and keep the grain.

## The colour (with the grading skill)

Correct first (exposure, white balance, skin), then one look for the whole film:

| Look | Recipe on the clips (a CSS `filter`, or a LUT at 50-80%) |
|---|---|
| Teal and orange | shadows to teal, skin to orange: a teal-orange `.cube` LUT the person has (grading skill); without one, `saturate(1.15) contrast(1.1) sepia(.12)` for warm skin, and `film-look.html`'s vignette for the edges |
| Bleach bypass (war, grit) | `saturate(.55) contrast(1.3) brightness(.95)` |
| Warm nostalgia | `sepia(.25) saturate(1.1) contrast(.95) brightness(1.03)`, grain .4 |
| Cold thriller | `hue-rotate(-8deg) saturate(.8) contrast(1.15)` |
| Black and white | `grayscale(1) contrast(1.25)`, grain .45 |

**Halation** (the red glow round bright things on film): a second copy of the clip over itself, `filter: blur(14px) sepia(1) saturate(4) hue-rotate(-25deg) brightness(1.1); mix-blend-mode: screen; opacity: .25`. Only on footage with bright points (lamps, windows, the sun).

Check three stills at different moments with `lopesfilm look` before the export: skin must still look like skin.
