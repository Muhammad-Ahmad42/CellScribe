export { devicesService } from "@/features/field/services/devices-service.mock";
export { visitsService } from "@/features/field/services/visits-service.mock";
export { fieldSessionsService } from "@/features/field/services/field-sessions-service.mock";
export type { VisitsService } from "@/features/field/services/visits-service";
export type {
  DevicesQuery,
  DevicesService,
} from "@/features/field/services/devices-service";
// Picks the field services the build names (06 §7): the mocks here, each swapped for its .http twin by the live build's alias.
