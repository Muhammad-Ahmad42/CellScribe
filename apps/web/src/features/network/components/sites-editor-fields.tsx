"use client";

import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { SitesWords } from "../lib/sites-words";
import type { SitesCorrectionValues } from "../schemas/sites-correction-schema";
import type { CellRow, Group } from "../schemas/sites-schema";
import { SitesEditorGroup } from "./sites-editor-group";
import { SitesEditorText } from "./sites-editor-text";

type SitesEditorFieldsProps = {
  form: UseFormReturn<SitesCorrectionValues>;
  row: CellRow;
  groups: readonly Group[];
  words: SitesWords;
};

export function SitesEditorFields({
  form,
  row,
  groups,
  words,
}: SitesEditorFieldsProps) {
  const copy = words.editor;
  const shared = { form, words };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-meta text-text-muted">{copy.readOnly}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={copy.name}>
          {(control) => <Input {...control} readOnly value={row.name} />}
        </Field>
        <Field label={copy.technology}>
          {(control) => (
            <Input {...control} readOnly value={words.rat[row.rat]} />
          )}
        </Field>
      </div>
      <SitesEditorText {...shared} name="site_code" label={copy.siteCode} />
      <div className="grid grid-cols-2 gap-3">
        <SitesEditorText
          {...shared}
          numeric
          name="latitude"
          label={copy.latitude}
        />
        <SitesEditorText
          {...shared}
          numeric
          name="longitude"
          label={copy.longitude}
        />
        <SitesEditorText {...shared} name="band" label={copy.band} />
        <SitesEditorText {...shared} numeric name="pci" label={copy.pci} />
        <SitesEditorText
          {...shared}
          numeric
          name="identity"
          label={row.rat === "NR" ? copy.nci : copy.eci}
        />
        <SitesEditorText {...shared} numeric name="arfcn" label={copy.arfcn} />
        <SitesEditorText
          {...shared}
          numeric
          name="azimuth_deg"
          label={copy.azimuth}
        />
        <SitesEditorText
          {...shared}
          numeric
          name="sector"
          label={copy.sector}
        />
      </div>
      <SitesEditorGroup
        {...shared}
        name="region_id"
        kind="region"
        label={copy.region}
        groups={groups}
        current={row.region}
      />
      <SitesEditorGroup
        {...shared}
        name="cluster_id"
        kind="cluster"
        label={copy.cluster}
        groups={groups}
        current={row.cluster}
      />
    </div>
  );
}
// J9's editor fields (J9 §6.2): name and technology read only, then site, place, radio identities, azimuth, sector, region and cluster.
