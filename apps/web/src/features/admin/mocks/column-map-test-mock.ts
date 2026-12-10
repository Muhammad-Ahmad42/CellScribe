import { appError } from "@/lib/errors";
import { problemFixtures } from "@/lib/mock";

import type {
  ColumnMapUpdate,
  FileLoadAccepted,
  SourceTest,
  SourceTestAccepted,
  TestRejectPage,
} from "../schemas/column-map-schema";
import { mockColumnMap } from "./column-map-mock-state";
import {
  mappingTestsFixtures as tests,
  testRejectsFrom,
} from "./mapping-tests.fixtures";

const JOB = "019a8d44-5e6f-7a8b-9c0d-1e2f3a4b5c6d";
const LOAD = "019a8d42-3c4d-7e5f-9a6b-7c8d9e0f1a23";

type Running = { result: SourceTest; reads: number };

const running = new Map<string, Running>();

export function resetTestMocks() {
  running.clear();
}

const REASONS = {
  no_cell_column: "No column is mapped to the cell name.",
  no_date_column: "No column is mapped to the date.",
  no_kpi_column: "No column is mapped to a KPI.",
} as const;

function reasonFor(body: ColumnMapUpdate): keyof typeof REASONS | null {
  const kinds = body.columns.map((each) => each.target?.kind);
  if (!kinds.includes("cell")) return "no_cell_column";
  if (!kinds.includes("date")) return "no_date_column";
  return kinds.some((kind) => kind?.startsWith("kpi_"))
    ? null
    : "no_kpi_column";
}

function resultFor(
  variant: string | null,
  body: ColumnMapUpdate,
  file: string,
): SourceTest {
  const reason = reasonFor(body);
  if (variant === "fileFormatsTestFails")
    return { ...tests.failed, file_name: file };
  if (reason) {
    return {
      ...tests.failed,
      file_name: file,
      reason: { code: reason, text: REASONS[reason] },
    };
  }
  const found = body.columns.length;
  const mapped = body.columns.filter((each) => each.target !== null).length;
  const shape =
    variant === "fileFormatsTestProblems" ? tests.problems : tests.passed;
  return {
    ...shape,
    file_name: file,
    columns_found: found,
    columns_mapped: mapped,
  };
}

export function startMockTest(
  sourceId: string,
  variant: string | null,
  body: ColumnMapUpdate,
): SourceTestAccepted {
  if (variant === "fileFormatsTestStartFails")
    throw structuredClone(problemFixtures.unavailable);
  if (variant === "fileFormatsTestRunning") {
    throw appError("conflict", {
      status: 409,
      type: "/problems/test-running",
      title: "A test is running",
    });
  }
  const file = mockColumnMap(sourceId, variant).last_file?.name ?? "";
  const result = resultFor(variant, body, file);
  running.set(result.id, { result, reads: 0 });
  return { test: { ...tests.running, file_name: file }, job: { id: JOB } };
}

const STEPS = ["checking_columns", "reading_rows"] as const;

export function mockTest(testId: string): SourceTest {
  const held = running.get(testId);
  if (!held) throw appError("not_found", { status: 404, title: "Not found" });
  const step = STEPS[held.reads];
  held.reads += 1;
  if (step) return { ...tests.running, file_name: held.result.file_name, step };
  return structuredClone(held.result);
}

export function mockTestRejects(
  variant: string | null,
  cursor: string | null,
  file: string,
): TestRejectPage {
  if (cursor && variant === "fileFormatsMoreFails")
    throw structuredClone(problemFixtures.unavailable);
  return testRejectsFrom(cursor ? Number(cursor) : 0, file);
}

export function mockReload(
  variant: string | null,
  fileId: string,
): FileLoadAccepted {
  if (variant === "fileFormatsLoadFails")
    throw structuredClone(problemFixtures.unavailable);
  return { file_id: fileId, load_id: LOAD, job: { id: JOB } };
}
// Mock only: J8's test as a job, its steps read in turn then its result from the draft, the rejected rows by page, and a file loaded again.
