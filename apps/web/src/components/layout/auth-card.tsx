import { useId, type HTMLAttributes, type ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Logo } from "@/components/ui/logo";
import { mergeClasses } from "@/lib/styling/variants";

type AuthCardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  banner?: ReactNode;
};

export function AuthCard({
  eyebrow,
  title,
  description,
  banner,
  className,
  children,
  ...rest
}: AuthCardProps) {
  const titleId = useId();
  return (
    <Card
      asChild
      className={mergeClasses(
        "flex w-full max-w-sign-in-card flex-col gap-sign-in-card-gap rounded-sign-in-card p-8",
        className,
      )}
    >
      <section aria-labelledby={titleId} {...rest}>
        <div className="flex flex-col items-center gap-sign-in-head text-center">
          <Logo size="lg" />
          <div className="flex flex-col gap-1">
            {eyebrow ? (
              <p className="text-label tracking-label text-text-muted">
                {eyebrow}
              </p>
            ) : null}
            <h1 id={titleId} className="text-page-title outline-none">
              {title}
            </h1>
            {description ? (
              <p className="text-body text-text-muted">{description}</p>
            ) : null}
          </div>
        </div>
        {banner}
        {children}
      </section>
    </Card>
  );
}
// The sign-in card (A1, P57): the large logo, an optional step line (B2), the title and its line, a banner, then the body.
