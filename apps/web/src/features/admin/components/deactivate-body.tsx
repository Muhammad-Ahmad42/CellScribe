import { fillTemplate, pluralTemplate } from "@/lib/format";

import { deviceLine } from "../lib/users-text";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";

const types = new Intl.ListFormat("en-GB", { type: "conjunction" });

type DeactivateBodyProps = {
  words: UsersPageWords["deactivateDialog"];
  person: OrganisationUser;
  organisation: string;
  zone: string;
};

export function DeactivateBody(props: DeactivateBodyProps) {
  const { words, person, organisation, zone } = props;
  const name = person.display_name;
  const { devices } = person;
  return (
    <div className="flex flex-col gap-2">
      <p>
        {fillTemplate(words.body, { name, organisation, email: person.email })}
      </p>
      {person.approver_duties.map((duty) => (
        <p key={duty.workspace_id}>
          {fillTemplate(words.duty, {
            name,
            types: types.format(duty.item_types),
            workspace: duty.workspace_name,
          })}
        </p>
      ))}
      {devices.length > 0 ? (
        <>
          <p>{pluralTemplate(words.devices, devices.length)}</p>
          <ul className="list-disc ps-4">
            {devices.map((device, index) => (
              <li key={`${device.model}-${index}`}>
                {deviceLine(words, device, zone)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
// O13's body for "Deactivate" (J3 §9): what the person loses, the items they approve, and their phones with each one's last sync.
