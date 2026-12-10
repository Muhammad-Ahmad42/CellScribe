# KPI-GAN for CellScribe: presentation notes

Written 20 Nov 2026. The deck is `GAN_Project_Presentation.pptx` (10 slides, 16:9) with `GAN_Project_Presentation.pdf` beside it. Speaker notes with the same talking points are inside the .pptx.

## What the deck claims, and on what evidence

CellScribe contains no GAN code, no dataset and no experimental results. The deck therefore presents KPI-GAN as **proposed work**. Claims carry rubber stamps in the pictures:

| Stamp | Meaning | Where |
| --- | --- | --- |
| REPORTED | Stated in the CellScribe source documents, not re-checked: 67 columns, 956 cells, 12,082 cell-days, 2,188 outages (18.1%), PSCell 74.5% → 51.5% → 92.0%, PRB maximum 36.6% | Slides 2 and 9 |
| PROPOSED | Designed in this deck, not built: KPI-GAN architecture, training settings, pass marks | Slides 5, 6, 7 |
| PLANNED · NOT BUILT | CellScribe's specified architecture | Slide 7 |
| ILLUSTRATIVE | Invented to explain the mathematics: the D outputs on the scoreboard | Slide 4 |
| NOT RUN YET | A planned test | Slide 9 |
| DESIGN PROTOTYPE | The clickable design export, not a running app | Slide 8 |

Nothing in the deck is a measured result. There are no loss curves, metric values or generated samples. Verified in the repository on 20 Nov 2026 and said in the notes: 115 screen specs, 46 reference captures, rule checks 30 of 30, hook proofs 52 of 52.

## The story, slide by slide

The deck tells one story with two cartoon characters: G, the Generator (violet, a forger with a wand) and D, the Discriminator (amber, an inspector with a magnifier). Each slide is one illustrated scene with a short headline; the detail is in the speaker notes.

1. **Cover.** A night city. The operator's KPI data is locked in a vault; G and D stand beside it; only synthetic cell-days fly out.
2. **The data CellScribe needs is locked away.** The vault, a worried RF engineer (the audience), the research question in a thought cloud with RQ1 faithful, RQ2 useful, RQ3 safe, and the dataset.
3. **A forger and an inspector play a game.** Noise z and fault class c go into G; G forges cell-days; real cell-days come in; D judges with a real-or-fake gauge; every mistake teaches both robots.
4. **The score both players fight over.** The minimax objective revealed term by term, the eight symbols as a cast of characters, and the worked mini-batch on a scoreboard.
5. **What's inside each robot's head.** The proposed layers as bricks in each robot's thought cloud, the fake row passed from G to D, and each robot's loss as its goal.
6. **300 laps around the training track.** Four preparation steps, then six stops per lap: batch, G, D, loss, backprop, Adam; the settings in the infield.
7. **KPI-GAN's home inside CellScribe.** CellScribe's planned services as buildings; the KPI-GAN machine in the workers' factory; a truck delivers synthetic rows to fixtures, the CI golden set, and staging and demos.
8. **What you can click today.** The designed issue screen on a laptop with four numbered sticky notes, and the six-screen flow.
9. **Four exams before a fake row is trusted.** Faithful, useful, fools a judge, private: each with its method and proposed pass mark, each stamped NOT RUN YET; below, two facts the sources report.
10. **The road ahead.** Milestones today, M1, M2, M3; limitations as potholes; G and D at D(x) = ½; the closing line.

## The mathematics

Objective (Goodfellow et al., 2014):

min_G max_D V(D, G) = E_{x∼p_data(x)}[log D(x)] + E_{z∼p_z(z)}[log(1 − D(G(z)))]

- G: Generator. D: Discriminator, output in (0, 1) = probability the input is real.
- x: a real cell-day. z: latent noise, z ∈ ℝ¹²⁸, z ∼ N(0, I).
- p_data: the unknown distribution of real cell-days. p_z: the noise distribution.
- E: expectation, estimated by a mini-batch average. log: natural logarithm.
- D maximises V (real rows near 1, synthetic near 0). G appears only in the second term and minimises it by pushing D(G(z)) toward 1.
- At the optimum p_g = p_data, D(x) = ½ everywhere and V = −log 4 ≈ −1.386.
- KPI-GAN is conditional (Mirza and Osindero, 2014): G(z | c) and D(x | c), with c the fault class.

Worked calculation, one mini-batch with m = 2 (illustrative D outputs):

| Step | Computation | Result |
| --- | --- | --- |
| Real term | ½[ln 0.80 + ln 0.90] = ½[−0.2231 − 0.1054] | −0.164 |
| Synthetic term | ½[ln(1 − 0.30) + ln(1 − 0.20)] = ½[−0.3567 − 0.2231] | −0.290 |
| Objective | V ≈ −0.164 + (−0.290) | −0.454 |
| Optimum | 2 ln 0.5 = −log 4 | −1.386 |
| Discriminator loss | L_D = −V (binary cross-entropy) | 0.454 |
| Generator loss | L_G = −½[ln 0.30 + ln 0.20], non-saturating | 1.407 |

Reading: −0.454 is far above −1.386, so D separates the rows easily and G's next update must raise D(G(z)). The non-saturating loss gives G stronger gradients early in training than minimising log(1 − D(G(z))).

## Proposed design in numbers

- Generator: [z (128) ; c (4)] → Linear 132→256, BatchNorm, ReLU → Linear 256→256, BatchNorm, ReLU → two heads: Linear → d with tanh (KPI values in [−1, 1]) and Linear → d with sigmoid (probability each KPI is missing). Output x̃ ∈ ℝ²ᵈ.
- Discriminator: [x ; c] ∈ ℝ²ᵈ⁺⁴ → Linear → 256, LeakyReLU 0.2, Dropout 0.5 → Linear 256→256, LeakyReLU 0.2, Dropout 0.5 → Linear 256→1, sigmoid.
- d is the number of KPI columns kept after cleaning (at most 67), fixed once the workbook arrives.
- Training: split 80/20 grouped by cell, batch 500, 300 epochs, Adam lr 2×10⁻⁴, β₁ = 0.5, one D step per G step, CPU. Batch, epochs, layer widths, noise size and learning rate are the CTGAN reference defaults, checked in the CTGAN documentation through Context7 on 20 Nov 2026. β₁ = 0.5 follows Radford et al. (2016).
- Fault classes: capacity, interference, coverage or mobility (the cause model's classes in the Product plan) plus "no fault" (our addition).

## Demonstration instructions (slide 8)

1. Open `reference/design/CellScribe — Design foundation.html` in a browser. It runs offline.
2. Show Sign in, then Home.
3. Open Analysis results, then the issue NR_0412_2: point to the computed value, the model-written note, the number check (5 of 5) and the approve button.
4. Open Approvals, then Reply review, to show that external replies wait for a named approver.
5. Say clearly: this is the design prototype. The numbers are design sample data; KPI-GAN would generate such data for the built app.

## Animations

All animations are PowerPoint-native (`<p:timing>` in each slide's XML), written by `presentation_source/lib/anim.mjs` and added by `lib/post.mjs` after PptxGenJS writes the file. Each scene is split into picture layers so its parts can enter one at a time. Every slide also has a medium fade transition. Effects used: Fade and Wipe entrances, a Grow/Shrink pulse that returns to size, one motion path, and one Fade exit.

| Slide | Clicks | What moves |
| --- | --- | --- |
| 1 | 0 (plays on entry) | The vault, G, D, then the synthetic sheets fly up |
| 2 | 3 | Vault and engineer on entry; the question cloud; the three RQ stickers; the dataset |
| 3 | 6 | Noise and class; a dot travels from the dice into G (motion path) and fades, G pulses; fake rows; real rows, D pulses; the gauge; the feedback arrow sweeps back |
| 4 | 10 | The equation's left side, real term (pulse), fake term (pulse); the cast; the scoreboard; then one score row per click |
| 5 | 4 | G's thought cloud; D's thought cloud; the fake row passes; the goals |
| 6 | 4 | The preparation steps; the six stops one after another; the lap counter pulses; the finish |
| 7 | 3 | Buildings on entry; the KPI-GAN machine pulses; the truck and signpost; the stamps |
| 8 | 5 | The laptop on entry; sticky notes 1 to 4, one per click; the flow and the prototype stamp |
| 9 | 5 | The four exams one per click; the reported evidence |
| 10 | 3 | Milestone flags rise on entry; the potholes; the robots at D(x) = ½; the closing line |

Limitations: the animations were checked against the Office XML schema, not played in Microsoft PowerPoint, because PowerPoint is not available on the build machine. The PDF and LibreOffice renders show the final state of every slide, which is designed to read correctly without animation. In the static view the travelling dot on slide 3 sits hidden behind the dice.

The illustrations are pictures, so their labels are not editable in PowerPoint; the headlines, the cover text, the closing line and the speaker notes are. To change a label, edit the scene in `presentation_source/art/` and rebuild.

## Assumptions and missing evidence

- The sample KPI workbook is not in the repository. All dataset figures are quoted from the Product plan, which cites earlier decks that are also not in the repository.
- No GAN has been trained. All pass marks on slide 9 are proposals to be agreed with the project's RF engineers.
- The fault-class condition adds a "no fault" class to the three cause classes in the sources.
- The 80/20 split by cell, the missing-value head and the use of KPI-GAN for fixtures, the golden set and staging are our proposals.
- The publication venues and funding schemes in the slide 10 notes are directions to explore; nothing has been submitted or applied for.
- Presenter names and student IDs are not in the repository; slide 1 has a line to fill in.
- The design export's Midnight background image has unconfirmed rights (CellScribe decision P114), so the deck uses the Daylight screenshots, which do not contain it.

## References

Project sources (in `docs/sources/`): CellScribe — Product Functionality Plan & Email-Triggered Agent; CellScribe — System Architecture; CellScribe — Database & Interface Design; CellScribe — Screen Inventory and Page Map; the design export in `reference/design/`; ADR 0006 (stack versions) and the test plan decision T9 in `docs/implementation/`.

External:

1. Goodfellow, I., Pouget-Abadie, J., Mirza, M., Xu, B., Warde-Farley, D., Ozair, S., Courville, A. and Bengio, Y. (2014). Generative adversarial nets. *Advances in Neural Information Processing Systems 27*.
2. Mirza, M. and Osindero, S. (2014). Conditional generative adversarial nets. arXiv:1411.1784.
3. Radford, A., Metz, L. and Chintala, S. (2016). Unsupervised representation learning with deep convolutional generative adversarial networks. *ICLR*.
4. Xu, L., Skoularidou, M., Cuesta-Infante, A. and Veeramachaneni, K. (2019). Modeling tabular data using conditional GAN. *Advances in Neural Information Processing Systems 32*.
5. Arjovsky, M., Chintala, S. and Bottou, L. (2017). Wasserstein generative adversarial networks. *ICML*.
6. Gulrajani, I., Ahmed, F., Arjovsky, M., Dumoulin, V. and Courville, A. (2017). Improved training of Wasserstein GANs. *Advances in Neural Information Processing Systems 30*.
7. Yoon, J., Jarrett, D. and van der Schaar, M. (2019). Time-series generative adversarial networks. *Advances in Neural Information Processing Systems 32*.
8. Lin, Z., Jain, A., Wang, C., Fanti, G. and Sekar, V. (2020). Using GANs for sharing networked time series data: challenges, initial promise, and open questions. *ACM Internet Measurement Conference*.
9. Esteban, C., Hyland, S. L. and Rätsch, G. (2017). Real-valued (medical) time series generation with recurrent conditional GANs. arXiv:1706.02633.
10. Lopez-Paz, D. and Oquab, M. (2017). Revisiting classifier two-sample tests. *ICLR*.
11. Park, N., Mohammadi, M., Gorde, K., Jajodia, S., Park, H. and Kim, Y. (2018). Data synthesis based on generative adversarial networks. *Proceedings of the VLDB Endowment 11(10)*.
12. Stadler, T., Oprisanu, B. and Troncoso, C. (2022). Synthetic data: anonymisation groundhog day. *USENIX Security Symposium*.
13. Hevner, A. R., March, S. T., Park, J. and Ram, S. (2004). Design science in information systems research. *MIS Quarterly 28(1)*, 75–105.
14. CTGAN library documentation (sdv-dev/ctgan), read through Context7 on 20 Nov 2026, for the reference hyperparameters.

## Rebuilding the deck

From `presentation/presentation_source/` (PptxGenJS 4.0.1 is installed there; the illustrations are rendered with the Playwright Chromium in `scripts/reference/`):

```bash
node render-assets.mjs
```

```bash
NODE_PATH=$PWD/node_modules node build-deck.mjs
```

Optionally set `APPLY_THEME_JS` to the pptx skill's `apply_theme.js` to write the colour theme. Then convert to PDF with LibreOffice. The PDF in this folder was made with LibreOffice 26.2.6 run from Ubuntu's packages unpacked in a temporary folder, because LibreOffice is not installed on the build machine:

```bash
soffice --headless --convert-to pdf --outdir .. ../GAN_Project_Presentation.pptx
```

## Files

- `GAN_Project_Presentation.pptx`, `GAN_Project_Presentation.pdf`: the deliverables.
- `presentation_source/`: `tokens.json` (colours, fonts, sizes, motion), `art/` (the ten scenes `s1-cover.mjs` to `s10-road.mjs`, the characters, props and the equation), `lib/` (rendering, drawing, layouts, animation), `slides/` (one module per slide and `notes.mjs` with the speaker notes), `render-assets.mjs`, `build-deck.mjs`.- `presentation_assets/`: `svg/` (vector sources), `png/` (rendered layers at 300 dpi), `screenshots/` (crops of the reference screens), `manifest.json`.
