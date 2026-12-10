const STEP_TIMEOUT = 5000;

export async function runSteps(page, steps = []) {
  try {
    await runAll(page, steps);
    return null;
  } catch (error) {
    return String(error.message).split("\n")[0];
  }
}

async function runAll(page, steps) {
  page.setDefaultTimeout(STEP_TIMEOUT);
  for (const step of steps) {
    if (step.do === "click") await page.getByRole(step.role, { name: step.name, exact: step.exact ?? false }).first().click();
    if (step.do === "fill") await page.getByLabel(step.label, { exact: true }).fill(step.value);
    if (step.do === "press") await page.keyboard.press(step.key);
    if (step.do === "wait") await page.waitForTimeout(step.ms);
    if (step.do === "blur") await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.waitForLoadState("networkidle");
  }
}

export async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.waitForLoadState("networkidle");
}

export async function badgeBox(page) {
  const box = await page.locator("[data-demo-badge]").first().boundingBox();
  if (!box) return null;
  return [Math.floor(box.x), Math.floor(box.y), Math.ceil(box.x + box.width), Math.ceil(box.y + box.height)];
}

export async function fitToPage(page, width, boardHeight = 0) {
  const height = Math.max(boardHeight, await page.evaluate(() => document.documentElement.scrollHeight));
  await page.setViewportSize({ width, height });
  await settle(page);
}
// Runs the steps of a state by role and name, settles the page and measures the badge and the page height.
