import { appError } from "@/lib/errors";
import { onMockControlsChanged } from "@/lib/mock";

import type { EpisodeDetail, EpisodeSeriesQuery } from "../lib/episode-types";
import { episodeCellsWithheld } from "../mocks/episode-access";
import { episodeCellsFixtures } from "../mocks/episode-cells.fixtures";
import { episodeSeriesFixtures } from "../mocks/episode-series.fixtures";
import { EPISODE_214, episodeFixtures } from "../mocks/episode.fixtures";
import { failIf, failWith, offsetOf, read, variant } from "../mocks/mock-reads";
import { worklistProblems } from "../mocks/worklist-problems";
import { EPISODE_CELLS_LIMIT, type EpisodeService } from "./episode-service";

const kpiRefused = appError("validation", {
  status: 422,
  title: "Invalid input",
  fields: { kpi: ["This KPI is not part of the episode."] },
});

function baseEpisode(episodeId: string): EpisodeDetail {
  failIf("episodeNotFound", worklistProblems.notFound);
  const chosen = variant();
  if (chosen === "episode214" || episodeId === EPISODE_214) {
    return episodeFixtures.episode214;
  }
  if (episodeId !== episodeFixtures.ringR12.id) {
    return failWith(worklistProblems.notFound);
  }
  if (chosen === "episodeNoSharedCause") return episodeFixtures.noSharedCause;
  if (chosen === "episodeSuperseded") return episodeFixtures.superseded;
  if (chosen === "episodeStale") return episodeFixtures.stale;
  return episodeFixtures.ringR12;
}

function series({ episodeId, kpi }: EpisodeSeriesQuery) {
  failIf("episodeSeriesFails");
  const episode = baseEpisode(episodeId);
  const code = kpi ?? episode.kpis[0]?.code;
  const found = episodeSeriesFixtures[`${episode.id}:${code}`];
  return found ? structuredClone(found) : failWith(kpiRefused);
}

function cells(episodeId: string, cursor: string | null) {
  failIf(cursor ? "episodeMoreFails" : "episodeCellsFails");
  const episode = baseEpisode(episodeId);
  const all =
    episode.id === EPISODE_214
      ? episodeCellsFixtures.episode214Members
      : episodeCellsFixtures.ringR12Members;
  const offset = offsetOf(cursor);
  const end = offset + EPISODE_CELLS_LIMIT;
  return structuredClone({
    data: all.slice(offset, end),
    next_cursor: end < all.length ? String(end) : null,
    total: all.length,
    withheld_actions: episodeCellsWithheld(),
  });
}

export const episodeService: EpisodeService = {
  getEpisode: (workspaceId, episodeId) =>
    read(workspaceId, () => structuredClone(baseEpisode(episodeId)), {
      partial: episodeFixtures.partial,
      stale: episodeFixtures.stale,
    }),
  getEpisodeSeries: (workspaceId, query) =>
    read(workspaceId, () => series(query)),
  listEpisodeCells: (workspaceId, episodeId, cursor) =>
    read(workspaceId, () => cells(episodeId, cursor)),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock episode service (D3 §6): ring R-12 and the 214-cell episode by ID, 404 for any other, the variants' forms, 50 cells a page.
