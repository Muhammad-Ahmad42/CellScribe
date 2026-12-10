import type { ReactNode } from "react";

type EmailRunLayoutProps = {
  head: ReactNode;
  main: ReactNode;
  aside: ReactNode;
  status?: string;
};

export function EmailRunLayout({
  head,
  main,
  aside,
  status,
}: EmailRunLayoutProps) {
  return (
    <>
      {head}
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          {main}
        </div>
        <aside className="flex min-w-0 grow basis-review-side flex-col gap-4 wide:max-w-review-side-wide">
          {aside}
        </aside>
      </div>
      <span role="status" className="sr-only">
        {status}
      </span>
    </>
  );
}
// F3's two columns (F3 §4.1): the head over a main column beside an aside that wraps under it, and the one polite live region.
