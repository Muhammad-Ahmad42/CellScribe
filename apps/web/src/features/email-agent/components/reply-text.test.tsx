import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TextBlock } from "../schemas/reply-schema";
import { ReplyText } from "./reply-text";

type Kind = "paragraph" | "list";

const block = (kind: Kind, text: string): TextBlock =>
  kind === "paragraph"
    ? { kind, segments: [{ text }] }
    : { kind, items: [[{ text }], [{ text: `${text} again` }]] };

function orders(length: number): Kind[][] {
  if (length === 0) return [[]];
  return orders(length - 1).flatMap((rest): Kind[][] => [
    ["paragraph", ...rest],
    ["list", ...rest],
  ]);
}

const every = [1, 2, 3, 4].flatMap(orders);

function show(kinds: readonly Kind[]) {
  const blocks = kinds.map((kind, index) => block(kind, `Block ${index}`));
  const { container } = render(
    <ReplyText
      blocks={blocks}
      figureName="{figure}, open its source"
      onFigure={vi.fn()}
    />,
  );
  return container;
}

describe("F5 ReplyText", () => {
  it.each(every.map((kinds) => [kinds.join(", "), kinds] as const))(
    "F5 renders every block of a reply in its order: %s",
    (_name, kinds) => {
      const container = show(kinds);
      const expected = kinds.flatMap((kind, index) =>
        kind === "list"
          ? [`Block ${index}`, `Block ${index} again`]
          : [`Block ${index}`],
      );
      const shown = [...container.querySelectorAll("p, li")].map(
        (each) => each.textContent,
      );
      expect(shown).toEqual(expected);
      expect(container.querySelectorAll("ul")).toHaveLength(
        kinds.filter((kind) => kind === "list").length,
      );
    },
  );

  it("F5 keeps a held figure out of the text", () => {
    render(
      <ReplyText
        blocks={[
          {
            kind: "list",
            items: [
              [
                { text: "Rate " },
                {
                  figure: {
                    text: "0.62%",
                    fact_id: "aggregate.A1",
                    check: "held",
                  },
                },
              ],
            ],
          },
        ]}
        figureName="{figure}, open its source"
        onFigure={vi.fn()}
      />,
    );
    expect(screen.queryByText("0.62%")).toBeNull();
  });
});
// Unit tests of the reply's text: every order of paragraphs and lists up to four blocks renders whole, and a held figure never shows.
