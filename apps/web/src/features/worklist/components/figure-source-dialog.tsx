"use client";

import { Dialog } from "@/components/overlays/dialog";
import { fillTemplate } from "@/lib/format";
import { useCan, useWorkspace } from "@/lib/session";

import { useFact } from "../hooks/use-fact";
import { factLines } from "../lib/fact-lines";
import { factMarks } from "../lib/fact-marks";
import { figureText, periodText, scopeText } from "../lib/fact-words";
import type { FigureSourceWords } from "../lib/figure-source-words";
import { focusTitle } from "../lib/focus-title";
import type { Fact } from "../lib/worklist-types";
import type { PartWords } from "../lib/worklist-words";
import { FigureSourceFacts } from "./figure-source-facts";
import { FigureSourceFoot } from "./figure-source-foot";
import { FigureSourceMarks } from "./figure-source-marks";
import { FigureSourceProblem } from "./figure-source-problem";
import { FigureSourceRows } from "./figure-source-rows";
import { FigureSourceSkeleton } from "./figure-source-skeleton";

export type FigureSourceDialogProps = {
  workspaceId: string;
  factId: string;
  open: boolean;
  words: PartWords<FigureSourceWords>;
  onClose: () => void;
  onCloseFocus: (event: Event) => void;
};

function lineOf(fact: Fact, own: FigureSourceWords, zone: string) {
  const parts = [
    fact.kpi?.name,
    scopeText(fact, own),
    periodText(fact, own, zone),
  ];
  return parts.filter(Boolean).join(" · ");
}

export function FigureSourceDialog(props: FigureSourceDialogProps) {
  const { workspaceId, factId, open, words, onClose, onCloseFocus } = props;
  const { own, states } = words;
  const { resource, retry } = useFact(workspaceId, factId);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const canOpenHealth = useCan("loads.read");
  const fact = resource.data;
  const failed = resource.status === "error" ? resource.error : null;
  const figure = fact ? figureText(fact, zone) : "";
  const title = fact ? fillTemplate(own.title, { figure }) : own.untitled;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      size="preview"
      title={<span className="tabular-nums">{title}</span>}
      description={fact ? lineOf(fact, own, zone) : undefined}
      closeLabel={own.close}
      onOpenAutoFocus={focusTitle}
      onCloseAutoFocus={onCloseFocus}
      actions={
        <FigureSourceFoot
          workspaceId={workspaceId}
          fact={canOpenHealth ? fact : null}
          own={own}
          onClose={onClose}
        />
      }
    >
      {failed ? (
        <FigureSourceProblem
          error={failed}
          own={own}
          states={states}
          zone={zone}
          onRetry={retry}
        />
      ) : null}
      {!failed && !fact ? <FigureSourceSkeleton label={own.loading} /> : null}
      {fact && !failed ? (
        <>
          <FigureSourceMarks marks={factMarks(fact, own, zone)} />
          <FigureSourceFacts
            lines={factLines(fact, own, zone)}
            zoneLine={fillTemplate(own.zone, { zone })}
          />
          <FigureSourceRows
            workspaceId={workspaceId}
            fact={fact}
            own={own}
            zone={zone}
            figure={figure}
          />
        </>
      ) : null}
    </Dialog>
  );
}
// O5 (Figure source, O5 §4): the kit Dialog at 560 over the scrim; its fact, marks, rows and foot, or the skeleton and the error forms.
