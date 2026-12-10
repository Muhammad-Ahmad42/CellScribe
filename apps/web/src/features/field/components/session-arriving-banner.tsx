import { Banner } from "@/components/ui/banner";
import { infoGlyph } from "@/components/ui/icons";

import { arrivingBody } from "../lib/session-text";
import type { SessionWords } from "../lib/session-words";
import type { FieldSession } from "../schemas/field-session-schema";

type SessionArrivingBannerProps = {
  session: FieldSession;
  zone: string;
  words: SessionWords;
};

export function SessionArrivingBanner(props: SessionArrivingBannerProps) {
  const { session, zone, words } = props;
  return (
    <Banner tone="info" icon={infoGlyph} data-session-arriving>
      <strong>{words.arriving.lead}</strong>{" "}
      {arrivingBody(session, zone, words)}
    </Banner>
  );
}
// The banner of a session still uploading from the phone (K14 §8): what has arrived so far and when the last data came.
