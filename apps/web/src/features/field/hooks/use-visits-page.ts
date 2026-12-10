"use client";

import { useState } from "react";

import { zonedDay } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { focusVisit } from "../lib/visits-focus";
import type { VisitsWords } from "../lib/visits-words";
import { dayLabel } from "../lib/visits-view";
import type { Visit } from "../schemas/visits-schema";
import { useAssignVisit } from "./use-assign-visit";
import { useVisitChoices } from "./use-visit-page-choices";
import { useVisits } from "./use-visits";
import { useVisitsAnnouncement } from "./use-visits-announcement";
import { useVisitsQuery } from "./use-visits-query";

export function useVisitsPage(workspaceId: string, words: VisitsWords) {
  const query = useVisitsQuery();
  const clock = useZoneClock(workspaceId);
  const today = zonedDay(clock.now, clock.zone);
  const visits = useVisits(workspaceId, query.filters);
  const list = visits.resource.data;
  const day = list?.day ?? query.view.day ?? today;
  const dayText = dayLabel(day);
  const { heard, say } = useVisitsAnnouncement(list, dayText, words);
  const assign = useAssignVisit({
    store: visits.store,
    workspaceId,
    words,
    onAnnounce: say,
  });
  const [opened, setOpened] = useState(false);
  const change = query.view.change;
  const choices = useVisitChoices(workspaceId, change);
  const close = () => {
    setOpened(false);
    if (change) query.chooseChange(null);
  };
  const planned = (visit: Visit) => {
    close();
    say(words.announce.planned);
    if (visit.day === day) visits.retry();
    else query.chooseDay(visit.day);
    focusVisit(visit.id);
  };
  return {
    ...{ query, clock, today, visits, list, day, dayText, heard, say },
    ...{ assign, choices, close, planned },
    formOpen: opened || Boolean(change),
    open: () => setOpened(true),
    mayPlan: useCan("visits.plan"),
    mayPick: useCan("members.read"),
    own: useCan("field_sessions.record"),
  };
}
export type VisitsPageState = ReturnType<typeof useVisitsPage>;
// K13's page state (K13 §7): the address, the day's visits, the form's opening and closing, an assignment, and the change's points.
