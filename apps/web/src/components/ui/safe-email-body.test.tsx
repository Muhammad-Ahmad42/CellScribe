import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { sanitiseEmailHtml } from "@/lib/email-html";

import { SafeEmailBody } from "./safe-email-body";

vi.mock("@/lib/email-html", { spy: true });

const UNSAFE = [
  "<p>Please send the <strong>weekly</strong> figures.</p>",
  "<script>window.parent.alert(1)</script>",
  '<img src="https://tracker.example/pixel.gif" onerror="alert(2)">',
  '<a href="https://phish.example/login" onclick="alert(3)">Sign in here</a>',
  '<p style="color:red" onmouseover="alert(4)">Styled</p>',
  '<form action="https://evil.example"><input name="password"></form>',
  '<iframe src="https://evil.example"></iframe>',
  '<svg onload="alert(5)"><circle r="4"></circle></svg>',
].join("");

const FAILED = "Couldn't show this email.";

function shown(format: "html" | "text", content: string) {
  return render(
    <SafeEmailBody
      body={{ format, content }}
      title="The email"
      failedLine={FAILED}
    />,
  );
}

async function frameDocument() {
  const frame = await screen.findByTitle("The email");
  return { frame, html: frame.getAttribute("srcdoc") ?? "" };
}

describe("SafeEmailBody (06 §16; P131)", () => {
  it("shows a text body as text, each paragraph apart, nothing parsed", () => {
    const content = "Hello <script>alert(1)</script>\n\nSecond paragraph";
    const { container } = shown("text", content);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(screen.getByText(/Hello <script>/)).toBeInTheDocument();
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("F5 sanitises the incoming email before display: no script, handler, remote image or active link", async () => {
    shown("html", UNSAFE);
    const { html } = await frameDocument();
    const body = html.slice(html.indexOf("<body"));
    expect(body).toContain("<strong>weekly</strong>");
    expect(body).toContain("Sign in here");
    expect(body.match(/style="[^"]*"/g)?.slice(1)).toEqual([
      'style="margin:0 0 0.85em"',
      'style="margin:0 0 0.85em"',
    ]);
    for (const banned of [
      "<script",
      "<img",
      "<a ",
      "href",
      "onerror",
      "onclick",
      "onmouseover",
      "onload",
      "color:red",
      "<form",
      "<input",
      "<iframe",
      "<svg",
      "tracker.example",
      "phish.example",
    ]) {
      expect(body).not.toContain(banned);
    }
  });

  it("frames the HTML with no permission, no nonce and a policy that loads and submits nothing", async () => {
    const script = document.createElement("script");
    script.nonce = "page-nonce";
    document.head.append(script);
    shown("html", "<p>Hi</p>");
    const { frame, html } = await frameDocument();
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(html).toContain("default-src 'none'");
    expect(html).toContain("form-action 'none'; base-uri 'none'");
    expect(html).not.toContain("img-src");
    expect(html).not.toContain("nonce");
    script.remove();
  });

  it("says so, with no frame, when the email can't be made safe to show", async () => {
    vi.mocked(sanitiseEmailHtml).mockImplementationOnce(() => {
      throw new Error("the sanitiser did not load");
    });
    const { container } = shown("html", "<p>Hi</p>");
    expect(await screen.findByRole("alert")).toHaveTextContent(FAILED);
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("takes the frame out of the tab order when asked, so a focus trap around it cannot be caught in it", async () => {
    const { rerender } = shown("html", "<p>Hello</p>");
    expect((await screen.findByTitle("The email")).tabIndex).toBe(0);
    rerender(
      <SafeEmailBody
        body={{ format: "html", content: "<p>Hello</p>" }}
        title="The email"
        failedLine={FAILED}
        tabbable={false}
      />,
    );
    expect((await screen.findByTitle("The email")).tabIndex).toBe(-1);
  });
});
// Unit tests of SafeEmailBody: text stays text; HTML loses everything active and sits in a bare sandbox; a failure says so.
