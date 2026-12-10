import { asAppError } from "@/lib/errors/as-app-error";
import { failureOf } from "@/lib/errors/report-error";
import type { Resource } from "@/lib/store/resource";
import type { Runner } from "@/lib/store/resource-runner";
import type { Fetched } from "@/lib/store/resource-transitions";
import {
  asConflict,
  createIntentKeys,
  type IntentKeys,
  requestKey,
  type WriteOptions,
  type WriteOutcome,
  type WriteRequest,
} from "@/lib/store/write";

export type WriteCall<T> = (
  options: WriteOptions,
) => Promise<Fetched<T> | null>;

export interface Writer<T> {
  write(
    intent: string,
    call: WriteCall<T>,
    request?: WriteRequest,
  ): Promise<WriteOutcome<T>>;
}

interface WriteContext<T> {
  read: () => Resource<T>;
  runner: Runner<T>;
  keys: IntentKeys;
}

function settleAnswer<T>(
  runner: Runner<T>,
  fetched: Fetched<T> | null,
  epoch: number,
) {
  if (fetched) runner.apply(fetched, epoch);
  else if (epoch === runner.epoch()) void runner.refresh();
}

function versionFor<T>({ read }: WriteContext<T>, request: WriteRequest) {
  return request.version === undefined ? read().version : request.version;
}

async function perform<T>(
  context: WriteContext<T>,
  key: string,
  call: WriteCall<T>,
  request: WriteRequest,
): Promise<WriteOutcome<T>> {
  const { runner, keys } = context;
  const options = {
    idempotencyKey: keys.keyFor(key),
    ifMatch: versionFor(context, request),
  };
  const epoch = runner.epoch();
  try {
    const fetched = await call(options);
    keys.settle(key, null);
    settleAnswer(runner, fetched, epoch);
    return { ok: true, data: fetched?.data ?? null };
  } catch (error) {
    const failure = failureOf(asConflict(asAppError(error)));
    keys.settle(key, failure);
    return { ok: false, error: failure };
  }
}

export function createWriter<T>(
  read: () => Resource<T>,
  runner: Runner<T>,
  newKey: () => string,
): Writer<T> {
  const context = { read, runner, keys: createIntentKeys(newKey) };
  const pending = new Map<string, Promise<WriteOutcome<T>>>();
  return {
    write(intent, call, request = {}) {
      const key = requestKey(intent, request);
      const held = pending.get(key);
      if (held) return held;
      const running = perform(context, key, call, request).finally(() =>
        pending.delete(key),
      );
      pending.set(key, running);
      return running;
    },
  };
}
// Runs writes: one call per request, its key and If-Match (the version pinned, else the store's), 412 as conflict, the answer applied.
