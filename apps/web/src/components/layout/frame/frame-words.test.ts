import { describe, expect, it } from "vitest";

import { announceCount, initialsOf, pluralWords } from "./frame-words";
import { testFrameWords } from "./frame-test-kit";

describe("C1 frame words (C1 §6, §12)", () => {
  it("keeps the plural forms of the announcements the message files give", () => {
    const { approvals, unread } = testFrameWords().announce;
    expect(announceCount(approvals, "en", 0)).toBe(
      "No approvals waiting for you",
    );
    expect(announceCount(approvals, "en", 1)).toBe(
      "1 approval waiting for you",
    );
    expect(announceCount(approvals, "en", 4)).toBe(
      "4 approvals waiting for you",
    );
    expect(announceCount(unread, "en", 1200)).toBe(
      "1,200 unread notifications",
    );
  });

  it("finds the number in the plural form whatever the message says around it", () => {
    const words = pluralWords(
      (count) => `${new Intl.NumberFormat("en").format(count)} items`,
      "en",
    );
    expect(words.other).toBe("{count} items");
  });

  it("takes the first letters of the first two words for the avatar", () => {
    expect(initialsOf("Muhammad Aziz")).toBe("MA");
    expect(initialsOf("layla  haddad al nur")).toBe("LH");
    expect(initialsOf("Cher")).toBe("C");
  });
});
// Unit tests of the frame's words: the live region's plural forms, the number found in them, and the avatar's initials.
