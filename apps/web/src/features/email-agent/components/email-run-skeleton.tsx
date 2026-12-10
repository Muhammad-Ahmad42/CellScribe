import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

const ROWS = ["one", "two", "three", "four"];
const STEPS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"];

const rows = (
  <div className="flex flex-col gap-2">
    {ROWS.map((row) => (
      <Skeleton key={row} className="h-icon-lg w-3/4" />
    ))}
  </div>
);

const part = (key: string, body = rows) => (
  <Card
    key={key}
    padding="screen"
    aria-busy="true"
    className="flex flex-col gap-3"
  >
    <Skeleton className="h-4 w-1/3" />
    {body}
  </Card>
);

export function EmailRunSkeleton({ label }: { label: string }) {
  return (
    <>
      <VisuallyHidden>{label}</VisuallyHidden>
      <div aria-busy="true" className="flex flex-col gap-2">
        <div data-crumbs="" className="flex h-icon-lg items-center">
          <Skeleton className="h-3 w-1/4" />
        </div>
        <div className="flex flex-col gap-stack-tight">
          <Skeleton className="h-source-link w-1/3" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-pill w-1/12 rounded-full max-tablet:w-1/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      </div>
      <div aria-busy="true">
        <Skeleton className="h-control-touch w-full rounded-md" />
      </div>
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          {["message", "gate", "fields", "tools", "release"].map((key) =>
            part(key),
          )}
        </div>
        <div className="flex min-w-0 grow basis-review-side flex-col gap-4 wide:max-w-review-side-wide">
          {part(
            "steps",
            <div className="flex flex-col gap-2">
              {STEPS.map((step) => (
                <div key={step} className="flex items-center gap-timeline-step">
                  <Skeleton className="size-timeline-dot rounded-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>,
          )}
          {part("run")}
        </div>
      </div>
    </>
  );
}
// F3 while its email loads (F3 §8): the crumbs, a title, a pill and a line, a banner, then a skeleton for each card; each part busy.
