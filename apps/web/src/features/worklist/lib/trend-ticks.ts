const INTERVALS = 3;
const NICE = [1, 2, 5, 10] as const;
const PLACES = 6;

type Ticks = { values: number[]; domain: readonly [number, number] };

function niceStep(range: number): number {
  const raw = range / INTERVALS;
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = NICE.find((each) => each * power >= raw) ?? 10;
  return factor * power;
}

const tidy = (value: number) => Number(value.toFixed(PLACES));

export function trendTicks(values: readonly number[]): Ticks {
  if (!values.length) return { values: [1, 0], domain: [0, 1] };
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = niceStep(high - low);
  const bottom = tidy(Math.floor(low / step) * step);
  const reached = tidy(Math.ceil(high / step) * step);
  const top = reached > bottom ? reached : tidy(bottom + step);
  const count = Math.round((top - bottom) / step);
  const ticks = Array.from({ length: count + 1 }, (_, index) =>
    tidy(top - index * step),
  );
  const room = tidy(bottom - step / 2);
  return {
    values: ticks,
    domain: [bottom >= 0 ? Math.max(room, 0) : room, top],
  };
}
// The trend's grid lines (D4 §4.1): a step that suits the figures' own range, so 0.7% and 1,760 users both read, never below zero.
