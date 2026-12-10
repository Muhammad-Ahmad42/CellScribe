const join = (parts) => parts.join("\n\n");

export const NOTES = [
  join([
    "CellScribe is a telecom KPI assistant: it reads the daily KPI exports operators already produce, computes issues in code, lets a language model write notes, and checks every number before an engineer approves.",
    "The picture is the whole project in one frame. The operator's KPI data sits in a locked vault and may not leave. Next to it, two robots: G, the Generator, and D, the Discriminator. Together they are KPI-GAN. Only synthetic cell-days fly out, so CellScribe can be built, tested and shown without client data.",
    "The stamps you will see later are honest labels: REPORTED means stated in the project's source documents; PROPOSED means designed, not built; ILLUSTRATIVE means invented numbers that explain the maths; NOT RUN YET means a test that is planned.",
  ]),
  join([
    "Problem: the operator's KPI exports may not leave the operator. The engineers who will use CellScribe (RF and NOC teams) need it built and tested on realistic data, but the builders have none: today the plan relies on hand-written fixtures.",
    "Research question: can a conditional GAN learn what a day in a 5G cell looks like, well enough to stand in for the real data? RQ1 faithful: do distributions and correlations match? RQ2 useful: does CellScribe's cause model trained on synthetic rows still work on real ones? RQ3 safe: are synthetic rows far from every real row?",
    "Dataset, as reported in the Product plan (the workbook itself is not in the repository yet): one daily Huawei-style 5G NR workbook, a Day sheet of 67 columns, 956 expected cells, 12,082 cell-days, of which 2,188 (18.1%) are outages and are set aside. \"/0\" and NIL mean missing, never 0%.",
  ]),
  join([
    "The adversarial idea (Goodfellow et al., 2014). G is a forger: it takes random noise z and a fault class c (capacity, interference, coverage or mobility, or no fault) and forges a cell-day. D is an inspector: it sees real cell-days x and G's fakes and says real or fake.",
    "Click by click: the noise and the class arrive; a dot travels into G; G forges rows; real rows arrive; D judges; the gauge shows D's verdict, a probability between 0 (fake) and 1 (real). The dashed arrow is the feedback: D's mistakes become gradients that improve D, and D's verdicts on fakes become gradients that improve G.",
    "Conditioning on c (Mirza and Osindero, 2014) lets us ask for rare fault types on purpose.",
  ]),
  join([
    "The objective: min over G, max over D of V(D,G) = E over real x of log D(x) plus E over noise z of log(1 − D(G(z))). D wants both terms high: real rows near 1 and fakes near 0. G appears only in the second term and wants it low, by pushing D(G(z)) toward 1.",
    "The cast: G Generator; D Discriminator; x a real cell-day; z random noise; p_data the unknown distribution of real cell-days; p_z the noise distribution (standard normal); E the expected value, which in training is an average over a batch; log the natural logarithm.",
    "The scoreboard is one illustrative mini-batch of two real and two fake rows. D says 0.80 and 0.90 for the real rows, 0.30 and 0.20 for the fakes. Real term: ½(ln 0.80 + ln 0.90) = ½(−0.223 − 0.105) = −0.164. Fake term: ½(ln 0.70 + ln 0.80) = ½(−0.357 − 0.223) = −0.290. Score V ≈ −0.454.",
    "If G forged perfectly, D could only guess ½ everywhere and V = 2 ln 0.5 = −log 4 ≈ −1.386. Our −0.454 is far above that: D is winning and G has work to do. In code the same numbers are binary cross-entropy: L_D = −V = 0.454, and the non-saturating generator loss L_G = −½(ln 0.30 + ln 0.20) = 1.407, which gives G stronger gradients early in training.",
  ]),
  join([
    "The proposed architecture, nothing built yet. G's brain: 128 noise numbers plus a 4-way one-hot class go through two layers of 256 units with batch normalisation and ReLU, then split into two heads: the KPI values through tanh, scaled to [−1, 1], and the chance that each KPI is missing through a sigmoid. The missing head exists because the data uses \"/0\" and NIL, which must stay missing.",
    "D's brain: a cell-day row plus its class go through two layers of 256 units with LeakyReLU 0.2 and dropout 0.5, then one sigmoid unit: the probability the row is real.",
    "Goals: G minimises −log D(x̃), the non-saturating loss; D minimises −log D(x) − log(1 − D(x̃)). The layer sizes come from the CTGAN reference implementation for tables (Xu et al., 2019). The number of KPI columns d is at most 67 and is fixed once the workbook arrives.",
  ]),
  join([
    "Before the race, once: take the raw workbook; turn \"/0\" and NIL into a missing flag and set outage cell-days aside, leaving about 9,900 rows; scale each KPI to [−1, 1]; split 80/20 by cell so no cell is in both training and hold-out.",
    "Each lap is one epoch, 300 in all. At each stop: take a batch of 500 real rows; G makes 500 fakes; D scores all 1,000; binary cross-entropy gives the two losses; backpropagation computes the gradients; Adam updates D, then G. Learning rate 2×10⁻⁴, β₁ = 0.5, one D step per G step, on CPU with PyTorch, which CellScribe's data workers already plan to run.",
    "These settings are the CTGAN documentation's reference defaults, checked through Context7, and β₁ = 0.5 follows Radford et al. (2016). They are a starting point, not tuned values. After the last lap only G is kept and sampled for synthetic cell-days.",
  ]),
  join([
    "This is CellScribe's specified architecture, planned and documented but not built yet; application code starts with batch 2.1. Web app on Next.js and React; an API on FastAPI; workers on Polars, scikit-learn and PyTorch on CPU; PostgreSQL 18 holding the data and the job queue; Keycloak for sign-in.",
    "KPI-GAN is our proposed machine inside the workers' factory: train, then sample(n, c), then rule checks. The truck delivers synthetic cell-days to three places the project already needs synthetic data: the web fixtures behind the mock services, the golden-set harness in CI (test plan decision T9, option a), and staging and demos, which the architecture says must use synthetic data.",
  ]),
  join([
    "Be precise: this is the design prototype, a clickable HTML export with six screens, not a running app. The numbers on screen are design sample data.",
    "Sticky notes: 1, numbers are computed by code; 2, the note is written by the AI from a facts packet; 3, the number check shows 5 of 5 figures traced to source rows; 4, nothing leaves until an engineer approves.",
    "Demo: open reference/design/CellScribe — Design foundation.html in a browser; Sign in, Home, Analysis results, the issue NR_0412_2, then Approvals and Reply review. While the frontend is built, every number reaches a screen through fixtures, a mock service and a Zustand store: KPI-GAN would generate those fixture rows.",
  ]),
  join([
    "Four exams, all planned, none run, because there has been no training: no loss curves, no metric values. Faithful: Kolmogorov–Smirnov distance per KPI below 0.10, plus matching correlations and missing rates. Useful: train CellScribe's cause model on fakes, test on real rows (TSTR, Esteban et al., 2017), within 5 F1 points of training on real data. Fools a judge: a classifier two-sample test (Lopez-Paz and Oquab, 2017) with AUC at most 0.60. Private: distance to closest record (Park et al., 2018), fakes no closer to training rows than hold-out rows are. A fifth check, domain rules (success never above attempts, percentages within 0–100) runs on every released row. The pass marks are our proposals.",
    "What the sources already show (reported, from the earlier analysis pipeline): 18.1% of cell-days are outages, so about 9,900 rows are left, which is small for a GAN. And a network-wide episode where PSCell change success went 74.5% → 51.5% → 92.0%, moving many cells at once, which a generator of independent rows cannot reproduce.",
  ]),
  join([
    "Today: the design is done (the flag with the tick). M1: get the workbook, train the baseline on CPU, write the first fidelity, utility and privacy report. M2: hourly data with a sequence model such as TimeGAN (Yoon et al., 2019) and conditioning on cluster and day for network-wide episodes (Lin et al., 2020); WGAN-GP (Gulrajani et al., 2017) if training is unstable. M3: a workshop paper on synthetic 5G KPI data for testing grounded LLM assistants, a pilot, and demos. Nothing has been submitted or applied for; funding routes to explore include HEC NRPU and the Ignite National Technology Fund.",
    "The potholes are the limitations: no training yet; only about 9,900 usable rows; rows are generated independently, so network-wide episodes and day-to-day dynamics are lost; and synthetic data is not automatically private (Stadler et al., 2022). The fault labels also inherit the errors of the rules and the Naive Bayes model.",
    "Close on the robots: at the GAN optimum D(x) = ½. When D can no longer tell, and CellScribe's checks still pass, the synthetic data is ready to build on. The contribution is that last clause: judging synthetic network data by how the product that uses it behaves, not by statistics alone.",
  ]),
];
// Speaker notes for the ten slides: the detail and the talking points that the scenes leave off the slides.
