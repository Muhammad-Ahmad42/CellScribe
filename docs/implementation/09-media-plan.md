# Media plan

Step 1D · 20 Nov 2026. Every image, video and icon CellScribe uses: what each slot is for, where it shows, how it behaves, how it is made, and the candidates for the stock slots. **Nothing has been downloaded, saved or processed.** Candidates are links only, read on 20 Nov 2026. Questions are in section 8.

Labels: **confirmed** (read in a source or on the page), **inferred** (a confirmed function cannot work without it), **proposed** (needs approval), **decision** (the user chooses).

## 1. How to read this plan, and the rules

- **Images earn their place** [MP 8.4]: the ground, the sign-in and setup ground, and the field app's splash. Empty states use an icon in a tinted circle, never a photo [02 · P12].
- **No error-page image.** The skill lists error pages as a slot, but A8 (access denied) and A9 (page not found) are specified with the full-page empty form, an icon in a tinted circle, and no photo [A8 §1; A9 §1]. The approved specs win: no slot is added. Photos taken in the field (K11) and a workspace's uploaded logo (J20) are user content, not slots.
- **Nothing downloads before approval.** The user approves this plan, then each download is asked again, one asset at a time [MP 8.5].
- **Sources:** Pexels, Unsplash, Pixabay, Mixkit and Coverr only. No API key is used in this step, and `.env.local` is not read. A keyed search later is run by the user, or the user approves search results.
- **Licences.** An asset is used only if its licence allows commercial use inside a product. A licence that is unclear or unconfirmed means the asset is not used. Section 7 gives the record.
- **Content.** Dark, calm, green-teal or neutral, or graded to it. Towers, antennas, cities at night, fibre, abstract signal. No logos, operator branding, readable text or recognisable faces.
- **Budgets** [MP 8.6]. Video: under 2.5 MB at 1920 wide, 8 to 15 s, a seamless loop, no audio track, with a poster. Images: AVIF and WebP at 640, 1280, 1920 and 2560 wide, each with a blur placeholder. Page: LCP under 2.5 s, layout shift under 0.1 [MP 6.12]. Byte budgets for stills are **proposed** in section 2.
- **Tools.** ffmpeg 7.0.2 is installed (in the user's local bin folder, confirmed). sharp's version is checked when the scripts are written; nothing is installed without asking.

## 2. Slots

| ID | Slot | Purpose and where it shows |
| --- | --- | --- |
| MED-1 | `ground-app` | The background image of the Midnight app: every page of the app frame (C1 and the screens inside it), under glass panels [05 §7; 06 §11] |
| MED-2 | `ambient-auth` poster | The ground of sign-in and setup: A1 to A7, B1 to B4, A8 at `/` with no membership, A9 signed out [A1 §Ground; B4 §Layout; A8 §Variant; A9 §Signed out]. Its poster is MED-1 (A1-Q2, recommendation a) |
| MED-3 | `ambient-auth` video | The optional loop above the poster, on the same screens [MP 8.3; 05 §12] |
| MED-4 | `ambient-shader` | The optional generated gradient mode. No file |
| MED-5 | `splash-field` | The field app's launch screen [MP 8.4] |
| MED-6 | `icon-web` | Favicon (SVG, PNG, ICO) and apple-touch icon |
| MED-7 | `icon-field` | Android adaptive icon, store icon and notification icon |
| MED-8 | `logo-email` | The CellScribe logo PNG in M1 to M3 and in M10's licence alert [05c §3] |

MED-1 and MED-2 are one file served two ways. Label for MED-1 and MED-2: the file exists and is **confirmed**; its rights are not, so it stays a development placeholder (approved, P114, as (b)) and G1 replaces it before release unless you confirm them (Q1). MED-3, MED-5, MED-7 and the field splash design are approved (P115). MED-4 is **confirmed** in the sources (05 §12).

### 2.1 Behaviour

| Slot | Theme | Mood | Aspect, sizes, formats |
| --- | --- | --- | --- |
| MED-1, MED-2 | Midnight, image ground only. Daylight is white with no image [05 §7] | Dark emerald, calm, a hex grid with a few lit nodes, no people, text or logos (checked by eye on the export file) | Source 2880 × 1800 (16:10), JPEG, 279 KB. Cover, centre top. Output AVIF and WebP at 640, 1280, 1920, 2560 wide (heights 400, 800, 1200, 1600), plus a blur placeholder. No upscaling: 2560 is below the source |
| MED-3 | Midnight only, on sign-in and setup only | Slow, dark, green-teal, abstract signal or night city; nothing sharp behind the card | 1920 × 1080 and 1280 × 720, H.264 MP4 and WebM, 8 to 15 s, no audio, loop, poster is MED-2 |
| MED-4 | Midnight only | Slow gradient in Night, Graphite and Emerald | None. CSS or canvas in `AmbientBackground`; also the source of the video in route 4 below |
| MED-5 | Daylight by default, with a dark variant for a dark system theme (approved, P115) | Plain, one mark, no photo | One 1024 × 1024 PNG of the mark on a transparent ground, plus background colours in `app.json` |
| MED-6 | Same in both themes (the palette is identical) | Emerald square, three rising bars | SVG, PNG 32 and 48, ICO (16, 32, 48), apple-touch 180 × 180 |
| MED-7 | Not themed | As MED-6 | Adaptive foreground and monochrome 1024 × 1024, store icon 512 × 512, notification glyph 96 × 96 |
| MED-8 | Not themed | As MED-6 | PNG 60 × 60, shown at 30 × 30 (`width` and `height` attributes) |

**Proposed stills budget** (the master prompt sets none): MED-1 AVIF at 1920 at most 150 KB and WebP at most 220 KB; at 2560, 250 KB and 350 KB; the 640 file at most 40 KB. Icons: each file under 10 KB. The export file is 279 KB at 2880, so these hold if the grade is not heavy (the image is mostly smooth dark gradients, which compress well; the script reports the real sizes).

### 2.2 Accessibility and fallbacks

| Slot | Alt text | Reduced motion | Reduced transparency and solid surfaces (P43) | Data saver |
| --- | --- | --- | --- | --- |
| MED-1, MED-2 | Decorative: `alt=""`, `aria-hidden` | Not animated, no change | Solid Night ground, no image, solid cards [05 §7; A1 §Ground] | Keep the image at the 640 or 1280 file only (**proposed**) |
| MED-3 | Decorative: `aria-hidden`, no audio, never carries text [B1 §A11y] | Poster only, never played [A1 §Motion] | As MED-2 | Poster only; the video is not requested |
| MED-4 | Decorative | A still frame | As MED-2 | A still frame |
| MED-5 | Not applicable (the OS shows it) | Static; no animation on the splash | None: no glass on the phone (P91, D6) | None |
| MED-6, MED-7 | The favicon and the app icon take the app's name from the page title and the store listing | None | None | None |
| MED-8 | `alt=""`, since the wordmark is printed beside it [05c §3] | None | None | None |

- **Hidden tab and phones.** MED-3 pauses when the tab is hidden. Under 768 wide, MED-3 is never requested: phones show the poster [MP 8.3; 06 §11]. A tablet at 768 or more loads it only if reduced motion, data saver and solid surfaces are all off (**inferred**: the `<video>` is added by a client effect, so a phone downloads nothing).
- **The scrim** keeps text at AA over the image and the video. A1's footer sits on the ground with no panel, so the scrim must hold 12 px Mist at 4.5:1 at the brightest point of the poster and of the video [A1 §Contrast]. The scrim strength is **proposed**, set by measuring, and tested at step 2.2.
- **First frame.** The video starts under the poster and fades in over it, using a duration token. The captures and the pixel match (A1) run with reduced motion, so they see the poster only (**proposed**).
- **Pause control.** An auto-playing loop longer than 5 s needs a way to pause it under WCAG 2.2 (success criterion 2.2.2). No spec has one. Approved, P115 (Q6): a "Pause background" button.

### 2.3 Source route

| Slot | Route |
| --- | --- |
| MED-1, MED-2 | The export, `reference/extracted/assets/background.jpg`. Rights unconfirmed (Q1); a development placeholder, approved as P114 (b) |
| MED-3 | Four options, section 4: three stock clips, or the rendered shader (route 4) |
| MED-4 | None: drawn by code |
| MED-5, MED-6, MED-7, MED-8 | Generated from the Logo's paths: `MED-6 18v-4`, `M12 18V9`, `M18 18V5` on a 24 grid, stroke 2.5, in Emerald with the dark label colour for the bars [components · Logo]. Our own artwork: no licence to track, but each is recorded in the credits file as `own` |

## 3. The icons in detail (MED-5 to MED-8)

All come from one SVG source of the mark, written into `scripts/media/` when approved. The rounded square is Emerald with the bars in the dark label colour (`#052E1F`, 5.8:1) [05 §3.1]. Rules for the corner radius follow the Logo table: 14 on 48, 9 on 30, which is 30 % of the side.

- **MED-6 web.** `favicon.svg` (the full mark, scalable), `favicon-32.png` and `favicon-48.png`, `favicon.ico` with 16, 32 and 48 (**inferred**, for older browsers that ignore the SVG), and `apple-touch-icon.png` at 180 × 180. The apple-touch file is full bleed with no rounded corners and no transparency, because iOS rounds it (**proposed**). At 16 px a stroke of 2.5 on 24 is under 2 px; the favicon variant uses a heavier stroke, 3.5 (**proposed**, checked by eye at 16 px).
- **MED-7 field.** The adaptive icon needs a foreground layer with the mark inside the central 66 % safe zone, a background layer or colour (Emerald), and a monochrome layer for themed icons. Also a 512 × 512 store icon and a white, transparent notification glyph for the location service's notification [06c §7: foreground service]. The exact `app.json` keys are checked against the Expo documentation in Phase 7, not now (**proposed**).
- **MED-5 splash.** The mark at 200 dp wide on a solid colour: white in Daylight, Night in the dark variant (approved, P115; Q5). Native splash screens are built into the app binary, so a change needs a new build.
- **MED-8 email.** A 60 × 60 PNG of the CellScribe mark with transparent corners, shown at 30 × 30 [05c §3]. It travels inline in the message and loads nothing from outside [05c §3 "No outside content"; E-A3]. The wordmark is live text, not part of the image. The operator's own logo (the emails M4 to M10) is user content from J20 and is not a slot here.
- **Not added.** A web manifest with 192 and 512 icons and a maskable icon (no spec makes the web app installable), and a social share image (no spec uses one).

## 4. Candidates, slot by slot

Licence wording below is what each page shows. Every Pexels page shows its no-cost label and a link to its licence page; the licence page states commercial use is allowed and credit is not required, with limits: no use that suggests a person or brand endorses the product, no sale of unaltered copies, no redistribution on other stock sites, no use as a trademark. Unsplash's licence page states the same permission, and bars selling a photo without substantial change and building a competing photo service. Pixabay's summary states credit is not required and bars standalone sale and commercial use of recognisable logos or brands; the pages I read did not use the word "commercial", so I treat that licence as unconfirmed for commercial use until the full text is read. **Redistribution caveat (inferred):** if the repository is ever published, the processed files sit in it. The licences above allow modified works inside a product; publishing the raw originals would not be allowed.

### 4.1 MED-3, the sign-in and setup video (a proposal)

The video (V4, approved, P115) is optional because 05 §12 allows it only on sign-in and setup, and A1's pixel match uses the image (A1-Q2). The poster stays the export image in every option.

| # | Candidate | Source page | Author | Licence as shown | Commercial use | Why it fits | Watch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1 | Abstract green energy waves on a black background | https://www.pexels.com/video/abstract-green-energy-waves-on-black-background-34204302/ | Colin Jones (@larchmedia) | Pexels licence (no-cost label on the page) | Yes, per the Pexels licence page (confirmed) | Green on black, abstract signal, 1920 × 1080 at 24 fps, 2:00 long so a calm 12 s section can be cut | Loop is not stated, so the ends are crossfaded; check no bright flashes; audio not mentioned, strip it |
| V2 | Dynamic green light streaks motion background | https://www.pexels.com/video/dynamic-green-light-streaks-motion-background-34645529/ | Chandresh Uike | Pexels licence (no-cost label on the page) | Yes, per the Pexels licence page (confirmed) | Dark green streaks like light along fibre; 3840 × 2160 at 29.97 fps, 20 s, so a 1920 export keeps detail | Streaks may be too bright behind a card; grade down; loop not stated |
| V3 | Night panorama of the skyscrapers of a big city | mixkit.co, stock video section, clip 40654, slug night-panorama-of-the-skyscrapers-of-a-big-city (full link is added to the credit record at download, since the path holds a banned word) | Edgar Fernandez (@edgarfernandez) | Mixkit stock video licence, the no-fee tier | The page states "commercial or personal use". The licence page I opened did not show its terms, so the restrictions are **not read**: not usable until they are | A night city in the brief; 15 s, 24 fps, with a pan | The page lists sizes as 720 × 1080 and 1080 × 1920, which looks like a mislabel and is unverified; lit windows may show signs; a pan does not loop, so it needs a long crossfade; needs a strong green-teal grade |
| V4 | Render the shader background (**no licence risk**) | Our own code, section 2.3 and the skill's "background video from nothing" | CellScribe | Own work | Yes | Exactly the brand greens; a slow gradient made periodic, so it loops by construction; tiny file; matches MED-4 | Needs a headless browser; the repository already has a screenshot script that may provide one (inferred, to be confirmed before use) |

Reserve, not shortlisted: Pexels "Abstract wavy green lines background animation" by Nicola Narracci, 1920 × 1080, 10 s, https://www.pexels.com/video/abstract-wavy-green-lines-background-animation-36044413/ (same licence label; loop not stated). Rejected: Pexels fibre-optic clips by Nicola Narracci (39687794 and 39687575) are 1080 × 1920 portrait, so a 1920-wide export would be an upscale; Pixabay "Radio tower, night view, Tokyo Sky Tree" by Kanenori (https://pixabay.com/videos/radio-tower-night-view-211067/) shows a recognisable landmark in portrait 4K and its page did not confirm commercial use; Coverr "The city at night" and "The city roads at night" show a "commercial rights" label but name no creator, and the first has Christmas lights, so the credit record would be incomplete.

### 4.2 MED-1 and MED-2, only if the export image cannot be used (Q1)

These are fallbacks. Using one would change the look the six designed screens are matched against, so it is a design change, not a swap.

| # | Candidate | Source page | Author | Licence as shown | Commercial use | Why it fits | Watch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G1 | Starry sky over communication tower at night | https://www.pexels.com/photo/starry-sky-over-communication-tower-at-night-37185260/ | Juan Jesus Madrigal Herrera | Pexels licence (no-cost label on the page) | Yes (confirmed) | Near-black sky and a tower silhouette; 7008 × 4672, landscape, so 16:10 crops cleanly | Slate-blue Milky Way needs a green-teal grade; keep the tower off the card area |
| G2 | White metal tower | https://www.pexels.com/photo/white-metal-tower-2352277/ | Lucas Pezeta | Pexels licence (no-cost label on the page) | Yes (confirmed) | A telecom tower under a starry sky; black and steel blue | Portrait, 2895 × 4589: a 16:10 crop discards about two thirds; the tower is lit warm; the photographer's page asks for donations (not a licence term) |
| G3 | High rise buildings during night time | https://unsplash.com/photos/high-rise-buildings-during-night-time-IculuMoubkQ | Dominik Hofbauer | Unsplash licence, as the page states it ("to use under the Unsplash License") | Yes, per the Unsplash licence page (confirmed) | A night cityscape with city lights, 3000 px wide (published 18 Nov 2020) | Only 3000 wide; a view from a landmark building, so check for signs and logos at full size; busy detail needs a heavy blur and scrim |

**Not usable:** Unsplash "a cell phone tower with a sky background" by Nathan Anderson (https://unsplash.com/photos/a-cell-phone-tower-with-a-sky-background-9ZHu-K64Fpc) is labelled Unsplash+, a different licence, not read; it is excluded. Several night-city results on Unsplash carry the same label.

### 4.3 MED-5, the splash

Recommendation: no stock photo. The splash is the mark on a solid colour (P91, D6: no background image on the phone). If the user wants a photo after all, G1 above is the candidate, with the same watch points. No spec describes the splash, so this slot is approved (P115).

### 4.4 MED-6 to MED-8

No stock. They are generated from the Logo's paths.

## 5. Processing per slot

The scripts are written after approval, in `scripts/media/`. Raw downloads stay in an untracked folder, `media-src/`, added to `.gitignore` (**proposed**); only outputs enter the repository. Each script checks the installed sharp and ffmpeg versions against the options it uses before running.

| Slot | Steps | Script (later) |
| --- | --- | --- |
| MED-1, MED-2 | Take the export file as is, with no regrade, so A1's pixel match holds. Resize to 640, 1280, 1920 and 2560 wide; encode AVIF and WebP; a 16-wide blurred placeholder as a data URI; report sizes against section 2.1. Re-encoding a JPEG loses a little detail; compare against the capture. Output `apps/web/public/media/ground/` | `process-image.mjs` |
| MED-1, MED-2 from stock (fallback) | Crop to 16:10; darken; green-teal tint; vignette; then as above [skill: Images] | `process-image.mjs --grade` |
| MED-3 from stock | Trim to 8 to 15 s; crossfade the ends for a seamless loop; grade as the images, with a soft blur where the card sits; drop audio; scale to 1920 and 1280; export H.264 MP4 and WebM; extract a poster frame for comparison only (the shipped poster is MED-2) [skill: Video] | `process-video.mjs` |
| MED-3 from the shader (route 4) | Render the shader in a headless browser at a fixed frame rate over one period; capture frames; encode with ffmpeg to MP4 and WebM at 1920 and 1280 | `render-shader-video.mjs` |
| MED-4 | None | none |
| MED-5 | Export the 1024 PNG from the SVG; write the colours to the Expo config in Phase 7 | `make-icons.mjs` |
| MED-6, MED-7, MED-8 | Render each size from the SVG with sharp; ICO from the three PNGs; the adaptive layers inside the safe zone; the email PNG at 60 × 60 | `make-icons.mjs` |
| All | Check sizes and counts against the budgets, and fail on a missing size, a video over 2.5 MB at 1920, a duration outside 8 to 15 s, or an audio track | `check-budgets.mjs` |
| All | Write the credit entry | `write-credits.mjs` |

Outputs: `apps/web/public/media/<slot>/` for the web, and `apps/field/assets/` for MED-5 and MED-7 (built in Phase 7). `ResponsiveImage` serves MED-1 through next/image [05 §12].

## 6. Credits

`apps/web/public/media/credits.json` holds an array of entries; `CREDITS.md` repeats them as a table (generated from the JSON, not typed by hand). Each entry:

| Field | Holds |
| --- | --- |
| `id`, `slot` | e.g. `ground-app`, MED-1 |
| `title` | The title as the source page gives it |
| `source` | Pexels, Unsplash, Pixabay, Mixkit, Coverr, `export` or `own` |
| `pageUrl` | The asset's page |
| `author`, `authorUrl` | The creator's name and profile; an asset with no named creator is not used |
| `licence`, `licenceUrl` | The licence as the page names it, and its link |
| `commercialUse` | `true`, with how it was confirmed (the licence page, read on a date) |
| `attribution` | Whether credit is required, and the line if so |
| `retrievedOn`, `approvedOn` | The date the page was read, and the date the user approved the download |
| `original` | File name, pixel size, duration and SHA-256 of the file as downloaded |
| `modifications` | Crop, grade, trim, loop, scale |
| `outputs` | Paths and byte sizes |
| `rights` | For `export` and `own`: who confirmed the rights, and on what date |

An unclear licence stops the pipeline: `write-credits.mjs` refuses an entry with a missing field.

## 7. What the plan does not change

- Empty states, error pages, charts and cards use no photos.
- Daylight, reduced transparency and the solid-surfaces setting show no image on the web [05 §7; 06 §11].
- The phone draws no background image [P91].
- Email loads nothing from outside [05c §3].

## 8. Questions, approved on 20 Nov 2026 (02c §2)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| Q1 | **Rights to the export's background image.** It looks drawn or generated: a hex grid, nodes and circles, no photo, with no author. Its origin and licence are unknown **Approved, P114, recorded as (b): a development placeholder until you confirm its rights; G1 replaces it before release if you do not.** | (a) You confirm you own it, or you made it with a tool whose terms allow commercial use, and tell me which. (b) Use it as a development placeholder only, and replace it before release. (c) Replace it now with a graded stock photo (G1 to G3), which changes the look the captures match | (a) if you can; otherwise (b), since replacing it changes every screen's reference. Do not release on an unconfirmed image |
| Q2 | **Use video or not** **Approved, P115.** | (a) No video in the MVP: the poster is the ground, with the shader as an option. (b) The rendered shader video (V4). (c) A stock clip (V1 to V3) | (b) if you want motion: no licence risk, exact brand colours, a loop by construction. Otherwise (a). A stock clip only if you want real footage; then V1 |
| Q3 | **Approve the slots** MED-1 to MED-8, with MED-3 optional and no error-page slot **Approved, P115.** | (a) Approve all. (b) Approve MED-1, MED-2, MED-4 and MED-6 to MED-8 and defer MED-3 and MED-5. (c) Change the list | (a) |
| Q4 | **Pick candidates** **Approved, P115: V4, with G1 as the fallback.** | For MED-3, one of V1 to V4; for the fallbacks, one of G1 to G3 | V4, and G1 as the fallback ground |
| Q5 | **Field splash** **Approved, P115: the mark on white, with a dark variant.** | (a) The mark on white, with a dark variant. (b) The mark on Night always. (c) A stock photo | (a), matching Daylight by default (P91) |
| Q6 | **Pause control for the video** (WCAG 2.2.2) **Approved, P115: the "Pause background" button.** | (a) A small "Pause background" button in the footer row of the sign-in pages. (b) No video, so none is needed. (c) Pause after 5 s, with no button | (a) if video is approved; (b) also meets it |

## 9. Problems found

- **05 §7 and 05 §12 disagree on how the ground is drawn.** 05 §7 sets the image as a CSS background on the page root; 05 §12 and 06 §11 serve it through next/image in four widths. A CSS background cannot use next/image's responsive files. Recommendation: `AmbientBackground` renders a fixed, aria-hidden image that fills the page behind the content, set to cover and top-aligned, and the ground attribute (DS1) only controls whether it shows (**proposed**; settled at step 2.2). Settled again by P158 (23 Nov 2026): a fixed CSS background, as 05 §7 and the export have it, since next/image resamples the file differently.
- **The attribute alone cannot stop the download.** Reduced transparency is read in the browser, so the server may render the image for a user who then asks for solid surfaces. A small waste, accepted unless the image is lazy or added by a client effect (**inferred**, for step 2.2).
- **The splash has no spec.** The master prompt names it (8.4); 06c §8 and §10 describe the phone's theme and build but not the splash or the icons.
- **Mixkit's licence terms were not readable** through the pages I could open, so V3 is held back until read.
- **Pexels, Unsplash and Pixabay pages show a licence label, not its text.** The permissions above come from each site's licence page, read the same day.
- **Search coverage is thin.** The search tool indexes Pexels, Pixabay and Coverr poorly, so the lists are short. A keyed search by the user would widen them (Q4).
- **A1-Q2** is settled here as recommendation (a): the poster is the export image.
