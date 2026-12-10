import { glyphRatios } from "./glyph-contrast.mjs";

const TOOLBAR_KEY = "cellscribe-dev-toolbar";
const THEME_KEY = "cellscribe-appearance";

async function seed(page, choices) {
  await page.addInitScript(
    ([key, stored, themeKey]) => {
      window.sessionStorage.setItem(key, stored);
      window.localStorage.setItem(themeKey, "dark");
    },
    [TOOLBAR_KEY, JSON.stringify({ hidden: true, release: "v1", ...choices }), THEME_KEY],
  );
}

function holdPulse() {
  for (const layer of document.querySelectorAll("[class*='ground-image'] > svg")) {
    for (const each of layer.getAnimations()) {
      each.pause();
      each.currentTime = 1250 + Number(each.effect?.getTiming().delay ?? 0);
    }
  }
}

function listTexts() {
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    const text = node.nodeValue.trim();
    if (!text || !element || element.closest("script, style, [aria-disabled='true'], :disabled, .sr-only")) continue;
    const style = getComputedStyle(element);
    if (style.visibility !== "visible" || Number(style.opacity) < 1) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width < 2 || box.height < 6 || box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) continue;
    const middle = box.top + box.height / 2;
    const seen = [box.left + 1, box.left + box.width / 2, box.right - 1].every((x) => {
      const hit = document.elementFromPoint(x, middle);
      return hit && (element.contains(hit) || hit.contains(element));
    });
    if (!seen) continue;
    const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
    found.push({ text: text.slice(0, 60), colour: style.color, large, box: { x: box.x, y: box.y, width: box.width, height: box.height } });
  }
  return found;
}

const hideText = "*, *::before, *::after { transition: none !important; } *, *::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; } svg { visibility: hidden !important; } [class*='ground-image'] svg { visibility: visible !important; }";

export async function measurePage(browser, counter, { origin, width, name, path, choices = {}, scrolls = [0] }) {
  const context = await browser.newContext({ viewport: { width, height: width <= 390 ? 844 : 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await seed(page, choices);
  await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector("[data-demo-badge]")?.remove());
  const rows = [];
  for (const scroll of scrolls) {
    await page.evaluate((top) => window.scrollTo(0, top), scroll);
    await page.evaluate(holdPulse);
    await page.waitForTimeout(250);
    const texts = await page.evaluate(listTexts);
    const shown = await page.screenshot({ caret: "hide" });
    await page.evaluate((css) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    }, hideText);
    await page.waitForTimeout(300);
    const hidden = await page.screenshot({ caret: "hide" });
    await page.evaluate(() => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.slice(0, -1);
    });
    const ratios = await glyphRatios(counter, shown, hidden, texts);
    texts.forEach((each, index) => {
      if (ratios[index] !== null) rows.push({ name, width, scroll, ...each, ratio: ratios[index] * (each.large ? 1.5 : 1) });
    });
  }
  await context.close();
  return rows;
}
// One page's texts and the worst pixel around their glyphs, with the text hidden and its halo left in place, the pulse at its peak.
