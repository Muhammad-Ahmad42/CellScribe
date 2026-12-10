import { deactivatedLine } from "../lib/users-text";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";
import { UserStatePill } from "./user-state-pill";

type PersonStateProps = {
  words: UsersPageWords["people"];
  person: OrganisationUser;
  zone: string;
};

export function PersonState({ words, person, zone }: PersonStateProps) {
  const line = deactivatedLine(words, person, zone);
  return (
    <div
      tabIndex={-1}
      data-person-state={person.id}
      className="flex flex-col items-start gap-1 rounded-sm outline-none focus-visible:focus-ring"
    >
      <UserStatePill state={person.state} label={words[person.state]} />
      {line ? (
        <span className="text-secondary text-text-muted tabular-nums">
          {line}
        </span>
      ) : null}
    </div>
  );
}
// A person's state (J3 §4): the pill and, when deactivated, who did it and when; focused after a deactivation.
