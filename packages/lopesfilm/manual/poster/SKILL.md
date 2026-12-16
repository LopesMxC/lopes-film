---
name: poster
description: Poster reels - a voice-over or a script turned into a run of editorial posters, one per line - photos in black and white, one accent colour (a red circle, a bar), huge type cut by the frame, the subject cut out in front of the word, small editorial text, swipes and masks on the beat. Read it when the person asks for a poster reel, posters, an editorial, Swiss or magazine look, "type that lands on every beat", or motion posters from a voice-over.
category: motion
---

# Poster reel

One line of the voice-over, one poster. The reel is the posters cut together on the words: the picture changes when the line changes, and each poster builds itself on its line (the photo, then the accent, then the subject, then the word).

## Making it

1. **Words first.** The voice-over's transcript (media skill) with word times. Cut it into lines of 2 to 6 words; each line is a poster. Pick, per line, **one word** to set huge (the noun or the verb that carries it) and keep the rest as the kicker.
2. **A picture per line.** A photo that says the line (the person's own, `get image-search`, or `get image`). For the subject in front of the word, take its background out (`lopesfilm get cutout --src <photo>`) and use the PNG as `data-subject`.
3. **A page per poster.** Copy `poster.html` (this skill's folder) to `scenes/poster-01.html`, `-02`… and set its `<body>`: `data-layout`, `data-image`, `data-subject`, `data-word`, `data-kicker`, `data-index`, `data-note`. Each says what it does in the page's first comment.
4. **Cut them on the words.** Each poster clip starts on its line's first word, end to end on one track, the voice-over under them. 1.5 to 3 s each. Set `data-in` if the poster should wait for a later word.
5. **Captions**: none, or only the kicker: the poster is the caption.

## Rules of the look

- **Two colours and grey**: paper (#ece9e3) or black, ink, and one accent (rose-red #d62839 by default; the brand's if there is a kit). Photos in black and white (`--grey: 1`).
- **Vary the layout every poster** and never three of the same in a row: `circle` (the accent circle behind the subject), `crop` (the word bigger than the frame, the subject over it), `dark` (black, the word low in white, an accent bar), `frame` (the photo in a window, the word under it).
- **The word is huge**: it fills the width or spills past it. One word, never a sentence. Lower case for calm lines, capitals for loud ones.
- **Small text is small and serif**: an index (01, 02…), a note (the brand, a date), the kicker. They make it read as printed, not as a slide.
- **Motion is clean**: things slide or are revealed by a mask, out-expo easing, no bounce except the circle's. Nothing moves after it lands, until the cut.
- **Between posters**: a hard cut on the word, or a swipe (the next poster sliding in over the last, `translate` in the clip's `animation`), one kind for the whole reel.
- Sound: a soft whoosh or paper slide on each swipe (`freesound`), the music low under the voice.

Check: `lopesfilm look` at the middle of each poster: the word readable on a phone, the subject's edge clean against the word.
