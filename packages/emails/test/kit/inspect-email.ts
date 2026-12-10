import { JSDOM } from "jsdom";

export interface EmailParts {
  brandName: string | undefined;
  heading: string;
  facts: string[];
  hrefs: string[];
  imageSources: string[];
  scriptCount: number;
}

const clean = (text: string | null | undefined): string => (text ?? "").replace(/\s+/g, " ").trim();

function factLines(document: Document): string[] {
  return [...document.querySelectorAll("table[data-facts=true] tr")].map((row) => {
    const label = clean(row.querySelector("th")?.textContent);
    const value = clean(row.querySelector("td")?.textContent);
    return `${label}: ${value}`;
  });
}

export function inspectEmail(html: string): EmailParts {
  const { document } = new JSDOM(html).window;
  const brand = document.querySelector("[data-brand-name=true]");
  return {
    brandName: brand === null ? undefined : clean(brand.textContent),
    heading: clean(document.querySelector("h1")?.textContent),
    facts: factLines(document),
    hrefs: [...document.querySelectorAll("[href]")].map((element) => element.getAttribute("href") ?? ""),
    imageSources: [...document.querySelectorAll("img")].map((image) => image.getAttribute("src") ?? ""),
    scriptCount: document.querySelectorAll("script").length,
  };
}

export function normaliseText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
// Reads a rendered email's HTML into the parts the kit checks: brand, heading, facts, links, images and scripts.
