import type { WriteOptions } from "@/lib/store";

import type {
  AlertRule,
  AlertRuleCreate,
  AlertRulePage,
  AlertRuleUpdate,
} from "../schemas/schedules-schema";
import type { SchedulesReadOptions } from "./schedules-service";

export interface AlertRulesService {
  list(
    workspaceId: string,
    options?: SchedulesReadOptions,
  ): Promise<AlertRulePage>;
  create(
    workspaceId: string,
    body: AlertRuleCreate,
    options: WriteOptions,
  ): Promise<AlertRule>;
  update(
    workspaceId: string,
    ruleId: string,
    body: AlertRuleUpdate,
    options: WriteOptions,
  ): Promise<AlertRule>;
  setPaused(
    workspaceId: string,
    ruleId: string,
    paused: boolean,
    options: WriteOptions,
  ): Promise<AlertRule>;
}
// J12's alert rules service (J12 §6.1): the list, create, edit, and pause or resume, each write with its key and If-Match.
