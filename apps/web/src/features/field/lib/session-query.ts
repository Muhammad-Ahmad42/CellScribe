import { parseAsString, parseAsStringLiteral } from "nuqs";

export const VIEWS = ["map", "table"] as const;

export const SESSION_QUERY = {
  view: parseAsStringLiteral(VIEWS),
  point: parseAsString,
};
// K14's address (K14 §1): the map's table view as `?view=table`, and the picked point as `?point=`.
