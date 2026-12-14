import * as Device from "expo-device";
import { Platform } from "react-native";
import { z } from "zod";

import { openDb } from "@/lib/db";
import { useSessionStore } from "@/lib/session/session-store";
import { readConnection } from "@/lib/sync/services/network.device";

import { TEST_ORDER } from "../schemas/session";

const visitHeadSchema = z.object({
  id: z.string(),
  site: z.object({ code: z.string() }),
  cells: z
    .array(
      z.object({
        name: z.string(),
        open_issue: z
          .object({
            severity: z.enum(["critical", "major", "minor"]),
            kpi_name: z.string(),
          })
          .nullable()
          .catch(null),
      }),
    )
    .catch([]),
  plan: z
    .object({
      name: z.string(),
      mode: z.enum(["points", "route"]),
      tests: z.array(z.enum(TEST_ORDER)),
      points: z.array(z.object({ id: z.string(), number: z.number().int() })),
    })
    .nullable()
    .catch(null),
});

export type VisitHead = z.infer<typeof visitHeadSchema>;

const contractPlanSchema = z.object({
  test_plan: z.object({ name: z.string() }),
  where: z.enum(["points", "route"]),
  tests: z.array(z.enum(TEST_ORDER)),
  points: z.array(z.object({ id: z.string(), number: z.number().int() })),
});

function withPlan(data: unknown): unknown {
  const contract = contractPlanSchema.safeParse(data);
  if (!contract.success || typeof data !== "object" || data === null)
    return data;
  const { test_plan, where, tests, points } = contract.data;
  return {
    ...data,
    plan: { name: test_plan.name, mode: where, tests, points },
  };
}

export async function readVisitHead(
  visitId: string,
): Promise<VisitHead | null> {
  const row = await (await openDb()).visits.get(visitId);
  const parsed = visitHeadSchema.safeParse(withPlan(row?.data));
  return parsed.success ? parsed.data : null;
}

export const workspaceName = () =>
  useSessionStore.getState().session?.workspace.name ?? "";

export const phoneFacts = () => ({
  model: Device.modelName ?? "Unknown phone",
  os_version:
    `${Platform.OS === "ios" ? "iOS" : "Android"} ${Device.osVersion ?? ""}`.trim(),
});

export const platform = (): "android" | "ios" =>
  Platform.OS === "ios" ? "ios" : "android";

export async function connectionNow(): Promise<"online" | "offline"> {
  return (await readConnection()) === "none" ? "offline" : "online";
}
// What K5 and K6 read beside a session in live mode: the visit's site, cells and plan, the workspace, the phone and its connection.
