# ADR 0039 · E3's upload shot and the Lottie player

- **Status:** accepted on the user's request of 14 Dec 2026.
- **Scope:** E3's Dropzone (P289, P290) and one new web dependency.

## Decisions

1. **The court** (P290). E3's Dropzone becomes a basketball court in CellScribe's tokens. While files are dragged over it, an arc runs to the hoop. Each file becomes a ball whose place on the arc is the share of its bytes sent, chased by a spring that never passes the real value. Every row state has its own ending: received drops through the net; a duplicate bounces off the rim; a broken upload falls short and waits for Retry; a refused file never flies. The brief is `briefs/e3-upload-shot.md`. The court overrides ADR 0026's calm look for E3's Dropzone only. Rows, O11 and the announcements are unchanged, and the court is hidden from assistive technology.
2. **The upload starts on drop or choose** (P289), in order and with no second click. Files waiting their turn keep "Remove".
3. **lottie-web 5.13.0** (MIT), the current release, checked on 14 Dec 2026 with Context7 and npm. The user's request named Lottie, and the package is permissive (way of working of 10 Dec 2026). Rules for its use:
   - Only the light SVG player `lottie-web/build/player/lottie_light` is used. It holds no expression engine and no `eval`, so the production content security policy is unchanged.
   - It is loaded with a dynamic import on the first success, 72 KB gzipped in its own chunk, so first visits are unaffected (P147, P169).
4. **Our own animation.** `components/media/assets/success-burst.json` is made in house: a ring, a disc, a check that draws itself, and eight sparks, 1.2 s at 60 fps. No outside media is downloaded. Its colours come from tokens through the layers' classes (`cs-ring`, `cs-disc`, `cs-check`, `cs-spark`), so it follows both themes. Under reduced motion it does not play.
