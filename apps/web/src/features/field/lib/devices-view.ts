import {
  dayDistance,
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { Device } from "../schemas/devices-schema";
import type { DevicesWords } from "./devices-words";

export interface DeviceView {
  device: Device;
  id: string;
  model: string;
  system: string;
  owner: string;
  lastSeen: string | null;
  silent: string | null;
  revokeName: string;
  canRevoke: boolean;
  reason: string | undefined;
}

export function lastSeenText(
  instant: string,
  clock: ZoneClock,
  words: DevicesWords["lastSeen"],
): string {
  const time = formatClock(instant, clock.zone);
  const near = dayDistance(instant, clock.now, clock.zone);
  if (near === "today") return fillTemplate(words.today, { time });
  if (near === "yesterday") return fillTemplate(words.yesterday, { time });
  const day = formatInstantDayWithYear(instant, clock.zone);
  return fillTemplate(words.other, { day, time });
}

export function deviceView(
  device: Device,
  clock: ZoneClock,
  words: DevicesWords,
): DeviceView {
  const owner = displayName(device.owner.name);
  const model = displayName(device.model);
  const { silent_days: days } = device;
  const silent =
    device.state === "silent" && days !== null
      ? pluralTemplate(words.state.silent, days)
      : null;
  return {
    device,
    id: device.id,
    model,
    system: `${device.os} · ${device.app_version}`,
    owner,
    lastSeen: device.last_seen_at
      ? lastSeenText(device.last_seen_at, clock, words.lastSeen)
      : null,
    silent,
    revokeName: fillTemplate(words.row.revokeName, { owner, model }),
    canRevoke: device.allowed_actions.includes("revoke"),
    reason: device.withheld_actions[0]?.reason,
  };
}
// J16's row as the screen shows it (J16 §4, §8): the device, owner, last seen in the zone, the silent pill and the revoke action.
