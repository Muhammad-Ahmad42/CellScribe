import type { Membership } from "../schemas/workspace-access-schema";
import { membershipsFixtures } from "./memberships.fixtures";

const PHONES: Membership["devices"] = [
  { model: "Samsung Galaxy XCover7", last_synced_at: "2026-11-17T12:40:00Z" },
  { model: "Nokia XR21", last_synced_at: null },
];

const AZIZ_IN_NORTH = "019a8c70-1a2b-7c3d-8e4f-5a6b7c8d9e03";

function withPhones(rows: Membership[]): Membership[] {
  return rows.map((row) =>
    row.id === AZIZ_IN_NORTH ? { ...row, devices: PHONES } : row,
  );
}

function withUnknownRole(rows: Membership[]): Membership[] {
  return rows.map((row) =>
    row.id === AZIZ_IN_NORTH
      ? { ...row, role: { key: "network_auditor", label: "Network auditor" } }
      : row,
  );
}

export function variantRows(variant: string): Membership[] {
  const base = structuredClone(
    variant === "accessLong"
      ? membershipsFixtures.long
      : membershipsFixtures.sampleTelecom,
  );
  if (variant === "accessPhones") return withPhones(base);
  if (variant === "accessUnknownRole") return withUnknownRole(base);
  return base;
}
// Mock only: the memberships a variant starts from: the five, the long list, phones on one row, or a role the web never saw.
