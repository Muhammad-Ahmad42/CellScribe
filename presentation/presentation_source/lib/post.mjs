import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

import { timingXml } from "./anim.mjs";

const require = createRequire(import.meta.url);
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const TRANSITION = '<p:transition spd="med"><p:fade/></p:transition>';

function shapesOf(xml) {
  const ids = {};
  const kinds = {};
  for (const match of xml.matchAll(/<p:(sp|pic|graphicFrame|cxnSp)>\s*<p:nv\w+Pr>\s*<p:cNvPr id="(\d+)" name="([^"]*)"/g)) {
    const [, kind, id, name] = match;
    ids[name] = ids[name] ? null : id;
    kinds[id] = kind;
  }
  return { ids, kinds };
}

export async function animate(file, plans) {
  const zip = await JSZip.loadAsync(readFileSync(file));
  const report = [];
  for (const [index, steps] of plans.entries()) {
    const part = `ppt/slides/slide${index + 1}.xml`;
    let xml = await zip.file(part).async("string");
    const { ids, kinds } = shapesOf(xml);
    const timing = steps.length ? timingXml(steps, ids, kinds, index + 1) : "";
    xml = xml.replace("</p:clrMapOvr>", `</p:clrMapOvr>${TRANSITION}${timing}`);
    zip.file(part, xml);
    report.push({ slide: index + 1, clicks: steps.filter((step) => !step.auto).length, effects: (timing.match(/presetClass=/g) ?? []).length });
  }
  for (const name of Object.keys(zip.files)) if (zip.files[name].dir) delete zip.files[name];
  writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  return report;
}
// Opens the written deck and adds a fade transition and the native animation timing to every slide.
