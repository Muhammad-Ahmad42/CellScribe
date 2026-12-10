import { Banner } from "@/components/ui/banner";
import {
  circleCheckGlyph,
  infoGlyph,
  octagonAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { TestShown } from "../hooks/use-sso-test";
import { testLine } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";

export function SsoTestBanner({
  test,
  words,
}: {
  test: TestShown;
  words: SsoWords;
}) {
  if (test.kind === "testing") {
    return (
      <Banner tone="info" icon={infoGlyph} role="status">
        {words.banners.testing}
      </Banner>
    );
  }
  const failed = test.kind === "failed" || test.test.result === "failed";
  const text =
    test.kind === "failed"
      ? fillTemplate(words.banners.failed, { reason: test.message })
      : testLine(test.test, words);
  return (
    <Banner
      tone={failed ? "critical" : "success"}
      icon={failed ? octagonAlertGlyph : circleCheckGlyph}
      role="status"
    >
      {text}
    </Banner>
  );
}
// J5's test banner (J5 §7, §8): testing in info, a pass in success, a failure in critical with the provider's reason.
