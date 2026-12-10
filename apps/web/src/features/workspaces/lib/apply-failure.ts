import type { WriteFailure } from "./write-failure";

export interface Banner {
  tone: "critical" | "warning";
  message: string;
}

export interface FailureSinks<Field extends string> {
  banner(banner: Banner): void;
  toast(message: string): void;
  field(pointer: string, message: string): Field | null;
  focus(field: Field): void;
}

export function applyFailure<Field extends string>(
  failure: WriteFailure,
  sinks: FailureSinks<Field>,
): void {
  if (failure.to === "toast") return sinks.toast(failure.message);
  if (failure.to === "banner") {
    return sinks.banner({ tone: failure.tone, message: failure.message });
  }
  const placed = Object.entries(failure.fields).flatMap(
    ([pointer, message]) => {
      const field = sinks.field(pointer, message);
      return field ? [field] : [];
    },
  );
  if (placed[0]) return sinks.focus(placed[0]);
  sinks.banner({ tone: "critical", message: failure.otherwise });
}
// Puts a failure where B2 and B3 show it: the banner slot, a toast, or under the fields it names; the banner when it names none of them.
