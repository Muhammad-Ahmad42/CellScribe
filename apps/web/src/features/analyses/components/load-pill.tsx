import { Pill } from "@/components/ui/pill";

import type { LoadPill as LoadPillView } from "../lib/load-view";

type LoadPillProps = { pill: LoadPillView | null };

export function LoadPill({ pill }: LoadPillProps) {
  if (!pill) return null;
  const { text, ...look } = pill;
  return <Pill {...look}>{text}</Pill>;
}
// The state pill at the end of D1's load card: analysed, analysing, checking, cancelled or failed, and none before any analysis.
