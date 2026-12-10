interface TextBuilder {
  addInline(text: string): void;
  addLiteral(text: string): void;
  addLineBreak(): void;
  openBlock(options: { leadingLineBreaks: number }): void;
  closeBlock(options: { trailingLineBreaks: number }): void;
}

interface TextElement {
  name?: string;
  attribs?: Record<string, string>;
  children?: readonly TextElement[];
}

type Walk = (nodes: unknown, builder: TextBuilder) => void;

const singleLine = { leadingLineBreaks: 1, trailingLineBreaks: 1 };
const LINE_INDENT = "   ";

const childrenNamed = (element: TextElement, name: string): readonly TextElement[] => (element.children ?? []).filter((child) => child.name === name);

export const plainTextOptions = {
  formatters: {
    factLabel(element: TextElement, walk: Walk, builder: TextBuilder): void {
      walk(element.children, builder);
      builder.addInline(": ");
    },
    preferencesLink(element: TextElement, walk: Walk, builder: TextBuilder): void {
      walk(element.children, builder);
      builder.addInline(`: ${element.attribs?.href ?? ""}`);
    },
    rankedList(element: TextElement, walk: Walk, builder: TextBuilder): void {
      builder.openBlock({ leadingLineBreaks: 1 });
      childrenNamed(element, "li").forEach((item, index) => {
        childrenNamed(item, "p").forEach((line, lineIndex) => {
          if (index > 0 || lineIndex > 0) builder.addLineBreak();
          builder.addLiteral(lineIndex === 0 ? `${index + 1}. ` : LINE_INDENT);
          walk(line.children, builder);
        });
      });
      builder.closeBlock({ trailingLineBreaks: 1 });
    },
  },
  selectors: [
    { selector: "h1", format: "heading", options: { uppercase: false, leadingLineBreaks: 2, trailingLineBreaks: 2 } },
    { selector: "h2", format: "heading", options: { uppercase: false, ...singleLine } },
    { selector: "a[data-text-label=true]", format: "anchor", options: { ignoreHref: true } },
    { selector: "a[data-text-prefs=true]", format: "preferencesLink" },
    { selector: "[data-text-skip=true]", format: "skip" },
    { selector: "[data-text-line=true]", format: "block", options: singleLine },
    { selector: "hr", format: "skip" },
    { selector: "ol", format: "rankedList" },
    { selector: "table[data-facts=true]", format: "block", options: { leadingLineBreaks: 2, trailingLineBreaks: 1 } },
    { selector: "table[data-text-block=true]", format: "block", options: { leadingLineBreaks: 2, trailingLineBreaks: 2 } },
    { selector: "tr[data-fact=row]", format: "block", options: singleLine },
    { selector: "th[data-fact=label]", format: "factLabel" },
    { selector: "td[data-fact=value]", format: "inline" },
  ],
};
// Plain-text rules: headings keep their case, footer lines single-spaced, facts as "Label: value", ranked lists, the preferences link.
