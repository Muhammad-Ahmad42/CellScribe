export { sessionService } from "@/lib/session/services/session-service.mock";
export type {
  Me,
  MeOrganisation,
  MeWorkspace,
  SessionService,
  SessionSnapshot,
  SessionTimes,
} from "@/lib/session/services/session-service";
export { publicSettingsService } from "@/lib/session/services/public-settings-service.mock";
export type {
  PublicSettings,
  PublicSettingsService,
} from "@/lib/session/services/public-settings-service";
export { signInService } from "@/lib/session/services/sign-in-service.mock";
export {
  SIGN_IN_RESULTS,
  type SignInAnswer,
  type SignInCredentials,
  type SignInResult,
  type SignInService,
} from "@/lib/session/services/sign-in-service";
// Picks the session, public settings and sign-in services the build names (06 §7): mocks here, .http twins in a live build.
