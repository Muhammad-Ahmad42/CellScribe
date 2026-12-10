import { createParser } from "nuqs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const parseAsUuid = createParser({
  parse: (value) => (UUID.test(value) ? value.toLowerCase() : null),
  serialize: (value) => value,
});
// A query value read only when it is a UUID; anything else counts as no choice (F7 §1, F8 §1).
