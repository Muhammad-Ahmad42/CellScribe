import { BannerGround } from "@/components/feedback/banner-ground";
import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { TestShown } from "../hooks/use-sso-test";
import type { SsoWords } from "../lib/sso-words";
import { SsoTestBanner } from "./sso-test-banner";

type SsoBannersProps = {
  words: SsoWords;
  test: TestShown | null;
  unsaved: boolean;
  message: string | null;
  fresh: boolean;
  onVerify: () => void;
};

export function SsoBanners(props: SsoBannersProps) {
  const { words, test, unsaved, message, fresh, onVerify } = props;
  const shown = test !== null || unsaved || message !== null || fresh;
  if (!shown) return null;
  return (
    <div className="flex flex-col gap-2">
      {test ? (
        <BannerGround>
          <SsoTestBanner test={test} words={words} />
        </BannerGround>
      ) : null}
      {fresh ? (
        <BannerGround>
          <FreshCheckBanner words={words.fresh} onVerify={onVerify} />
        </BannerGround>
      ) : null}
      {message ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
            {message}
          </Banner>
        </BannerGround>
      ) : null}
      {unsaved ? (
        <BannerGround>
          <Banner tone="warning" icon={triangleAlertGlyph} role="status">
            {words.unsaved}
          </Banner>
        </BannerGround>
      ) : null}
    </div>
  );
}
// J5's banner slot (J5 §4, §8): the test result, the fresh-check line, a refused save, and the unsaved-changes line.
