import type { ResourceStore, WriteOutcome } from "@/lib/store";

import type { Run } from "../schemas/run-schema";
import { runsService } from "../services";
import { staleOf } from "./stale-mark";

export type RunStore = ResourceStore<Run>;

type Command = "cancel" | "retry";

export function failureMark(run: Run | null): string | null {
  const failed = run?.steps.find(({ state }) => state === "failed");
  return failed ? `${failed.key} ${failed.finished_at ?? ""}` : null;
}

function command(
  store: RunStore,
  workspaceId: string,
  runId: string,
  act: Command,
): Promise<WriteOutcome<Run>> {
  const send = act === "cancel" ? runsService.cancelRun : runsService.retryRun;
  return store.getState().write(
    act,
    async (options) => {
      const { run } = await send(workspaceId, runId, options);
      return { data: run, stale: staleOf(run) };
    },
    {
      version:
        act === "retry" ? failureMark(store.getState().resource.data) : null,
    },
  );
}

export const cancelRun = (
  store: RunStore,
  workspaceId: string,
  runId: string,
) => command(store, workspaceId, runId, "cancel");

export const retryRun = (store: RunStore, workspaceId: string, runId: string) =>
  command(store, workspaceId, runId, "retry");
// E5's two writes (E5 §7): cancel and retry, one Idempotency-Key per press; a retry's key follows the failure it retries (security N5).
