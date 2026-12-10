import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";

type WorkspacesFooterProps = {
  label: string;
  loading: boolean;
  failure: { message: string; retry: string } | null;
  onMore: () => void;
};

export function WorkspacesFooter(props: WorkspacesFooterProps) {
  const { label, loading, failure, onMore } = props;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border py-2 ps-card-inline pe-3 max-tablet:flex-col max-tablet:items-stretch">
      {failure ? (
        <span role="alert" className="flex items-center gap-2 text-secondary">
          {failure.message}
          <Button kind="tertiary" size="sm" onClick={onMore}>
            {failure.retry}
          </Button>
        </span>
      ) : (
        <Button
          kind="tertiary"
          size="sm"
          loading={loading}
          trailingIcon={chevronDownGlyph}
          onClick={onMore}
        >
          {label}
        </Button>
      )}
    </div>
  );
}
// I1's footer (I1 §4, §7): "Show more" while the list has a next page, or the inline line with Retry when the next page fails.
