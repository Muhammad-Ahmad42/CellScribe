import { onMockControlsChanged } from "@/lib/mock";

import type { EpisodePage } from "../lib/worklist-types";
import { failIf, isMvp, read } from "../mocks/mock-reads";
import { episodesFixtures } from "../mocks/series-episodes.fixtures";
import type { EpisodesService } from "./episodes-service";

function episodes(): EpisodePage {
  failIf("episodesFails");
  const chosen = isMvp()
    ? episodesFixtures.day17NovMvp
    : episodesFixtures.day17Nov;
  return structuredClone(chosen);
}

export const episodesService: EpisodesService = {
  listEpisodes: (workspaceId) =>
    read(workspaceId, episodes, { empty: episodesFixtures.none }),
  subscribe: (listener) => onMockControlsChanged(listener),
};
// The mock episodes service: North's run's two episodes at V1 or in the MVP, none under the empty scenario.
