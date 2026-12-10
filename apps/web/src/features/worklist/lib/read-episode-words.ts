import { getMessages } from "next-intl/server";

import * as z from "@/lib/zod";

import { episodeWordsSchema, type EpisodeWords } from "./episode-words";
import { sharedSchema, statesSchema } from "./worklist-words";

const treeSchema = z.object({
  worklist: z.object({ episode: z.unknown(), shared: z.unknown() }),
  states: statesSchema,
});

export async function readEpisodeWords(): Promise<EpisodeWords> {
  const tree = treeSchema.parse(await getMessages());
  return {
    own: episodeWordsSchema.parse(tree.worklist.episode),
    shared: sharedSchema.parse(tree.worklist.shared),
    states: tree.states,
  };
}
// Reads D3's words on the server, checked by Zod, with the worklist's shared words and the states' cause lines.
