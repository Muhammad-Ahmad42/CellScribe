const INTERVALS = 3;
const NICE = [1, 2, 5, 10] as const;
const PLACES = 6;

export type ForecastTicks = {
  values: number[];
  domain: readonly [number, number];
};

function niceStep(range: number): number {
  const raw = range / INTERVALS;
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = NICE.find((each) => each * power >= raw) ?? 10;
  return factor * power;
}

const tidy = (value: number) => Number(value.toFixed(PLACES));

export function forecastTicks(values: readonly number[]): ForecastTicks {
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
  return { values: ticks, domain: [Math.max(bottom, 0), top] };
}
// The trend card's grid lines (D8 §4): a step that suits the cell's own range and its limit, never below zero.
