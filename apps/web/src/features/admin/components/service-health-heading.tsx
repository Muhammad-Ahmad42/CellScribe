import { Button } from "@/components/ui/button";
import { rotateCwGlyph } from "@/components/ui/icons";

type ServiceHealthHeadingProps = {
  id: string;
  heading: string;
  hint: string | null;
  refresh: string;
  busy: boolean;
  onRefresh: () => void;
};

export function ServiceHealthHeading(props: ServiceHealthHeadingProps) {
  const { id, heading, hint, refresh, busy, onRefresh } = props;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h2 id={id} className="text-card-heading">
        {heading}
      </h2>
      {hint ? (
        <span className="text-meta text-text-muted tabular-nums">{hint}</span>
      ) : null}
      <Button
        size="sm"
        icon={rotateCwGlyph}
        className="ms-auto"
        disabled={busy}
        onClick={onRefresh}
      >
        {refresh}
      </Button>
    </div>
  );
}
// J21's Health heading row (J21 §4): the h2, when it was checked with the zone, and a small Refresh at the end.
