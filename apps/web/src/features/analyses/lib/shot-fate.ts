import type { RowState } from "../store/upload-rows";
import { RIM_AT } from "./shot-path";

export type BallPhase =
  "rest" | "refuse" | "fly" | "score" | "bounce" | "fall" | "drop";

const PHASES: Record<RowState["kind"], BallPhase> = {
  ready: "rest",
  refused: "refuse",
  uploading: "fly",
  received: "score",
  duplicate: "bounce",
  broken: "fall",
};

export const ballPhase = (state: RowState): BallPhase => PHASES[state.kind];

export function ballTarget(state: RowState): number | null {
  switch (state.kind) {
    case "uploading":
      return (RIM_AT * state.percent) / 100;
    case "received":
      return 1;
    case "duplicate":
      return RIM_AT;
    case "broken":
      return null;
    default:
      return 0;
  }
}

export const fileExtension = (name: string): string =>
  (name.split(".").pop() ?? "").toUpperCase();
// Turns a row's state into the ball's phase and where on the arc it should be.
