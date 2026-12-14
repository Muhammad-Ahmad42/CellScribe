import { useValidationStore } from "../store/validation-store";

export const useValidationStatus = () =>
  useValidationStore((state) => state.status);
export const useValidationData = () =>
  useValidationStore((state) => state.data);
export const useValidationVerdict = () =>
  useValidationStore((state) => state.verdict);
export const useVerdictRead = () => useValidationStore((state) => state.read);
export const useVerdictReadAt = () =>
  useValidationStore((state) => state.readAt);
export const useVerdictChanged = () =>
  useValidationStore((state) => state.changed);
export const useLoadValidation = () =>
  useValidationStore((state) => state.load);
export const usePickValidationFixture = () =>
  useValidationStore((state) => state.pick);
// Selector hooks on K7's store: the phone's data, the verdict and how it was read.
