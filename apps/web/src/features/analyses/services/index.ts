export { loadsService } from "@/features/analyses/services/loads-service.mock";
export { networkService } from "@/features/analyses/services/network-service.mock";
export { runsService } from "@/features/analyses/services/runs-service.mock";
export { filesService } from "@/features/analyses/services/files-service.mock";
export {
  catalogueService,
  loadDaysService,
} from "@/features/analyses/services/start-reads-service.mock";
export type { FilesService } from "@/features/analyses/services/files-service";
export type {
  CatalogueService,
  LoadDaysService,
} from "@/features/analyses/services/start-reads-service";
export type {
  LoadsService,
  ReadOptions,
} from "@/features/analyses/services/loads-service";
export type { NetworkService } from "@/features/analyses/services/network-service";
export type { RunsService } from "@/features/analyses/services/runs-service";
// Picks the analyses services the build names (06 §7): the mocks here, swapped for their .http twins by the live build's alias.
