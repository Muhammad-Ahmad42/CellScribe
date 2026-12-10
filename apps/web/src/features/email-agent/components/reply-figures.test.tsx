import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { regulatorDesk } from "../mocks/reply-regulator";
import { renderReply, setReplyControls } from "../mocks/reply-test-kit";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/email-agent/replies/x",
  useParams: () => ({ workspaceId: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };

const inText = regulatorDesk.draft.body
  .flatMap((block) =>
    block.kind === "list" ? block.items.flat() : block.segments,
  )
  .flatMap((segment) => ("figure" in segment ? [segment.figure] : []));

const inAside = regulatorDesk.figures.flatMap(({ sources }) => sources);

async function opened() {
  const urls: string[] = [];
  renderReply({ onUrlUpdate: ({ queryString }) => urls.push(queryString) });
  await screen.findByRole("heading", { level: 1 }, WAIT);
  return urls;
}

describe("F5 opens each figure's source rows", () => {
  beforeEach(() => setReplyControls());

  it(`from the text: all ${inText.length} figures set their own fact`, async () => {
    const urls = await opened();
    const user = userEvent.setup();
    expect(inText).toHaveLength(6);
    for (const { text, fact_id } of inText) {
      await user.click(
        screen.getByRole("button", { name: `${text}, open its source` }),
      );
      await vi.waitFor(
        () => expect(urls.at(-1)).toBe(`?figure=${fact_id}`),
        WAIT,
      );
    }
  });

  it(`from the aside: all ${inAside.length} source lines set their own fact`, async () => {
    const urls = await opened();
    const user = userEvent.setup();
    const buttons = screen.getAllByRole("button", {
      name: /^Open the source rows: /,
    });
    expect(buttons).toHaveLength(inAside.length);
    for (const [index, { fact_id, label }] of inAside.entries()) {
      const button = buttons[index];
      expect(button).toHaveAccessibleName(`Open the source rows: ${label}`);
      if (button) await user.click(button);
      await vi.waitFor(
        () => expect(urls.at(-1)).toBe(`?figure=${fact_id}`),
        WAIT,
      );
    }
  });
});
// Unit tests of F5's figures (F5 AC6, the part before O5): every figure in the text and every source line sets ?figure= to its own fact.
