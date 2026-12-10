import { Skeleton } from "@/components/ui/skeleton";

const BUTTONS = ["help", "bell", "account"] as const;

export function TopBarSkeleton({ part }: { part: "start" | "end" }) {
  if (part === "start") {
    return (
      <Skeleton className="size-ws-mark rounded-full tablet:h-ws tablet:w-rail tablet:max-w-full" />
    );
  }
  return (
    <>
      {BUTTONS.map((key) => (
        <Skeleton key={key} className="size-control rounded-md" />
      ))}
    </>
  );
}
// The top bar while /v1/me loads (C1 §8): a skeleton in the workspace button's shape at the start, three in the buttons' shape at the end.
