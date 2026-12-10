import {
  bookOpenGlyph,
  circleCheckGlyph,
  fileTextGlyph,
  type Glyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { KnowledgeKind } from "../schemas/knowledge-schema";

const GLYPHS: Record<KnowledgeKind, Glyph> = {
  procedure: fileTextGlyph,
  vendor_guide: bookOpenGlyph,
  past_resolution: circleCheckGlyph,
};

type KnowledgeKindPillProps = { kind: KnowledgeKind; label: string };

export function KnowledgeKindPill({ kind, label }: KnowledgeKindPillProps) {
  return (
    <Pill size="sm" icon={GLYPHS[kind]}>
      {label}
    </Pill>
  );
}
// D12's kind pill (D12 §8): the kind as a word with its icon, never by colour alone.
