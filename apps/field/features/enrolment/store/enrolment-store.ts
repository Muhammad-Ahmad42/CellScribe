import { create } from "zustand";

import { defaultServer } from "@/lib/config/app-config";

import type { FieldConfig, ServerProblem } from "../schemas/field-config";

export type BannerKey =
  | "offline"
  | "unreachable"
  | "noBrowser"
  | "cancelled"
  | "refused"
  | "serviceDown"
  | "misconfigured"
  | "tookTooLong"
  | "otherPerson"
  | "rateLimited"
  | "signInTooOld"
  | "signInExpired"
  | "codeOffline"
  | "codeUnreachable"
  | "setupFailed";

export type EnrolmentBanner = { key: BannerKey; reference?: string | null };
export type FullStep = "noScreenLock" | "tooOld" | "notFieldEngineer" | null;
export type Busy =
  "checking" | "connecting" | "opening" | "enrolling" | "settingUp" | null;
export type CodeError = "empty" | "short" | "notAccepted" | null;
export type ServerError =
  ServerProblem | "notCellScribe" | "unreachable" | null;

export type EnrolmentState = {
  server: string;
  customServer: boolean;
  config: FieldConfig | null;
  connected: boolean;
  busy: Busy;
  banner: EnrolmentBanner | null;
  fullStep: FullStep;
  signedIn: { name: string; accessToken: string } | null;
  code: string;
  codeError: CodeError;
  serverError: ServerError;
  needsSignIn: boolean;
  waitSeconds: number | null;
  enrolled: { workspaceName: string; name: string } | null;
};

export const INITIAL_ENROLMENT: EnrolmentState = {
  server: defaultServer ?? "",
  customServer: false,
  config: null,
  connected: true,
  busy: null,
  banner: null,
  fullStep: null,
  signedIn: null,
  code: "",
  codeError: null,
  serverError: null,
  needsSignIn: false,
  waitSeconds: null,
  enrolled: null,
};

export const useEnrolmentStore = create<EnrolmentState>(
  () => INITIAL_ENROLMENT,
);

export const patchEnrolment = (patch: Partial<EnrolmentState>) =>
  useEnrolmentStore.setState(patch);
export const readEnrolment = () => useEnrolmentStore.getState();
export const resetEnrolment = () =>
  useEnrolmentStore.setState(INITIAL_ENROLMENT);
// K1's enrolment store: the server and its settings, the signed-in person, the code, the step's banner, and what is busy.
