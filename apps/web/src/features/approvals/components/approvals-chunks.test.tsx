import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NORTH } from "@/lib/session/mocks/mock-directory";

import {
  meFor,
  renderApprovals,
  setApprovalControls,
  testAccess,
  testHomeWords,
  testReject,
  testWords,
} from "../mocks/approvals-test-kit";
import { ApprovalsScreen } from "./approvals-screen-chunk";
import { WaitingForYouCard } from "./waiting-for-you-card-chunk";

const code = vi.hoisted(() => ({ fails: false, asked: 0 }));

function arrive<T>(part: T): T {
  code.asked += 1;
  if (code.fails) throw new Error("the chunk did not load");
  return part;
}

vi.mock("./approvals-screen", () => ({
  get ApprovalsScreen() {
    return arrive(() => <p>the screen</p>);
  },
}));

vi.mock("./waiting-for-you-card", () => ({
  get WaitingForYouCard() {
    return arrive(() => <p>the card</p>);
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const WAIT = { timeout: 4000 };
const NETWORK = "The connection dropped. Nothing was lost.";

const card = <WaitingForYouCard workspaceId={NORTH.id} words={testHomeWords} />;
const page = (
  <ApprovalsScreen words={testWords} access={testAccess} reject={testReject} />
);

const retry = async () =>
  userEvent
    .setup()
    .click(await screen.findByRole("button", { name: "Retry" }, WAIT));

describe("a part whose code does not arrive fails alone", () => {
  beforeEach(() => {
    code.fails = true;
    code.asked = 0;
    setApprovalControls();
  });

  it("E7 keeps its title while the code arrives, says it can't load, and Retry asks again", async () => {
    renderApprovals(page);
    expect(
      screen.getByRole("heading", { level: 1, name: "Approvals" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Loading approvals")).toBeInTheDocument();
    expect(
      await screen.findByText("Couldn't load approvals", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText(NETWORK)).toBeInTheDocument();
    code.fails = false;
    await retry();
    expect(await screen.findByText("the screen", {}, WAIT)).toBeInTheDocument();
  });

  it("D1's card says it can't load beside the rest of the page, and Retry asks again", async () => {
    renderApprovals(
      <>
        {card}
        <p>the rest of the page</p>
      </>,
    );
    expect(
      await screen.findByText("Couldn't load your approvals", {}, WAIT),
    ).toBeInTheDocument();
    expect(screen.getByText("the rest of the page")).toBeInTheDocument();
    code.fails = false;
    await retry();
    expect(await screen.findByText("the card", {}, WAIT)).toBeInTheDocument();
  });

  it("D1's card takes no place and asks for no code without approvals.read", async () => {
    const controls = { rolePreset: "field_engineer" };
    setApprovalControls(controls);
    const { container } = renderApprovals(card, { me: meFor(controls) });
    await new Promise((done) => setTimeout(done, 300));
    expect(container.querySelector("section, [aria-busy]")).toBeNull();
    expect(code.asked).toBe(0);
  });
});
// Unit tests of E7's screen and D1's card as chunks (P147): E7's placeholder, a failure of that part alone, Retry, and no needless load.
