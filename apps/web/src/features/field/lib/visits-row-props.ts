import type { Visit, VisitPerson } from "../schemas/visits-schema";
import type { VisitsWords } from "./visits-words";

export type VisitRowProps = {
  visit: Visit;
  workspaceId: string;
  zone: string;
  words: VisitsWords;
  people: readonly VisitPerson[];
  onAssign: (visit: Visit, person: VisitPerson) => void;
};
// What a visit's row or card needs: the visit, where it is, the words, the field engineers to assign to and the assign handler.
