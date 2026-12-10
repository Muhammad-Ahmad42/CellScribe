import { K, Z } from "./theme.mjs";

function title(dark) {
  const options = { name: "title", type: "title", x: 0.6, y: 0.36, w: 10.6, h: 0.72, fontSize: 32, bold: true, color: dark ? K.white : K.ink, margin: 0, valign: "top", align: "left" };
  return [{ placeholder: { options, text: "" } }];
}

export function defineLayouts(pres) {
  const number = (dark) => ({ x: 12.33, y: 7.08, w: 0.5, h: 0.26, fontSize: Z.caption, color: dark ? K.mist : K.sage, align: "right", margin: 0 });
  pres.defineSlideMaster({ title: "STORY", background: { color: K.white }, objects: title(false), slideNumber: number(false) });
  pres.defineSlideMaster({ title: "STORY_DARK", background: { color: K.night }, objects: title(true), slideNumber: number(true) });
}

export function heading(slide, value) {
  slide.addText(value, { placeholder: "title" });
}
// The two story layouts, light and dark: a headline placeholder and the slide number, nothing else.
