import { fillTemplate } from "@/lib/format";
import type { ToastInput } from "@/lib/toasts";

import type { HeldWrite } from "../store/quarantine-actions";
import type { QuarantineWords } from "./quarantine-words";

export type HeldOffer = {
  address: string;
  canRelease: boolean;
  openRun: (() => void) | null;
  release: () => void;
};

export function heldSuccess(
  words: QuarantineWords["toasts"],
  action: HeldWrite,
  offer: HeldOffer,
): ToastInput {
  const { address } = offer;
  if (action === "allow") {
    const message = fillTemplate(words.allowed, { address });
    if (!offer.canRelease) return { tone: "status", message };
    const act = { label: words.releaseThis, onAct: offer.release };
    return { tone: "status", message, action: act };
  }
  if (action === "delete") {
    return {
      tone: "status",
      message: fillTemplate(words.deleted, { address }),
    };
  }
  const message = fillTemplate(words.released, { address });
  if (!offer.openRun) return { tone: "status", message };
  return {
    tone: "status",
    message,
    action: { label: words.openRun, onAct: offer.openRun },
  };
}
// The toast of a done write (F7 §7): "Email released" with the email run, "Sender added" with "Release this email", "Email deleted".
