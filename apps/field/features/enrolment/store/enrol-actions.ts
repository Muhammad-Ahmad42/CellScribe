import { appVersion } from "@/lib/config/app-config";
import {
  OFFLINE_TYPE,
  toAppError,
  traceReference,
  type AppError,
} from "@/lib/http/problem";
import { useSessionStore } from "@/lib/session/session-store";

import { codeProblem, groupCode } from "../schemas/code";
import type { DeviceEnrolled } from "../schemas/enrolment";
import { enrolmentService, phoneService, phoneSetup } from "../services";
import {
  patchEnrolment,
  readEnrolment,
  type EnrolmentState,
} from "./enrolment-store";
import { checkPhone } from "./sign-in-actions";

let attempt: { code: string; token: string; key: string } | null = null;

function stateForProblem(problem: AppError): Partial<EnrolmentState> {
  const reference = traceReference(problem);
  switch (problem.type) {
    case "/problems/device-code-invalid":
      return { codeError: "notAccepted" };
    case "/problems/device-code-other-person":
      return { banner: { key: "otherPerson" } };
    case "/problems/enrol-not-allowed":
      return { fullStep: "notFieldEngineer" };
    case "/problems/rate-limited":
      return {
        banner: { key: "rateLimited" },
        waitSeconds: problem.retry_after ?? 60,
      };
    case "/problems/sign-in-too-old":
      return { banner: { key: "signInTooOld" }, needsSignIn: true };
    case "/problems/sign-in-expired":
    case "/problems/unauthenticated":
      return { banner: { key: "signInExpired" }, needsSignIn: true };
    case OFFLINE_TYPE:
      return { banner: { key: "codeOffline" } };
    default:
      return { banner: { key: "codeUnreachable", reference } };
  }
}

async function attemptFor(code: string) {
  if (attempt?.code !== code)
    attempt = {
      code,
      token: await phoneSetup.makeDeviceToken(),
      key: await phoneSetup.makeIdempotencyKey(),
    };
  return attempt;
}

async function setUpPhone(
  enrolled: DeviceEnrolled,
  token: string,
): Promise<boolean> {
  patchEnrolment({ busy: "settingUp", banner: null });
  try {
    await phoneSetup
      .createEncryptedStore()
      .catch(() => phoneSetup.createEncryptedStore());
  } catch {
    patchEnrolment({ busy: null, banner: { key: "setupFailed" } });
    return false;
  }
  const session = useSessionStore.getState();
  await session.saveEnrolment({
    server: readEnrolment().server,
    deviceToken: token,
    session: deviceSessionFrom(enrolled),
  });
  await session.refresh();
  patchEnrolment({
    busy: null,
    signedIn: null,
    enrolled: {
      workspaceName: enrolled.workspace.name,
      name: enrolled.user.name,
    },
  });
  return true;
}

function deviceSessionFrom(enrolled: DeviceEnrolled) {
  const zone = useSessionStore.getState().session?.workspace.zone ?? "UTC";
  return {
    device_id: enrolled.device_id,
    person: {
      id: enrolled.user.id,
      name: enrolled.user.name,
      role: "field_engineer",
    },
    workspace: {
      id: enrolled.workspace.id,
      name: enrolled.workspace.name,
      zone,
    },
    device_name: "",
    capabilities: [],
    flags: ["field"],
    min_app_version: "0.0.0",
    server_time: new Date().toISOString(),
  };
}

let lastEnrolled: DeviceEnrolled | null = null;

export async function enrol(typed: string): Promise<boolean> {
  const problem = codeProblem(typed);
  patchEnrolment({ code: groupCode(typed), codeError: problem, banner: null });
  if (problem || !(await checkPhone("codeOffline"))) return false;
  const signedIn = readEnrolment().signedIn;
  if (!signedIn) return (patchEnrolment({ needsSignIn: true }), false);
  const phone = await phoneService.readPhone();
  const current = await attemptFor(groupCode(typed));
  patchEnrolment({ busy: "enrolling" });
  try {
    const body = {
      code: current.code,
      device_token: current.token,
      model: phone.model,
      os_version: phone.os_version,
      app_version: appVersion,
      platform: phone.platform,
    };
    lastEnrolled = await enrolmentService.enrolDevice({
      server: readEnrolment().server,
      body,
      accessToken: signedIn.accessToken,
      idempotencyKey: current.key,
    });
  } catch (error) {
    patchEnrolment({ busy: null, ...stateForProblem(toAppError(error)) });
    return false;
  }
  return setUpPhone(lastEnrolled, current.token);
}

export async function retrySetUp(): Promise<boolean> {
  return lastEnrolled && attempt
    ? setUpPhone(lastEnrolled, attempt.token)
    : false;
}

export function forgetAccount(): void {
  patchEnrolment({
    signedIn: null,
    banner: null,
    fullStep: null,
    needsSignIn: false,
  });
}
// K1's enrolment actions: check the code, POST /v1/devices once per code with one key, map its refusals, and set up the phone.
