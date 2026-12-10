import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { episodeWordsSchema } from "./episode-words";

describe("D3 words", () => {
  it("D3 has every word its screen reads", () => {
    const file = join(process.cwd(), "messages/en/worklist/episode.json");
    const words = episodeWordsSchema.parse(
      JSON.parse(readFileSync(file, "utf8")),
    );
    expect(words.cellsTitle).toBe("Cells affected");
  });
});
// D3's message file holds every word its schema asks for.
