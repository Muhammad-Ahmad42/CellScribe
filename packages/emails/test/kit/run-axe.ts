import axe from "axe-core";
import { JSDOM } from "jsdom";

type AxeWindow = Window & typeof globalThis & { axe: typeof axe };

const BLOCKING = new Set(["serious", "critical"]);

export async function blockingViolations(html: string): Promise<string[]> {
  const { window } = new JSDOM(html, { runScripts: "outside-only" });
  window.eval(axe.source);
  const results = await (window as AxeWindow).axe.run(window.document, { rules: { "color-contrast": { enabled: false } } });
  return results.violations
    .filter((violation) => BLOCKING.has(violation.impact ?? ""))
    .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length})`);
}
// Runs axe-core on rendered email HTML in jsdom and lists the serious and critical violations.
