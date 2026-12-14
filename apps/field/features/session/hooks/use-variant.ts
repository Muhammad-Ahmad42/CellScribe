import { SESSION_VARIANTS } from "../lib/variants";
import { useVariantStore } from "../store/variant-store";

export const useSessionVariant = () =>
  useVariantStore((state) => state.variant);
export const usePickSessionVariant = () =>
  useVariantStore((state) => state.pick);
export const sessionVariants = SESSION_VARIANTS;
// Development only: the session fixture in use and picking another.
