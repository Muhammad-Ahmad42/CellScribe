import { appError } from "@/lib/errors/as-app-error";

const WRITE_ONLY = ["client_secret", "secret"];

interface Kept<T> {
  request: string;
  answer: T;
}

export interface MockIdempotency<T> {
  run(key: string, request: unknown, produce: () => T): T;
  reset(): void;
}

export function createMockIdempotency<T>(): MockIdempotency<T> {
  const kept = new Map<string, Kept<T>>();
  return {
    run(key, body, produce) {
      const request = JSON.stringify(body, (name, value: unknown) =>
        WRITE_ONLY.includes(name) && typeof value === "string"
          ? "write-only"
          : value,
      );
      const held = kept.get(key);
      if (held && held.request !== request) {
        throw appError("validation", {
          status: 422,
          title: "Idempotency-Key reused with another body",
        });
      }
      if (held) return structuredClone(held.answer);
      const answer = produce();
      kept.set(key, { request, answer: structuredClone(answer) });
      return answer;
    },
    reset: () => kept.clear(),
  };
}
// Mock only: an Idempotency-Key as the API keeps it (07 §7): a replay gets the first answer, the same key with another body gets 422.
