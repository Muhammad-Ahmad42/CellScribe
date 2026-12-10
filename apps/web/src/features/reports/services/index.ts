export { reportsService } from "@/features/reports/services/reports-service.mock";
export type {
  FileOptions,
  ReadOptions,
  ReportFile,
  ReportsService,
  SheetOptions,
} from "@/features/reports/services/reports-service";
export { catalogueService } from "@/features/reports/services/catalogue-service.mock";
export { recipientListsService } from "@/features/reports/services/recipient-lists-service.mock";
export type { CatalogueService } from "@/features/reports/services/catalogue-service";
export type {
  ListsReadOptions,
  RecipientListsService,
} from "@/features/reports/services/recipient-lists-service";
export { recipientListAdminService } from "@/features/reports/services/recipient-list-admin-service.mock";
export type { RecipientListAdminService } from "@/features/reports/services/recipient-list-admin-service";
export { schedulesService } from "@/features/reports/services/schedules-service.mock";
export { alertRulesService } from "@/features/reports/services/alert-rules-service.mock";
export type { SchedulesService } from "@/features/reports/services/schedules-service";
export type { AlertRulesService } from "@/features/reports/services/alert-rules-service";
export { compliancePacksService } from "@/features/reports/services/compliance-packs-service.mock";
// Picks the reports service the build names (06 §7): the mock here, swapped for its .http twin by the live build's alias.
