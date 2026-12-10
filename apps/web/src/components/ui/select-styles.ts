import { MENU_SURFACE } from "@/components/overlays/menu-panel";
import { tv } from "@/lib/styling/variants";

export const selectStyles = tv({
  slots: {
    trigger:
      "flex h-control w-full items-center justify-between gap-2 rounded-sm border border-border-control bg-surface-1 px-3 text-start text-body text-text transition-colors focus-visible:border-primary focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-text-disabled aria-invalid:border-critical enabled:data-placeholder:text-placeholder",
    list: [
      "max-h-[min(var(--radix-select-content-available-height),var(--spacing-select-list))] min-w-(--radix-select-trigger-width)",
      MENU_SURFACE,
    ],
  },
});
// The Select's classes, shared by the client Select and the server-drawn gallery: the trigger and its list.
