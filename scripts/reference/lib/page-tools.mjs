export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.waitForLoadState("networkidle");
}

export async function fitViewport(page, board) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > board.height) {
    await page.setViewportSize({ width: board.width, height });
    await settle(page);
  }
  return Math.max(height, board.height);
}

export async function openRaw(page, origin, board) {
  await page.setViewportSize({ width: board.width, height: board.height });
  await page.goto(`${origin}/raw/${board.slug}.html`, { waitUntil: "networkidle" });
  await page.waitForSelector(".sc-host [data-theme]");
  await settle(page);
}

export async function applyState(page, props, state) {
  const next = { ...props, ...(state.props ?? {}) };
  await page.evaluate((values) => window.__dcSetProps(window.__dcRootName(), values), next);
  await settle(page);
  if (state.click) {
    await page.locator(state.click.selector, { hasText: state.click.text }).first().click();
    await settle(page);
  }
}

export async function readMarkup(page) {
  const html = await page.evaluate(() => document.querySelector(".sc-host").innerHTML);
  return html.replace(/ data-dc-tpl="\d+"/g, "").replace(/></g, "\n><");
}

export function measureLayout() {
  const rect = (node) => {
    const box = node.getBoundingClientRect();
    return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  };
  const style = (node, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(node)[name]]));
  const describe = (node) => ({ tag: node.tagName.toLowerCase(), class: node.getAttribute("class") ?? "", ...rect(node) });
  const one = (selector) => {
    const node = document.querySelector(selector);
    return node ? { ...rect(node), ...style(node, ["display", "padding", "gap"]) } : null;
  };
  const main = document.querySelector("main");
  const regions = main
    ? [...main.children].map((node) => ({
        ...describe(node),
        ...style(node, ["display", "gridTemplateColumns", "gap", "padding"]),
        children: [...node.children].map((child) => ({ ...describe(child), ...style(child, ["display", "gridTemplateColumns", "gap", "padding"]) })),
      }))
    : [];
  return {
    page: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
    rail: one(".cs-rail"),
    topbar: one(".cs-topbar"),
    main: one("main"),
    regions,
  };
}

export function measureType() {
  const census = new Map();
  for (const node of document.querySelectorAll(".sc-host *")) {
    const hasText = [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim());
    if (!hasText || node.closest("svg")) continue;
    const computed = getComputedStyle(node);
    const family = computed.fontFamily.split(",")[0].replace(/"/g, "");
    const style = `${computed.fontWeight} ${computed.fontSize}/${computed.lineHeight} ${family}`;
    const entry = census.get(style) ?? { count: 0, example: node.textContent.trim().replace(/\s+/g, " ").slice(0, 40) };
    entry.count += 1;
    census.set(style, entry);
  }
  return [...census].map(([style, entry]) => ({ style, ...entry })).sort((a, b) => b.count - a.count);
}
// Browser helpers for the capture scripts: wait until a board is still, set its state, read its markup and measure it.
