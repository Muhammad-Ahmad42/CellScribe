type MeterFillProps = { value: number };

export function MeterFill({ value }: MeterFillProps) {
  const share = Math.min(Math.max(value, 0), 100);
  return (
    <span
      className="block h-full rounded-[inherit] bg-accent"
      style={{ inlineSize: `${share}%` }}
    />
  );
}
// The fill of a meter (DS9): its width is computed geometry, the one inline style the kit allows.
