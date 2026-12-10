import { C, F } from "../lib/theme.mjs";

const STYLE = `
  body { margin: 0; font-family: ${F.math}; color: ${C.ink}; }
  .eq { display: flex; align-items: flex-start; gap: 18px; padding: 14px 24px; }
  .col { display: flex; flex-direction: column; align-items: stretch; }
  .line { height: 70px; display: flex; align-items: center; font-size: 40px; white-space: nowrap; }
  .op { display: inline-flex; flex-direction: column; align-items: center; line-height: 1; margin-inline-end: 14px; }
  .op small { font-size: 24px; font-style: italic; margin-block-start: 4px; }
  i { font-style: italic; }
  .bb { font-family: "Noto Sans Math", ${F.math}; margin-inline-end: 2px; }
  sub { font-size: 23px; vertical-align: -14px; margin-inline-end: 6px; }
  sub sub { font-size: 17px; vertical-align: -6px; margin: 0; }
  .brace { height: 12px; border: 3px solid currentColor; border-top: none; border-radius: 0 0 10px 10px; margin: 6px 10px 0; }
  .note { font-family: ${F.art}; font-size: 19px; font-weight: 600; text-align: center; margin-block-start: 8px; }
  .t1 { color: ${C.jade}; } .t2 { color: ${C.genDark}; } .g { color: ${C.gen}; } .d { color: ${C.disc}; }
`;

const LHS = `<div class="col" data-layer="lhs"><div class="line">
  <span class="op">min<small class="g">G</small></span><span class="op">max<small class="d">D</small></span>
  <i>V</i>(<i class="d">D</i>,&nbsp;<i class="g">G</i>)&nbsp;=</div></div>`;

const T1 = `<div class="col t1" data-layer="t1"><div class="line">
  <span class="bb">𝔼</span><sub><i>x</i>∼<i>p</i><sub>data</sub>(<i>x</i>)</sub>[&thinsp;log&thinsp;<i class="d">D</i>(<i>x</i>)&thinsp;]</div>
  <div class="brace"></div><div class="note">D: score real cell-days near 1</div></div>`;

const PLUS = `<div class="col" data-layer="plus"><div class="line">+</div></div>`;

const T2 = `<div class="col t2" data-layer="t2"><div class="line">
  <span class="bb">𝔼</span><sub><i>z</i>∼<i>p</i><sub>z</sub>(<i>z</i>)</sub>[&thinsp;log(1&thinsp;−&thinsp;<i class="d">D</i>(<i class="g">G</i>(<i>z</i>)))&thinsp;]</div>
  <div class="brace"></div><div class="note">D: push synthetic rows to 0 · G: pull them to 1</div></div>`;

export const equation = {
  id: "equation",
  w: 1210,
  h: 150,
  html: `<html><head><style>${STYLE}</style></head><body><div class="eq">${LHS}${T1}${PLUS}${T2}</div></body></html>`,
};
// The original GAN minimax objective, typeset in HTML with one layer per term for a staged reveal.
