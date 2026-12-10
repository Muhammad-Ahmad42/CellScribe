export function removeOp(op) {
  const nodes = [...document.querySelectorAll(op.selector)].filter((node) => !op.text || node.textContent.includes(op.text));
  nodes.forEach((node) => node.remove());
  return nodes.length;
}

export function replaceTextOp(op) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let count = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest("style, script") || !node.nodeValue.includes(op.from)) continue;
    node.nodeValue = node.nodeValue.split(op.from).join(op.to);
    count += 1;
  }
  return count;
}

export function linkRowsOp(op) {
  let scope = document.querySelector(op.anchor);
  while (scope && !scope.querySelector("table")) scope = scope.parentElement;
  let count = 0;
  for (const row of scope.querySelectorAll("tbody tr")) {
    const cell = row.children[op.cell];
    if (cell.querySelector("a")) continue;
    const target = op.target ? cell.querySelector(op.target) : cell;
    const link = document.createElement("a");
    link.setAttribute("href", op.href);
    link.setAttribute("style", op.style);
    link.append(...target.childNodes);
    if (target === cell) cell.append(link);
    else target.replaceWith(link);
    count += 1;
  }
  return count;
}

export function orderRowsOp(op) {
  let scope = document.querySelector(op.anchor);
  while (scope && !scope.querySelector("table")) scope = scope.parentElement;
  const body = scope.querySelector("tbody");
  const named = new Map([...body.children].map((row) => [row.children[0].textContent.trim(), row]));
  if (named.size !== op.order.length || op.order.some((name) => !named.has(name))) throw new Error("the rows are not the ones the order names");
  const moved = [...named.keys()].filter((name, index) => name !== op.order[index]).length;
  body.replaceChildren(...op.order.map((name) => named.get(name)));
  return moved;
}

export function setChipsOp(op) {
  const label = [...document.querySelectorAll(".cs-label")].find((node) => node.textContent.trim() === op.label);
  const group = label.nextElementSibling;
  const chips = [...group.children];
  const pressed = chips.find((chip) => chip.classList.contains("is-active")).textContent.trim();
  if (!op.labels.includes(pressed)) throw new Error(`pressed chip "${pressed}" is not in the new list`);
  const plain = chips.find((chip) => !chip.classList.contains("is-active"));
  group.replaceChildren(
    ...op.labels.map((text) => {
      const chip = plain.cloneNode(true);
      chip.textContent = text;
      chip.classList.toggle("is-active", text === pressed);
      chip.setAttribute("aria-pressed", String(text === pressed));
      return chip;
    }),
  );
  return op.labels.length;
}

export function addClassOp(op) {
  const nodes = [...document.querySelectorAll(op.selector)].filter((node) => node.textContent.trim() === op.text);
  nodes.forEach((node) => node.classList.add(op.className));
  return nodes.length;
}

export function cssOp(op) {
  const sheet = document.createElement("style");
  sheet.textContent = op.css;
  document.head.append(sheet);
  return 1;
}

export function styleFirstOp(op) {
  const node = document.querySelector(op.selector);
  if (!node) return 0;
  node.style.cssText += op.css;
  return 1;
}

export function groundLayerOp() {
  const root = document.querySelector(".cs-on-image");
  if (!root) return 0;
  const drawn = getComputedStyle(root);
  const layer = document.createElement("div");
  layer.style.cssText = "position: fixed; inset: 0; z-index: -1; will-change: transform;";
  for (const name of ["backgroundColor", "backgroundImage", "backgroundPosition", "backgroundSize", "backgroundRepeat"]) layer.style[name] = drawn[name];
  root.style.background = "none";
  root.style.isolation = "isolate";
  root.prepend(layer);
  return 1;
}

export function groundTextOp(op) {
  const filled = (node) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(node);
    const parts = backgroundColor.match(/[\d.]+/g).map(Number);
    return backgroundImage !== "none" || (parts.length < 4 ? 1 : parts[3]) > 0.3;
  };
  let count = 0;
  for (const node of document.querySelectorAll("main *, body footer *, body footer")) {
    const words = [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.nodeValue.trim());
    if (!words || node.closest(".cs-pill, .cs-chip, .cs-banner, .is-disabled, dialog, [role='dialog']")) continue;
    let ground = true;
    for (let up = node; up && up.tagName !== "MAIN" && up.tagName !== "BODY"; up = up.parentElement) {
      if (filled(up) && !up.classList.contains("cs-on-image")) ground = false;
      if (up.classList.contains("cs-on-image")) break;
    }
    if (!ground) continue;
    node.style.textShadow = op.shadow;
    count += 1;
  }
  return count;
}

const HANDLERS = { remove: removeOp, replaceText: replaceTextOp, linkRows: linkRowsOp, orderRows: orderRowsOp, setChips: setChipsOp, addClass: addClassOp, css: cssOp, styleFirst: styleFirstOp, groundText: groundTextOp, groundLayer: groundLayerOp };

export function pageSource() {
  const parts = Object.values(HANDLERS).map((fn) => fn.toString());
  const table = Object.entries(HANDLERS).map(([kind, fn]) => `${kind}: ${fn.name}`).join(", ");
  return `${parts.join("\n")}\nwindow.__runCorrections = (list) => list.map((item) => ({ id: item.id, count: ({ ${table} })[item.kind](item) }));`;
}
// Browser-side edit functions that apply a correction to a board and are injected into the page as source text.
