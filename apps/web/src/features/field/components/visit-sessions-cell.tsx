import { Button } from "@/components/ui/button";
import { chevronDownGlyph, chevronUpGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import { sessionsText } from "../lib/visits-view";
import type { VisitsWords } from "../lib/visits-words";
import type { Visit } from "../schemas/visits-schema";

type VisitSessionsCellProps = {
  visit: Visit;
  words: VisitsWords;
  open: boolean;
  controls: string;
  onToggle: () => void;
};

export function VisitSessionsCell(props: VisitSessionsCellProps) {
  const { visit, words, open, controls } = props;
  const text = sessionsText(visit, words);
  if (!visit.sessions.length) return <span>{text}</span>;
  const values = { count: visit.sessions.length, code: visit.site.code };
  const name = fillTemplate(
    open ? words.sessions.hide : words.sessions.show,
    values,
  );
  return (
    <Button
      kind="tertiary"
      size="sm"
      className="-ms-3"
      aria-expanded={open}
      aria-controls={controls}
      aria-label={name}
      trailingIcon={open ? chevronUpGlyph : chevronDownGlyph}
      onClick={props.onToggle}
    >
      {text}
    </Button>
  );
}
// A visit's sessions in its row (K13 §8): "None yet", or a button that opens and closes the session rows, named for its site.
