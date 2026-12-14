import type { RadioReading } from "../schemas/radio";
import type { FieldSession } from "../schemas/session";

export type PillState =
  | "recording"
  | "paused"
  | "noSignal"
  | "notRecording"
  | "stopped"
  | "saved"
  | "synced";

export function pillStateFor(
  session: FieldSession | null,
  reading: RadioReading | null,
): PillState {
  if (!session) return "notRecording";
  if (session.state === "recording" && reading && !reading.serving)
    return "noSignal";
  return session.state;
}
// Which state pill a session shows: not recording, recording, paused, no signal while recording, not saved, saved or synced.
