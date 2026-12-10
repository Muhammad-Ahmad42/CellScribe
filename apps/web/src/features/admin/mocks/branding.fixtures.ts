import { appError } from "@/lib/errors";
import { MEMBER, NORTH } from "@/lib/session/mocks/mock-directory";

import type { Branding } from "../schemas/branding-schema";

const TRACE = "6d3b9f1a2c4e4b7d8a0c2e4f6b8d1a3c";

export const BRANDING_LOGO_URL = `/v1/workspaces/${NORTH.id}/branding/logo?version=4`;

const withLogo: Branding = {
  display_name: "Sample Telecom",
  logo_url: BRANDING_LOGO_URL,
  logo: {
    file_name: "sample-telecom.png",
    media_type: "image/png",
    width_px: 320,
    height_px: 80,
    size_bytes: 104858,
    uploaded_at: "2026-11-18T04:30:00Z",
    uploaded_by: { id: MEMBER.id, name: MEMBER.display_name },
  },
  version: 4,
  allowed_actions: ["edit"],
  withheld_actions: [],
};

const nameOnly: Branding = {
  ...withLogo,
  logo_url: null,
  logo: null,
  version: 3,
};

export const brandingFixtures = {
  withLogo,
  nameOnly,
  logoRefused: appError("validation", {
    status: 415,
    type: "/problems/unsupported-file-type",
    title: "The file type is not allowed",
    traceId: TRACE,
    fields: { logo: ["Use a PNG or JPEG file."] },
  }),
  changed: appError("conflict", {
    status: 412,
    type: "/problems/content-changed",
    title: "The branding changed since you opened it",
    traceId: TRACE,
  }),
};
// J20's fixtures (J20 §6): Sample Telecom with its 320 × 80 placeholder logo or the name alone, the 415 on the logo and the 412.
