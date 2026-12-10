import { getRequestConfig } from "next-intl/server";

import { loadMessages, type Locale } from "./messages";

const LOCALE: Locale = "en";

export default getRequestConfig(async () => ({
  locale: LOCALE,
  messages: loadMessages(LOCALE),
}));
// next-intl's request configuration: one locale, en, with every message file (06 §12).
