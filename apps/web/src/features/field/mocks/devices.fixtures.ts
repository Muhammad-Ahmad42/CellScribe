import type {
  Device,
  DeviceMembers,
  DevicePage,
  DevicePerson,
} from "../schemas/devices-schema";

const ids = (n: number) =>
  `019a9a30-1a2b-7c3d-8e4f-5a6b7c8d9e${String(n).padStart(2, "0")}`;

export const PEOPLE: readonly DevicePerson[] = [
  { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a01", name: "Hamza Qureshi" },
  { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a02", name: "Sana Iqbal" },
  { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a03", name: "Omar Farooq" },
  { id: "019a6e91-3c4d-7e5f-8a6b-7c8d9e0f1a04", name: "Bilal Ahmed" },
];

const person = (index: number): DevicePerson =>
  PEOPLE[index % PEOPLE.length] ?? PEOPLE[0]!;

const active = {
  state: "active" as const,
  silent_days: null,
  allowed_actions: ["revoke" as const],
  withheld_actions: [],
};

type Seed = Pick<Device, "id" | "model" | "os" | "app_version" | "owner"> &
  Pick<Device, "enrolled_at" | "last_seen_at">;

const seeds: readonly Seed[] = [
  {
    id: ids(1),
    model: "Galaxy A54",
    os: "Android 14",
    app_version: "1.2.0",
    owner: person(3),
    enrolled_at: "2026-11-17T08:20:00Z",
    last_seen_at: null,
  },
  {
    id: ids(2),
    model: "Pixel 7a",
    os: "Android 13",
    app_version: "1.1.4",
    owner: person(2),
    enrolled_at: "2026-10-28T07:00:00Z",
    last_seen_at: "2026-11-16T18:10:00Z",
  },
  {
    id: ids(3),
    model: "Galaxy S23",
    os: "Android 14",
    app_version: "1.2.0",
    owner: person(1),
    enrolled_at: "2026-11-02T06:30:00Z",
    last_seen_at: "2026-11-17T09:10:00Z",
  },
  {
    id: ids(4),
    model: "Pixel 8",
    os: "Android 14",
    app_version: "1.2.0",
    owner: person(0),
    enrolled_at: "2026-11-10T06:15:00Z",
    last_seen_at: "2026-11-18T02:48:00Z",
  },
];

const withdrawn = (action: string, reason: string) => ({
  action,
  code: "missing_capability" as const,
  reason,
  required_roles: ["Workspace admin"],
});

export const withheldRevoke = withdrawn(
  "revoke",
  "Revoking a device needs the Workspace admin role.",
);

export const withheldIssue = withdrawn(
  "issue_code",
  "Issuing a code needs the Workspace admin role.",
);

const asDevice = (seed: Seed): Device => ({ ...seed, ...active });

const page = (
  data: Device[],
  silent: number,
  total = data.length,
): DevicePage => ({
  data,
  next_cursor: null,
  total,
  silent_count: silent,
  allowed_actions: ["issue_code"],
  withheld_actions: [],
});

const silentAt = (seed: Seed, days: number, seen: string): Device => ({
  ...seed,
  last_seen_at: seen,
  state: "silent",
  silent_days: days,
  allowed_actions: ["revoke"],
  withheld_actions: [],
});

const sample = seeds.map(asDevice);

export const devicesSample: DevicePage = page(sample, 0);

export const devicesEmpty: DevicePage = page([], 0);

export const devicesSilent: DevicePage = page(
  [
    silentAt(seeds[1]!, 5, "2026-11-13T06:00:00Z"),
    silentAt(seeds[2]!, 3, "2026-11-15T05:00:00Z"),
    asDevice(seeds[0]!),
    asDevice(seeds[3]!),
  ],
  2,
);

const MODELS = ["Pixel 8", "Galaxy S23", "Pixel 7a", "Galaxy A54", "Xperia 5"];

const longDevice = (index: number): Device => ({
  id: ids(10 + index),
  model: MODELS[index % MODELS.length] ?? "Pixel 8",
  os: index % 3 === 0 ? "Android 13" : "Android 14",
  app_version: index % 4 === 0 ? "1.1.4" : "1.2.0",
  owner: person(index),
  enrolled_at: "2026-10-20T06:00:00Z",
  last_seen_at: new Date(Date.UTC(2026, 10, 1, 6, index * 12))
    .toISOString()
    .replace(".000", ""),
  ...active,
});

export const devicesLong: readonly Device[] = Array.from(
  { length: 60 },
  (_, index) => longDevice(index),
);

export const devicesMembers: DeviceMembers = {
  data: [...PEOPLE],
  truncated: false,
};

export const devicesNoMembers: DeviceMembers = { data: [], truncated: false };

export const newCodeOnce = "K7Q2-M9XD";
// Mock only: J16's devices (J16 §6): the sample, the silent and the empty page, 60 for paging, the owner choices and a fake code.
