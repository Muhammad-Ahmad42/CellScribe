import type { FieldConfig } from "../schemas/field-config";
import type { BrowserOutcome, DeviceEnrolled } from "../schemas/enrolment";

const saas: FieldConfig = {
  server_name: "CellScribe",
  issuer: "https://sign-in.example.com/realms/cellscribe",
  client_id: "cellscribe-field",
  min_app_version: "1.0.0",
};

export const fieldConfigFixtures = {
  saas,
  selfHosted: {
    ...saas,
    server_name: "North operator CellScribe",
    issuer: "https://cellscribe.operator.example/realms/cellscribe",
  },
  tooOld: { ...saas, min_app_version: "1.3.0" },
  notCellScribe: { hello: "world" },
};

export const serverFixtures = {
  saas: "https://api.example.com",
  selfHosted: "https://cellscribe.operator.example",
  notCellScribeHost: "https://not-cellscribe.example",
};

export const browserSignInFixtures = {
  hamza: {
    kind: "success",
    name: "Hamza Qureshi",
    accessToken: "fake-access-token-for-tests",
  },
  muhammad: {
    kind: "success",
    name: "Muhammad Aziz",
    accessToken: "fake-access-token-for-tests",
  },
  cancelled: { kind: "cancel" },
  accessDenied: { kind: "error", code: "access_denied" },
  serviceDown: { kind: "error", code: "temporarily_unavailable" },
  misconfigured: { kind: "error", code: "unauthorized_client" },
  codeExpired: { kind: "error", code: "invalid_grant" },
  noBrowser: { kind: "error", code: "no_browser" },
} satisfies Record<string, BrowserOutcome>;

export const deviceCodeFixtures = {
  valid: "FAKE-2026",
  notAccepted: "FAKE-0000",
  otherPerson: "FAKE-7777",
  malformed: "FAKE-12",
  pasted: " fake 2026 ",
};

export const enrolmentFixtures = {
  hamzaPixel8: {
    device_id: "019a9a30-1a2b-7c3d-8e4f-5a6b7c8d9e01",
    workspace: {
      id: "019a6f20-0c4d-7e2b-8a51-3b9d2e7c4f10",
      name: "North region",
    },
    user: { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a01", name: "Hamza Qureshi" },
  } satisfies DeviceEnrolled,
};
// K1's fixtures: the field settings of each server, the browser's outcomes, the fake codes and the enrolment answer.
