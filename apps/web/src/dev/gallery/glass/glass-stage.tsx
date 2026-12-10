import type { ReactNode } from "react";

import { doc } from "../doc-styles";

import { THEME_SCOPE } from "./theme-scopes";

type GlassStageProps = {
  theme: keyof typeof THEME_SCOPE;
  name: string;
  note: string;
  className?: string;
  children: ReactNode;
};

export function GlassStage({
  theme,
  name,
  note,
  className,
  children,
}: GlassStageProps) {
  return (
    <div className="flex min-w-0 flex-col gap-(--doc-glass-stage-gap)">
      <div
        className={`${doc.stage} h-(--doc-glass-stage-height) ${THEME_SCOPE[theme]} ${className ?? ""}`}
      >
        {children}
      </div>
      <div className="flex flex-col gap-(--doc-glass-caption-gap)">
        <span className={doc.h3}>{name}</span>
        <span className={doc.note}>{note}</span>
      </div>
    </div>
  );
}
// One stage of the Glass board in its own theme, with its name and note under it.
