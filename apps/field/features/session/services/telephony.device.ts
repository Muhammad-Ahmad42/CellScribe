import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { toAppError } from "@/lib/http/problem";

import { radioReadingSchema } from "../schemas/radio";
import type { RadioListener } from "./telephony.mock";

type Subscription = { remove: () => void };

type TelephonyModule = {
  start: (intervalMs: number) => void;
  stop: () => void;
  addListener: (
    event: "sample" | "failure",
    handler: (payload: unknown) => void,
  ) => Subscription;
};

const telephony = requireOptionalNativeModule<TelephonyModule>(
  "CellScribeTelephony",
);

export function radioAvailable(): boolean {
  return Platform.OS === "android" && telephony !== null;
}

export function subscribeRadio(listener: RadioListener): () => void {
  if (!telephony) {
    listener.onError({
      type: "/problems/radio-unavailable",
      title: "Radio unavailable",
      status: 0,
    });
    return () => undefined;
  }
  const samples = telephony.addListener("sample", (payload) => {
    const parsed = radioReadingSchema.safeParse(payload);
    if (parsed.success) listener.onReading(parsed.data);
  });
  const failures = telephony.addListener("failure", (payload) =>
    listener.onError(toAppError(payload)),
  );
  telephony.start(1000);
  return () => {
    telephony.stop();
    samples.remove();
    failures.remove();
  };
}
// The telephony module on the phone: the future Kotlin module's start, stop and sample events, each reading parsed at the edge.
