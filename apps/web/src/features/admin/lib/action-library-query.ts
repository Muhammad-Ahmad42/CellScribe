import { parseAsString, parseAsStringLiteral } from "nuqs";

export const ACTION_LIBRARY_QUERY = {
  family: parseAsString,
  retired: parseAsStringLiteral(["1"] as const),
  from: parseAsStringLiteral(["setup"] as const),
};
// J13's filters in the address (J13 §1, §7): one cause family, retired actions shown, and the checklist it was opened from.
