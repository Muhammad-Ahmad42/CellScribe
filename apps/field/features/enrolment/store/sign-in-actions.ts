import {
  appVersion,
  defaultServer,
  isVersionBelow,
} from "@/lib/config/app-config";
import { OFFLINE_TYPE, toAppError, traceReference } from "@/lib/http/problem";

import { normaliseServer } from "../schemas/field-config";
import type { BrowserOutcome } from "../schemas/enrolment";
import { browserSignIn, fieldConfigService, phoneService } from "../services";
import {
  patchEnrolment,
  readEnrolment,
  type BannerKey,
} from "./enrolment-store";

const MISCONFIGURED = [
  "invalid_request",
  "unauthorized_client",
  "invalid_scope",
  "unsupported_response_type",
  "invalid_client",
  "state_mismatch",
];

function bannerForError(code: string): BannerKey {
  if (code === "access_denied") return "refused";
  if (code === "invalid_grant") return "tookTooLong";
  if (code === "no_browser") return "noBrowser";
  return MISCONFIGURED.includes(code) ? "misconfigured" : "serviceDown";
}

export async function readServer(): Promise<void> {
  const phone = await phoneService.readPhone();
  if (!phone.is_connected)
    return patchEnrolment({ connected: false, banner: { key: "offline" } });
  patchEnrolment({ connected: true, busy: "checking", banner: null });
  try {
    const config = await fieldConfigService.readFieldConfig(
      readEnrolment().server,
    );
    const tooOld = isVersionBelow(appVersion, config.min_app_version);
    patchEnrolment({ config, busy: null, fullStep: tooOld ? "tooOld" : null });
  } catch (error) {
    const problem = toAppError(error);
    const key = problem.type === OFFLINE_TYPE ? "offline" : "unreachable";
    patchEnrolment({
      busy: null,
      connected: key !== "offline",
      banner: { key, reference: traceReference(problem) },
    });
  }
}

export async function connect(typed: string): Promise<boolean> {
  const result = normaliseServer(typed);
  if ("problem" in result)
    return (patchEnrolment({ serverError: result.problem }), false);
  patchEnrolment({ busy: "connecting", serverError: null });
  try {
    const config = await fieldConfigService.readFieldConfig(result.address);
    patchEnrolment({
      server: result.address,
      customServer: true,
      config,
      busy: null,
      banner: null,
    });
    return true;
  } catch (error) {
    const notFound = toAppError(error).status === 404;
    patchEnrolment({
      busy: null,
      serverError: notFound ? "notCellScribe" : "unreachable",
    });
    return false;
  }
}

export async function resetToDefaultServer(): Promise<void> {
  patchEnrolment({
    server: defaultServer ?? "",
    customServer: false,
    serverError: null,
  });
  await readServer();
}

async function checkPhone(offlineKey: BannerKey): Promise<boolean> {
  const phone = await phoneService.readPhone();
  if (phone.screen_lock === "none")
    return (patchEnrolment({ fullStep: "noScreenLock" }), false);
  if (!phone.is_connected)
    return (
      patchEnrolment({ connected: false, banner: { key: offlineKey } }),
      false
    );
  patchEnrolment({ fullStep: null, connected: true });
  return true;
}

function applyOutcome(outcome: BrowserOutcome): boolean {
  if (outcome.kind === "success") {
    patchEnrolment({
      busy: null,
      banner: null,
      needsSignIn: false,
      signedIn: { name: outcome.name, accessToken: outcome.accessToken },
    });
    return true;
  }
  const banner =
    outcome.kind === "cancel"
      ? { key: "cancelled" as const }
      : { key: bannerForError(outcome.code), reference: outcome.code };
  patchEnrolment({ busy: null, banner });
  return false;
}

export async function signIn(): Promise<boolean> {
  if (!(await checkPhone("offline"))) return false;
  const config = readEnrolment().config;
  if (!config) return (await readServer(), false);
  patchEnrolment({ busy: "opening", banner: null, signedIn: null });
  try {
    return applyOutcome(await browserSignIn.signInWithBrowser(config));
  } catch (error) {
    patchEnrolment({
      busy: null,
      banner: {
        key: "unreachable",
        reference: traceReference(toAppError(error)),
      },
    });
    return false;
  }
}

export async function checkScreenLock(): Promise<boolean> {
  return checkPhone("offline");
}

export { checkPhone };
// K1's sign-in actions: read the server's field settings, use another server, check the phone, and sign in through the browser.
