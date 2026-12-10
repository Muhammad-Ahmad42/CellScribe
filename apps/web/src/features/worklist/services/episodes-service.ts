import type { EpisodePage } from "../lib/worklist-types";

export interface EpisodesService {
  listEpisodes(workspaceId: string, runId: string): Promise<EpisodePage>;
  subscribe?(listener: () => void): () => void;
}
// The episodes service (E6): the network-wide episodes one analysis run found.
