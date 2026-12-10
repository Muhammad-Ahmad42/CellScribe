import { describe, expect, it } from "vitest";

import { frameDocument, sanitiseEmailHtml } from ".";

const LOOK = {
  font: '14px / 22px "Inter"',
  color: "rgb(0, 0, 0)",
  colorScheme: "dark",
};

describe("lib/email-html (P131)", () => {
  it("keeps the allowed text tags and drops every attribute", () => {
    const clean = sanitiseEmailHtml(
      '<p class="x" id="y" data-a="1">A <em>b</em></p>',
    );
    expect(clean).toBe("<p>A <em>b</em></p>");
  });

  it("turns a link into its text and drops images and media", () => {
    const clean = sanitiseEmailHtml(
      '<a href="javascript:alert(1)">Open</a><img src="x"><video src="y"></video><object data="z"></object>',
    );
    expect(clean).toBe("Open");
  });

  it("drops the content of scripts, styles and templates", () => {
    const clean = sanitiseEmailHtml(
      "<style>p{color:red}</style><script>1</script><template><p>t</p></template><p>kept</p>",
    );
    expect(clean).toBe("<p>kept</p>");
  });

  it("drops forms, frames, bases, refreshes, stylesheets and drawn vectors", () => {
    const clean = sanitiseEmailHtml(
      '<base href="//x"><meta http-equiv="refresh" content="0"><link rel="stylesheet" href="//x"><form action="//x"><input type="image" src="//x"><button>Go</button></form><iframe src="//x"></iframe><svg onload="alert(1)"><image href="//x"/></svg><p style="background:url(//x)" onclick="alert(1)">kept</p>',
    );
    expect(clean).toBe("Go<p>kept</p>");
  });

  it("gives the frame a policy that loads and submits nothing", () => {
    const html = frameDocument("<p>x</p>", LOOK);
    expect(html).toContain(
      "content=\"default-src 'none'; style-src-attr 'unsafe-inline'; form-action 'none'; base-uri 'none'\"",
    );
    expect(html).toContain('<meta name="color-scheme" content="dark">');
  });

  it("carries no nonce and no style element, only its own style attributes", () => {
    const html = frameDocument("<p>x</p>", LOOK);
    expect(html).not.toMatch(/nonce|<style/);
    expect(html).toContain(
      '<body style="margin:0;padding:0.85em 1em;font:14px / 22px &quot;Inter&quot;;color:rgb(0, 0, 0);overflow-wrap:anywhere">',
    );
  });

  it("spaces the email's own blocks and cells, and nothing written as text", () => {
    const clean = "<p>a</p><table><tbody><tr><td>b</td></tr></tbody></table>";
    const html = frameDocument(`${clean}&lt;p&gt;`, LOOK);
    expect(html).toContain('<p style="margin:0 0 0.85em">a</p>');
    expect(html).toContain('<table style="margin:0 0 0.85em">');
    expect(html).toContain('<td style="padding:0.25em 0.75em 0.25em 0">b</td>');
    expect(html).toContain("&lt;p&gt;</body>");
  });

  it("escapes the look, so it cannot close the attribute it is written in", () => {
    const html = frameDocument("", {
      ...LOOK,
      color: '"><script>1</script>',
      colorScheme: '"><script>2</script>',
    });
    expect(html).not.toContain("<script>");
  });
});
// Unit tests of the email sanitiser and the frame document: tags kept, attributes, links and media dropped, no nonce in the frame.
