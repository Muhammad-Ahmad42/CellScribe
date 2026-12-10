import { Kbd } from "@/components/ui/kbd";

import type { WorklistPageWords } from "../lib/worklist-page-words";

const KEYS: Record<string, string> = {
  "{j}": "j",
  "{k}": "k",
  "{o}": "o",
  "{space}": "Space",
};

export function WorklistKeysHint({ words }: { words: WorklistPageWords }) {
  const parts = words.own.keys.split(/(\{j\}|\{k\}|\{o\}|\{space\})/);
  return (
    <p className="text-meta text-text-muted max-tablet:hidden pointer-coarse:hidden">
      {parts.map((part, index) =>
        KEYS[part] ? <Kbd key={index}>{KEYS[part]}</Kbd> : part,
      )}
    </p>
  );
}
// D2's keys hint (D2 §4, §10): "Keys: j and k move, o opens, Space selects" with Kbd marks, hidden on coarse pointers and phones.
