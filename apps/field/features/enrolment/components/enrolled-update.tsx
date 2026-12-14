import { useDeviceSession, useMinAppVersion } from "@/lib/session/hooks";

import { UpdateStep } from "./update-step";

export function EnrolledUpdate() {
  const session = useDeviceSession();
  const minVersion = useMinAppVersion() ?? session?.min_app_version ?? "";
  return <UpdateStep enrolled serverName={session?.workspace.name ?? "CellScribe"} minVersion={minVersion} />;
}
// The /update screen for an enrolled phone: the update step, with the line that its results stay on the phone.
