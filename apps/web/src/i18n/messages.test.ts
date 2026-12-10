import { describe, expect, it } from "vitest";

import { loadMessages, type Locale } from "./messages";

describe("the message loader (06 §12)", () => {
  it("reads every file of a locale into one tree, a file's path being its namespace", () => {
    const messages = loadMessages("en");
    const gallery = messages.gallery;
    expect(typeof gallery).toBe("object");
    expect(typeof gallery === "object" && gallery.buttons).toBeTruthy();
  });

  it("refuses a locale that is not on the list, so no path can steer it", () => {
    expect(() => loadMessages("../messages" as Locale)).toThrow(
      "Unknown locale",
    );
  });
});
// Tests the message loader: one tree per locale, and only listed locales.
