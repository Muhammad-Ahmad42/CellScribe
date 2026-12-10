import type {
  Band,
  Domain,
  Series,
  Span,
} from "@/components/data-viz/chart-geometry";

export type TrendPoint = { label: string; value: number | null };
export type TrendTick = { value: number; label: string };
export type TrendData = {
  points: TrendPoint[];
  ticks: TrendTick[];
  domain: Domain;
  band?: Band;
  comparison?: Series;
  episode?: Span & { label: string };
  markers?: { index: number; label?: string }[];
};
// The TrendChart's data types.
