import { beforeEach, describe, expect, it, vi } from "vitest";

import { regulatorDeskReply } from "../mocks/approval-items";
import {
  renderApprovals,
  setApprovalControls,
  testHomeWords,
} from "../mocks/approvals-test-kit";
import { approvalsService } from "../services";
import { useWaitingDecisions } from "./use-waiting-decisions";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/north/approvals",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const KEY = { view: "waiting_for_you", type: null, limit: 50 } as const;

function Probe({ onResult }: { onResult: (value: unknown) => void }) {
  const decisions = useWaitingDecisions(testHomeWords, KEY);
  void decisions.approve(regulatorDeskReply).then(onResult);
  return null;
}

describe("E7 · decisions", () => {
  beforeEach(() => setApprovalControls());

  it("E7 never decides an external reply through approve, whoever calls it", async () => {
    const sent = vi.spyOn(approvalsService, "decide");
    const result = vi.fn();
    renderApprovals(<Probe onResult={result} />);
    await vi.waitFor(() => expect(result).toHaveBeenCalledWith(null));
    expect(sent).not.toHaveBeenCalled();
  });
});
// Unit test of E7's approve (P66 review N4): an external reply is refused in the hook itself, with no request sent.
