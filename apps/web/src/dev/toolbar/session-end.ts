import { getMockControls, setMockControls } from "@/lib/mock/controls";
import { WARNING_SECONDS } from "@/lib/session";

export function endingSoonSeconds(current: number | null): number {
  return current === WARNING_SECONDS ? WARNING_SECONDS - 1 : WARNING_SECONDS;
}

export function bringSessionEndClose() {
  const current = getMockControls().sessionEndsInSeconds;
  setMockControls({ sessionEndsInSeconds: endingSoonSeconds(current) });
}

export function endSessionNow() {
  setMockControls({ sessionEndsInSeconds: 0 });
}
// The toolbar's session actions (06 §13): bring the end inside O14's warning, alternating so a second press applies again, or end now.
