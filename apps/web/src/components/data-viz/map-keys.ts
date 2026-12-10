import type { KeyboardEvent } from "react";

import type { MapController } from "./map-types";

export function handleMapKey(
  event: KeyboardEvent<HTMLElement>,
  controller: MapController | null,
) {
  if (!controller || event.target !== event.currentTarget) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const commands: Record<string, () => void> = {
    ArrowUp: () => controller.pan("north"),
    ArrowDown: () => controller.pan("south"),
    ArrowLeft: () => controller.pan("west"),
    ArrowRight: () => controller.pan("east"),
    "+": () => controller.zoom(1),
    "=": () => controller.zoom(1),
    "-": () => controller.zoom(-1),
    _: () => controller.zoom(-1),
  };
  const command = commands[event.key];
  if (!command) return;
  event.preventDefault();
  command();
}
// The keys of the focused map: arrows pan, plus and minus zoom.
