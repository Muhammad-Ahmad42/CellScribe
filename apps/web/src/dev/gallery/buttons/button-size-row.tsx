import type { ReactNode } from "react";

import { doc } from "../doc-styles";

type ButtonSizeRowProps = { name: string; note: string; children: ReactNode };

export function ButtonSizeRow({ name, note, children }: ButtonSizeRowProps) {
  return (
    <div className="grid grid-cols-[var(--doc-buttons-size-col)_minmax(0,1fr)] items-center gap-3">
      <div className="flex flex-col">
        <span className="font-medium">{name}</span>
        <span className={doc.note}>{note}</span>
      </div>
      {children}
    </div>
  );
}
// One row of the Sizes card: the size's name and note beside its sample.
