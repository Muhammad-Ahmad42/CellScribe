import { screen } from "@testing-library/react";
import { parseAsString, useQueryState } from "nuqs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { FigureSource } from "../components/figure-source";
import {
  figureSourceSchema,
  type FigureSourceWords,
} from "../lib/figure-source-words";
import type { PartWords } from "../lib/worklist-words";
import { setWorklistControls } from "./worklist-test-kit";
import { renderWorklist, testRunIssuesWords, WS } from "./worklist-test-kit";

const tree = JSON.parse(
  readFileSync(join(process.cwd(), "messages/en/worklist.json"), "utf8"),
);

export const testFigureWords: PartWords<FigureSourceWords> = {
  own: figureSourceSchema.parse(tree.figureSource),
  shared: testRunIssuesWords.shared,
  states: testRunIssuesWords.states,
};

export const FACT = "kpi_value.Q2hYv7Lk";
export const WAIT = { timeout: 4000 };
const PAGE = "Issue page";
export const OPEN = "51.5% figure";

function Opener(props: { factId: string }) {
  const [, setFigure] = useQueryState("figure", parseAsString);
  return (
    <>
      <h1>{PAGE}</h1>
      <button
        type="button"
        onClick={() => void setFigure(props.factId, { history: "push" })}
      >
        {OPEN}
      </button>
      <FigureSource workspaceId={WS} words={testFigureWords} />
    </>
  );
}

type Options = {
  factId?: string;
  search?: string;
  preset?: "manager" | "care_agent";
  variant?: string;
  scenario?: "error" | "no_permission" | "default";
  onUrlUpdate?: Parameters<typeof renderWorklist>[1] extends infer O
    ? O extends { onUrlUpdate?: infer U }
      ? U
      : never
    : never;
};

export function renderFigure(options: Options = {}) {
  setWorklistControls({
    scenario: options.scenario ?? "default",
    variants: options.variant ? { worklist: options.variant } : {},
  });
  return renderWorklist(<Opener factId={options.factId ?? FACT} />, {
    preset: options.preset,
    search: options.search,
    onUrlUpdate: options.onUrlUpdate,
  });
}

export const figureDialog = (name: string | RegExp = /Source of/) =>
  screen.findByRole("dialog", { name }, WAIT);

export const rowsOf = (dialog: HTMLElement) =>
  dialog.querySelectorAll("tbody tr").length;
// Test kit for O5: its real words, an opener that sets ?figure=, and a render with the fact variant and scenario chosen.
