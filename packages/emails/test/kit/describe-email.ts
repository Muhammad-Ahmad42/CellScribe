import { describe, expect, it } from "vitest";
import { renderEmail, type EmailTemplate, type RenderedEmail } from "../../src/render-email.tsx";
import { inspectEmail, normaliseText } from "./inspect-email.ts";
import { blockingViolations } from "./run-axe.ts";

export const MAX_HTML_BYTES = 90 * 1024;

export type LinkRule<P> = { workspaceLinks: false } | { workspaceId: (props: P) => string; thread?: true };

const isThread = <P>(rule: LinkRule<P>): boolean => "thread" in rule && rule.thread === true;

function checkLinks<P>(rendered: RenderedEmail, props: P, rule: LinkRule<P>): void {
  const { hrefs } = inspectEmail(rendered.html);
  if (!isThread(rule)) expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    expect(href.startsWith("https://"), href).toBe(true);
    if ("workspaceId" in rule) expect(href, href).toContain(rule.workspaceId(props));
  }
}

function checkNoOutsideContent(html: string): void {
  const parts = inspectEmail(html);
  expect(parts.scriptCount).toBe(0);
  for (const source of parts.imageSources) expect(source.startsWith("cid:"), source).toBe(true);
  expect(html).not.toMatch(/\bsrc=["']?https?:/i);
  expect(html).not.toMatch(/url\(\s*["']?https?:/i);
}

function checkTextMatchesHtml(rendered: RenderedEmail, thread: boolean): void {
  const parts = inspectEmail(rendered.html);
  const text = normaliseText(rendered.text);
  if (parts.brandName !== undefined) expect(rendered.text.split("\n")[0]).toBe(parts.brandName);
  expect(parts.heading === "").toBe(thread);
  expect(text).toContain(parts.heading);
  for (const fact of parts.facts) expect(rendered.text).toContain(fact);
  if (rendered.preheader !== undefined) expect(rendered.text.startsWith(rendered.preheader)).toBe(false);
}

export function describeEmail<P extends object>(name: string, template: EmailTemplate<P>, fixtures: Record<string, P>, rule: LinkRule<P>): void {
  describe.each(Object.entries(fixtures))(`${name} · %s`, (_variant, props) => {
    const rendering = (): Promise<RenderedEmail> => renderEmail(template, props);

    it("renders HTML and text that match their snapshots", async () => {
      const rendered = await rendering();
      expect(rendered.subject).not.toBe("");
      expect(rendered.html.match(/<title>/g)?.length ?? 0).toBeLessThanOrEqual(1);
      expect({ subject: rendered.subject, preheader: rendered.preheader, text: rendered.text }).toMatchSnapshot();
      expect(rendered.html).toMatchSnapshot();
    });

    it("stays under 90 KB of HTML", async () => {
      const rendered = await rendering();
      expect(Buffer.byteLength(rendered.html, "utf8")).toBeLessThan(MAX_HTML_BYTES);
    });

    it("links only over https, naming the workspace where required", async () => {
      checkLinks(await rendering(), props, rule);
    });

    it("loads nothing from outside the message", async () => {
      checkNoOutsideContent((await rendering()).html);
    });

    it("has no serious or critical accessibility violation", async () => {
      expect(await blockingViolations((await rendering()).html)).toEqual([]);
    });

    it("has a text part with the same heading and facts", async () => {
      checkTextMatchesHtml(await rendering(), isThread(rule));
    });
  });
}
// The reusable email test kit: one call per email checks every fixture's render, size, links, sources, accessibility and text.
