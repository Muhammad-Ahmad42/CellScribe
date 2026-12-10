export { changesService } from "@/features/changes/services/changes-service.mock";
export { energyService } from "@/features/changes/services/energy-service.mock";
export type {
  ChangesReadOptions,
  ChangesService,
} from "@/features/changes/services/changes-service";
export { changeDetailService } from "@/features/changes/services/change-detail-service.mock";
export { verificationService } from "@/features/changes/services/verification-service.mock";
export { changeProposalsService } from "@/features/changes/services/change-proposals-service.mock";
// Picks the changes services the build names (06 §7): the mocks here, each swapped for its .http twin by the live build's alias.
