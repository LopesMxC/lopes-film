---
name: qc
description: Check a film before it is handed over: watch the exported file itself (video-watch), look at its stills and measure its sound, and fix what is wrong before saying it is done. Read it after every export the person will deliver, and when they say an exported video came out different from the timeline.
category: edit
---

# Check the export before handing it over

The timeline is not the deliverable: the exported file is. A caption the editor does not show, a black frame at a cut, a clip that lost its sound, a title off the safe area can all be in the file and not on the timeline. Check the file.

1. **Watch it.** With a Google key connected: `lopesfilm get video-watch --src <the exported file> --question "<what to check>"` (the export's full path when it is in the exports folder; an export written to another folder is copied into the project's `references/` first). Ask for what this film could get wrong, in the person's language, for example: "Liste com horário: legenda repetida ou duas legendas ao mesmo tempo, quadro preto, corte seco no meio de palavra, som sumindo ou estourando, texto cortado na borda, logo ou cor diferente da marca." The answer gives times `[mm:ss]`; go to each one.
2. **Look at it.** `lopesfilm look` the film at the start, at every time the answer named, at each caption change and at the last frame. With no Google key, this and step 3 are the check.
3. **Hear it.** `lopesfilm get sound-review --src <the exported file>` for the sound second by second: a gap, a jump in level or music over speech shows there. Speech should stay steady; the whole film near -14 LUFS for social video.
4. **Compare with the timeline.** Anything in the file and not on the timeline (a caption, an overlay) comes from a setting of the export or of a track that is hidden: find it and turn it off rather than covering it.
5. **Fix, export again, check again** what you fixed. Only then tell the person it is done, with one line on what you checked.

Keep it short: one `video-watch` question that lists everything to check, not one per problem. A film of a few minutes is one call.
