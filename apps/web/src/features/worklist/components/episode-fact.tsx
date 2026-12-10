import type { ReactNode } from "react";

type EpisodeFactProps = { term: string; lines: ReactNode[] };

export function EpisodeFact({ term, lines }: EpisodeFactProps) {
  return (
    <div className="flex flex-col gap-stack-tight tablet:grid tablet:grid-cols-3 tablet:gap-2">
      <dt className="text-secondary text-text-muted">{term}</dt>
      <dd className="flex flex-col tabular-nums tablet:col-span-2">
        {lines.map((line, index) => (
          <span key={index}>{line}</span>
        ))}
      </dd>
    </div>
  );
}
// One term of D3's Episode card (D3 §4): its name, then one line per value; one column on phones.
