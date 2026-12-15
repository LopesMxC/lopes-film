---
name: brand-kit
description: A client's or a brand's kit (colours, fonts, logo, tone, caption style) kept once and used in every film for them. Read it when the person names a client or brand for a film, says "use the kit of …", gives brand colours, fonts or a logo to keep, or asks to save a brand.
category: customize
---

# Brand kits

Each brand the person makes films for has a folder of its own: `~/.lopesfilm/brands/<brand>/` (`<brand>` in lowercase with dashes: `bitten`, `favel`). `lopesfilm brands` is not a command: list the folder to see which kits exist.

```
~/.lopesfilm/brands/<brand>/
  BRAND.md          what the brand is and how its films look (below)
  logo.svg          the logo (or logo.png, transparent); logo-light.svg for dark backgrounds when there is one
  fonts/            the brand's own font files, when they are not Google Fonts
  refs/             pictures or short clips of films the brand liked
```

`BRAND.md`, short and concrete:

```
# <Brand name>
Colours: primary #E0384E, secondary #121315, text #EFEDE9, accent use: one word per caption
Fonts: titles "Inter Tight" 800, text "Inter" 500 (Google Fonts) | fonts/Brand-Bold.otf
Captions: 2–3 words, white with a #E0384E highlight on the key word, bottom third, no box
Tone: direct, Brazilian Portuguese, no slang in titles
Logo: top right, 6% of the width, from 0 s; end card with logo and @handle for 2 s
Avoid: gradients, emoji, stock-looking footage
```

## Using a kit

- The person names a brand: read its `BRAND.md` whole before you make a title, a caption style, a card or a colour choice, and keep to it. Copy the logo and fonts the film uses into the project (`assets/brand/`), never point at the kit folder from film.html.
- A name with no kit: ask once for its colours, fonts and logo, or offer to take them from a link or a picture the person gives (read the picture's colours, name the font if you can tell it). Then write the kit and say where it is.
- Something the person changes in a film for a brand ("the yellow is wrong", "bigger captions for them"): change the kit too, so the next film has it, and say so in one line.
- No brand named: use no kit; do not pick one.
