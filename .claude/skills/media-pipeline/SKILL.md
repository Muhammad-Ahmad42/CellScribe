---
name: media-pipeline
description: Sourcing, licences, image and video processing, budgets and credits for CellScribe media. Use when shortlisting candidates for a media slot, recording a licence, or processing an approved image or video.
---

# Media pipeline

Images and video must earn their place: sign-in and setup visuals, the background ground, error pages (not found, access denied) and the field app splash screen. Empty states use an icon, not a photo.

## Order of work

1. **Media plan first** (`docs/implementation/09-media-plan.md`): every slot with its purpose, mood words, size and format, and three candidates with links.
2. **Approval.** Download nothing before the user approves the plan, and ask again before each download.
3. **Licence record**, then processing, then the budget check.

## Sources and licences

- Sources: Pexels, Unsplash, Pixabay, Mixkit and Coverr. Their APIs need keys in `.env.local` (`PEXELS_API_KEY`, `UNSPLASH_ACCESS_KEY`, `PIXABAY_API_KEY`). Claude never reads that file; ask the user to run a keyed search, or work from search results the user approves.
- Check that each asset's licence allows commercial use inside a product. If it is unclear, do not use the asset.
- Record the source page, the author, the licence and the date in `apps/web/public/media/credits.json` and in `CREDITS.md`.

## Content rules

Dark, calm, green-teal or neutral tones, or graded to them. Cell towers, antennas, cityscapes at night, fibre, abstract signal textures. No logos or operator branding, no readable text, no recognisable faces.

## Processing

Scripts live in `scripts/media/` (Node with sharp, plus ffmpeg). Check that ffmpeg is installed and ask before installing anything. Confirm the options against the installed sharp and ffmpeg versions before writing a script.

**Images**

1. Crop to the slot's aspect ratio.
2. Grade toward the palette: darken, add a green-teal tint, add a vignette.
3. Export AVIF, WebP and JPEG at 640, 1280, 1920 and 2560 wide.
4. Generate a blur placeholder.
5. Serve through next/image.

**Video**

1. Trim to 8 to 15 seconds.
2. Make a seamless loop by crossfading the ends.
3. Grade like the images, and add a soft blur where text sits on top.
4. Scale to 1920 and 1280 wide.
5. Export H.264 MP4 and WebM with no audio track, plus a poster frame.

**A background video from nothing:** render the shader background in a headless browser, capture the frames, and encode them with ffmpeg.

## Budgets

| Asset | Budget |
| --- | --- |
| Video at 1920 wide | under 2.5 MB |
| Video length | 8 to 15 seconds, seamless loop, no audio |
| Images | AVIF and WebP at 640, 1280, 1920, 2560, each with a blur placeholder |
| Page | largest contentful paint under 2.5 s, layout shift under 0.1 |

## What to report

For each asset: the slot, the source page, the author, the licence, the output files with their sizes against the budget, and the credit entry written.
