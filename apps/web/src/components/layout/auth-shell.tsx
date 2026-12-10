import type { HTMLAttributes, ReactNode } from "react";

import { AmbientBackground } from "@/components/media/ambient-background";
import type { AmbientVideoSource } from "@/components/media/ambient-video";
import { mergeClasses } from "@/lib/styling/variants";

type AuthShellProps = HTMLAttributes<HTMLDivElement> & {
  footer?: ReactNode;
  video?: readonly AmbientVideoSource[];
  ground?: boolean;
};

export function AuthShell({
  footer,
  video,
  ground = true,
  className,
  children,
  ...rest
}: AuthShellProps) {
  return (
    <div
      className={mergeClasses("flex min-h-screen flex-col", className)}
      {...rest}
    >
      {ground || video ? (
        <AmbientBackground video={video} image={ground} />
      ) : null}
      <main className="relative flex flex-1 items-center justify-center px-4 py-12 tablet:px-sign-in-inline">
        {children}
      </main>
      {footer ? (
        <footer className="relative flex flex-wrap justify-center gap-x-sign-in-footer gap-y-wrap-row px-4 pb-6 text-meta text-text-muted ground-text tablet:px-sign-in-inline">
          {footer}
        </footer>
      ) : null}
    </div>
  );
}
// The frame of sign-in and setup (A1, P57): its own ground unless the root draws one, the card centred in main, and the footer row.
