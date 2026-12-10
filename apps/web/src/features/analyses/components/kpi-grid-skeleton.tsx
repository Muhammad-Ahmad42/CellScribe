import { CardSkeleton } from "./card-skeleton";

const CARDS = ["first", "second", "third", "fourth"];

export function KpiGridSkeleton() {
  return (
    <div className="grid grid-fit-kpi-grid gap-4" aria-busy="true">
      {CARDS.map((key) => (
        <CardSkeleton key={key} />
      ))}
    </div>
  );
}
// D1's key KPIs while they load (D1 §8): four card shapes in the same auto-fit grid.
