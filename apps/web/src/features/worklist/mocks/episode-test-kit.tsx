import { screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { testAccessWords } from "@/components/feedback/access-test-kit";

import { EpisodePage } from "../components/episode-page";
import { episodeWordsSchema, type EpisodeWords } from "../lib/episode-words";
import { sharedSchema, statesSchema } from "../lib/worklist-words";
import { episodeFixtures } from "./episode.fixtures";
import { type RenderOptions, renderWorklist, WS } from "./worklist-test-kit";

const json = (name: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(join(process.cwd(), `messages/en/${name}.json`), "utf8"),
  );

export const testEpisodeWords: EpisodeWords = {
  own: episodeWordsSchema.parse(json("worklist/episode")),
  shared: sharedSchema.parse(json("worklist").shared),
  states: statesSchema.parse(json("states")),
};

export const R12 = episodeFixtures.ringR12.id;
export const WAIT = { timeout: 4000 };

export function renderEpisode(
  episodeId: string = R12,
  options: RenderOptions = {},
) {
  return renderWorklist(
    <EpisodePage
      workspaceId={WS}
      episodeId={episodeId}
      page="Episode"
      words={testEpisodeWords}
      accessWords={testAccessWords()}
    />,
    options,
  );
}

export const findText = (text: string | RegExp) =>
  screen.findByText(text, {}, WAIT);
// Test kit for D3: its real words, and the page rendered with the workspace's providers for one episode.
