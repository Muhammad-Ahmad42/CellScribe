import { expect, type Page, test } from "@playwright/test";

import { HOME, openFrame, seed } from "./frame-kit";

const LAYERS = "[class*='ground-image'] > svg";

async function animations(page: Page) {
  return page.locator(LAYERS).evaluateAll((layers) =>
    layers.map((layer) => {
      const [running] = layer.getAnimations();
      const timing = running?.effect?.getComputedTiming();
      const frames = (running?.effect as KeyframeEffect | null)?.getKeyframes();
      const changed = new Set(
        (frames ?? []).flatMap((frame) =>
          Object.keys(frame).filter(
            (key) =>
              key === "opacity" || key === "transform" || key === "filter",
          ),
        ),
      );
      return {
        state: running?.playState ?? "none",
        duration: timing?.duration ?? 0,
        delay: running?.effect?.getTiming().delay ?? 0,
        changed: [...changed],
        easing: [...new Set((frames ?? []).map((frame) => frame.easing))],
      };
    }),
  );
}

test("P157 the ground's dots pulse in steps, by opacity alone", async ({
  page,
}) => {
  await openFrame(page, HOME);
  const running = await animations(page);
  expect(running).toHaveLength(3);
  for (const layer of running) {
    expect(layer.state).toBe("running");
    expect(layer.duration).toBe(12000);
    expect(layer.changed).toEqual(["opacity"]);
    expect(layer.easing).toContain("steps(6)");
  }
  expect(running.map(({ delay }) => delay)).toEqual([0, 400, 800]);
});

test("P157 the pulse stops under reduced motion and leaves the ground plain", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openFrame(page, HOME);
  for (const layer of await animations(page)) {
    expect(layer.state).toBe("none");
  }
  const opacity = await page
    .locator(LAYERS)
    .evaluateAll((all) => all.map((each) => getComputedStyle(each).opacity));
  expect(opacity).toEqual(["0", "0", "0"]);
});

test("P157 there is no pulse outside the app frame", async ({ page }) => {
  await openFrame(page, "/sign-in");
  for (const layer of await animations(page)) {
    expect(layer.state).toBe("none");
  }
});

for (const theme of ["light", "dark-solid"]) {
  test(`P157 there is no pulse off the image ground: ${theme}`, async ({
    page,
  }) => {
    await seed(page, {}, theme);
    await openFrame(page, HOME, { theme });
    for (const layer of await page.locator(LAYERS).all()) {
      await expect(layer).toBeHidden();
    }
    for (const layer of await animations(page)) {
      expect(layer.state).toBe("none");
    }
  });
}

test("P157 there is no pulse off the image ground: reduced transparency", async ({
  page,
}) => {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await openFrame(page, HOME);
  for (const layer of await page.locator(LAYERS).all()) {
    await expect(layer).toBeHidden();
  }
});

for (const [width, height] of [
  [1440, 900],
  [1920, 1080],
  [390, 844],
] as const) {
  test(`P157 each glow sits on its dot as the image is fitted: ${width}`, async ({
    page,
  }) => {
    await openFrame(page, HOME, { width });
    await page.setViewportSize({ width, height });
    const scale = Math.max(width / 2880, height / 1800);
    const left = (width - 2880 * scale) / 2;
    const drawn = await page.locator(`${LAYERS} > circle`).evaluateAll((all) =>
      all.map((circle) => {
        const box = circle.getBoundingClientRect();
        return {
          cx: Number(circle.getAttribute("cx")),
          cy: Number(circle.getAttribute("cy")),
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
        };
      }),
    );
    expect(drawn).toHaveLength(16);
    for (const { cx, cy, x, y } of drawn) {
      expect(x).toBeCloseTo(left + cx * scale, 0);
      expect(y).toBeCloseTo(cy * scale, 0);
    }
  });
}
// Browser tests of the ground's pulse (P157): in turns and steps, by opacity; off under reduced motion and off the image; on its dots.
