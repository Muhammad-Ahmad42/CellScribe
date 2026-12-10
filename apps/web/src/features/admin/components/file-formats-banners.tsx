"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  circleXGlyph,
  infoGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { SaveBanner } from "../lib/column-map-save-flow";
import type { FileFormatsWords } from "../lib/file-formats-words";
import type { ColumnMap } from "../schemas/column-map-schema";
import { FileFormatsSaveBanner } from "./file-formats-save-banner";

type FileFormatsBannersProps = {
  map: ColumnMap | null;
  save: SaveBanner | null;
  loading: boolean;
  words: FileFormatsWords;
  onLoad: () => void;
};

export function FileFormatsBanners(props: FileFormatsBannersProps) {
  const { map, save, words } = props;
  const { banners } = words;
  const file = { file: map?.last_file?.name ?? "" };
  const readable = map?.allowed_actions.includes("load_again") ?? false;
  const failed = map?.last_file?.state === "failed" && !readable;
  const unmapped =
    map?.columns.filter((each) => each.state === "not_mapped").length ?? 0;
  return (
    <>
      {save ? <FileFormatsSaveBanner save={save} words={words.save} /> : null}
      {failed ? (
        <Banner tone="critical" icon={circleXGlyph}>
          <strong className="font-semibold">
            {fillTemplate(banners.failedLead, file)}
          </strong>{" "}
          {banners.failedBody}
        </Banner>
      ) : null}
      {readable ? (
        <Banner tone="info" icon={infoGlyph}>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>
              <strong className="font-semibold">
                {fillTemplate(banners.readableLead, file)}
              </strong>{" "}
              {banners.readableBody}
            </span>
            <Button size="sm" loading={props.loading} onClick={props.onLoad}>
              {fillTemplate(banners.load, file)}
            </Button>
          </span>
        </Banner>
      ) : null}
      {!failed && unmapped > 0 ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong className="font-semibold">
            {fillTemplate(banners.unmappedLead, { count: unmapped })}
          </strong>{" "}
          {banners.unmappedBody}
        </Banner>
      ) : null}
    </>
  );
}
// J8's banner slot (J8 §8): a save's failure, the last file that failed, "can be read now" with its load, and the columns not mapped.
