import { T } from "./theme.mjs";

const WIPE = { left: [8, "wipe(left)"], right: [2, "wipe(right)"], up: [1, "wipe(up)"], down: [4, "wipe(down)"] };

function counter() {
  let next = 3;
  return () => next++;
}

const target = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;

function show(id, spid, value, at = 0) {
  return `<p:set><p:cBhvr><p:cTn id="${id()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="${at}"/></p:stCondLst></p:cTn>${target(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="${value}"/></p:to></p:set>`;
}

function behaviours(fx, spid, id) {
  if (fx.e === "fade") return show(id, spid, "visible") + `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${id()}" dur="${fx.dur}"/>${target(spid)}</p:cBhvr></p:animEffect>`;
  if (fx.e === "wipe") return show(id, spid, "visible") + `<p:animEffect transition="in" filter="${WIPE[fx.dir ?? "left"][1]}"><p:cBhvr><p:cTn id="${id()}" dur="${fx.dur}"/>${target(spid)}</p:cBhvr></p:animEffect>`;
  if (fx.e === "out") return `<p:animEffect transition="out" filter="fade"><p:cBhvr><p:cTn id="${id()}" dur="${fx.dur}"/>${target(spid)}</p:cBhvr></p:animEffect>${show(id, spid, "hidden", fx.dur - 1)}`;
  if (fx.e === "pulse") return `<p:animScale><p:cBhvr><p:cTn id="${id()}" dur="${fx.dur}" autoRev="1" fill="hold"/>${target(spid)}</p:cBhvr><p:by x="108000" y="108000"/></p:animScale>`;
  const motion = `M 0 0 L ${fx.dx} ${fx.dy} E`;
  return `<p:animMotion origin="layout" path="${motion}" pathEditMode="relative" ptsTypes=""><p:cBhvr><p:cTn id="${id()}" dur="${fx.dur}" fill="hold"/>${target(spid)}<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr></p:animMotion>`;
}

function preset(fx) {
  if (fx.e === "fade") return 'presetID="10" presetClass="entr" presetSubtype="0"';
  if (fx.e === "wipe") return `presetID="22" presetClass="entr" presetSubtype="${WIPE[fx.dir ?? "left"][0]}"`;
  if (fx.e === "out") return 'presetID="10" presetClass="exit" presetSubtype="0"';
  if (fx.e === "pulse") return 'presetID="6" presetClass="emph" presetSubtype="0"';
  return 'presetID="0" presetClass="path" presetSubtype="0" accel="50000" decel="50000"';
}

function effect(fx, ctx, nodeType) {
  const spid = ctx.ids[fx.n];
  if (!spid) throw new Error(`No shape named "${fx.n}" on slide ${ctx.slide}`);
  const grp = (ctx.groups[spid] = (ctx.groups[spid] ?? -1) + 1);
  ctx.built.add(spid);
  const head = `<p:cTn id="${ctx.id()}" ${preset(fx)} fill="hold" grpId="${grp}" nodeType="${nodeType}"><p:stCondLst><p:cond delay="${fx.delay ?? 0}"/></p:stCondLst>`;
  return `<p:par>${head}<p:childTnLst>${behaviours(fx, spid, ctx.id)}</p:childTnLst></p:cTn></p:par>`;
}

function length(fx) {
  return (fx.delay ?? 0) + (fx.e === "pulse" ? fx.dur * 2 : fx.dur);
}

function expand(step) {
  return step.fx.flatMap((fx) => {
    const names = Array.isArray(fx.n) ? fx.n : [fx.n];
    const dur = fx.dur ?? T.motion[fx.e === "wipe" ? "wipe" : fx.e === "pulse" ? "pulse" : fx.e === "move" ? "move" : "fade"];
    return names.map((n, index) => ({ ...fx, n, dur, after: index === 0 ? fx.after : false }));
  });
}

function groupsOf(effects) {
  const groups = [];
  for (const fx of effects) {
    if (!groups.length || fx.after) groups.push([]);
    groups.at(-1).push(fx);
  }
  return groups;
}

function click(step, ctx, first) {
  const groups = groupsOf(expand(step));
  let start = 0;
  const pars = groups.map((group, index) => {
    const lead = index === 0 ? (step.auto ? "afterEffect" : "clickEffect") : "afterEffect";
    const body = group.map((fx, position) => effect(fx, ctx, position === 0 ? lead : "withEffect")).join("");
    const par = `<p:par><p:cTn id="${ctx.id()}" fill="hold"><p:stCondLst><p:cond delay="${start}"/></p:stCondLst><p:childTnLst>${body}</p:childTnLst></p:cTn></p:par>`;
    start += Math.max(...group.map(length));
    return par;
  });
  const auto = step.auto && first ? '<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>' : "";
  const delay = step.auto && !first ? "0" : "indefinite";
  return `<p:par><p:cTn id="${ctx.id()}" fill="hold"><p:stCondLst><p:cond delay="${delay}"/>${auto}</p:stCondLst><p:childTnLst>${pars.join("")}</p:childTnLst></p:cTn></p:par>`;
}

export function timingXml(steps, ids, kinds, slide) {
  const ctx = { id: counter(), ids, groups: {}, built: new Set(), slide };
  const clicks = steps.map((step, index) => click(step, ctx, index === 0)).join("");
  const nav = (kind) => `<p:${kind}CondLst><p:cond evt="on${kind === "prev" ? "Prev" : "Next"}" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:${kind}CondLst>`;
  const seq = `<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${clicks}</p:childTnLst></p:cTn>${nav("prev")}${nav("next")}</p:seq>`;
  const builds = Object.entries(ctx.groups).filter(([spid]) => kinds[spid] === "sp");
  const bld = builds.flatMap(([spid, last]) => Array.from({ length: last + 1 }, (_, grp) => `<p:bldP spid="${spid}" grpId="${grp}" animBg="1"/>`)).join("");
  const root = `<p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>${seq}</p:childTnLst></p:cTn></p:par>`;
  return `<p:timing><p:tnLst>${root}</p:tnLst>${bld ? `<p:bldLst>${bld}</p:bldLst>` : ""}</p:timing>`;
}
// Writes PowerPoint-native animation timing XML (fade, wipe, pulse, motion path, exit) from a list of click steps.
