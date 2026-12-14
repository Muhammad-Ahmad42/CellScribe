import { requireOptionalNativeModule } from "expo";
import { PermissionsAndroid, Platform } from "react-native";

import { toAppError } from "@/lib/http/problem";

import { radioReadingSchema } from "../schemas/radio";
import type { RadioListener } from "./telephony.mock";

type Subscription = { remove: () => void };

export type TelephonyModule = {
  isAvailable: () => boolean;
  start: (intervalMs: number) => void;
  stop: () => void;
  addListener: (
    event: "sample" | "failure",
    handler: (payload: unknown) => void,
  ) => Subscription;
};

export const RADIO_EVERY_MS = 1000;

const UNAVAILABLE = {
  type: "/problems/radio-unavailable",
  title: "Radio unavailable",
  status: 0,
};

const native = requireOptionalNativeModule<TelephonyModule>(
  "CellScribeTelephony",
);

export async function askRadioPermissions(): Promise<void> {
  if (Platform.OS !== "android") return;
  await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
  ]);
}

export function radioAvailableOn(module: TelephonyModule | null): boolean {
  return Platform.OS === "android" && module !== null && module.isAvailable();
}

export function subscribeRadioOn(
  module: TelephonyModule | null,
  listener: RadioListener,
  ask: () => Promise<void> = askRadioPermissions,
): () => void {
  if (!module || !radioAvailableOn(module)) {
    listener.onError(UNAVAILABLE);
    return () => undefined;
  }
  let open = true;
  const samples = module.addListener("sample", (payload) => {
    const parsed = radioReadingSchema.safeParse(payload);
    if (parsed.success) listener.onReading(parsed.data);
  });
  const failures = module.addListener("failure", (payload) =>
    listener.onError(toAppError(payload)),
  );
  void ask().finally(() => {
    if (open) module.start(RADIO_EVERY_MS);
  });
  return () => {
    open = false;
    module.stop();
    samples.remove();
    failures.remove();
  };
}

export const radioAvailable = (): boolean => radioAvailableOn(native);

export const subscribeRadio = (listener: RadioListener): (() => void) =>
  subscribeRadioOn(native, listener);
// The telephony module on the phone: asks for location and phone state, starts the Kotlin sampler, and parses each reading at the edge.
