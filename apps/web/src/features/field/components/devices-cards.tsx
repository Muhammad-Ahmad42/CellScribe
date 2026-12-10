import type { DeviceView } from "../lib/devices-view";
import type { DevicesWords } from "../lib/devices-words";
import { DevicesCard } from "./devices-card";

type DevicesCardsProps = {
  rows: readonly DeviceView[];
  words: DevicesWords;
  onRevoke: (view: DeviceView) => void;
};

export function DevicesCards({ rows, words, onRevoke }: DevicesCardsProps) {
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 px-4 pb-4 tablet:hidden"
    >
      {rows.map((view) => (
        <li key={view.id}>
          <DevicesCard {...{ view, words, onRevoke }} />
        </li>
      ))}
    </ul>
  );
}
// J16's rows as cards on a phone (J16 §10), one list item each; the table hides at the same width.
