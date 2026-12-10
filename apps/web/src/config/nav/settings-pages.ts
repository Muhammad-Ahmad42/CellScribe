import { inWorkspace } from "./nav-builders";
import type { EntryCapability, PageSpec } from "./nav-types";

type Extra = Parameters<typeof inWorkspace>[3];

const setting = (
  path: `/${string}`,
  order: number,
  capability: EntryCapability,
  extra: Extra = {},
) =>
  inWorkspace(`/settings${path}`, "settings", capability, {
    settings: { group: "workspace", order },
    ...extra,
  });

const underSetup = { crumbs: ["setup.checklist"] } as const;

export const SETTINGS_PAGES = {
  "setup.checklist": inWorkspace("/setup", "settings", "settings.manage"),
  "setup.invitations": inWorkspace(
    "/setup/invitations",
    "settings",
    "users.manage",
    underSetup,
  ),
  "setup.complete": inWorkspace(
    "/setup/complete",
    "settings",
    "settings.manage",
    underSetup,
  ),
  "settings.general": setting("/general", 1, "settings.read", {
    rail: { group: "foot", order: 1, icon: "sliders-horizontal" },
  }),
  "settings.dataSources": setting("/data-sources", 2, "sources.read", {
    query: ["from"],
  }),
  "settings.fileFormats": setting("/file-formats", 3, "sources.read", {
    query: ["source", "show", "from"],
  }),
  "settings.sites": setting("/sites", 4, "cells.read", {
    flag: "sites_and_cells",
    query: ["q", "rat", "region", "cluster", "cell"],
  }),
  "settings.emailAgent": setting("/email-agent", 5, "agent_settings.read", {
    query: ["tab"],
  }),
  "settings.recipientLists": setting(
    "/recipient-lists",
    6,
    "recipient_lists.read",
    { query: ["change", "list", "from"] },
  ),
  "settings.schedules": setting("/schedules", 7, "schedules.read", {
    query: ["tab", "from"],
  }),
  "settings.actionLibrary": setting(
    "/action-library",
    8,
    "library_actions.read",
    { query: ["family", "retired", "from"] },
  ),
  "settings.auditLog": setting("/audit-log", 9, "audit.read", {
    query: ["actor", "kind", "since", "until", "event"],
  }),
  "settings.integrations": setting("/integrations", 10, "integrations.read", {
    flag: "integrations",
  }),
  "settings.devices": setting("/devices", 11, "devices.read", {
    flag: "field",
  }),
  "settings.branding": setting("/branding", 12, "branding.read"),
  "settings.serviceHealth": setting(
    "/service-health",
    13,
    "service_health.read",
  ),
} satisfies Record<string, PageSpec>;
// The workspace setup and settings pages of 06b B and J: B5 to B7, then J6 to J16, J20 and J21 in the settings menu's order (C1 §4.4).
