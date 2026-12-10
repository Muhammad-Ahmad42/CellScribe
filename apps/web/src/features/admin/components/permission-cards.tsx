import type { RolesWords } from "../lib/roles-words";
import type { RoleTable } from "../schemas/roles-schema";
import { PermissionCard } from "./permission-card";

type PermissionCardsProps = { words: RolesWords; table: RoleTable };

export function PermissionCards({ words, table }: PermissionCardsProps) {
  return (
    <div className="flex flex-col gap-4 tablet:hidden">
      {table.groups.map((group) => (
        <section key={group.label} className="flex flex-col gap-2">
          <h3 className="text-label font-medium text-text-muted ground-text">
            {group.label}
          </h3>
          <ul aria-label={group.label} className="flex flex-col gap-2">
            {group.rows.map((row) => (
              <PermissionCard
                key={row.capability}
                words={words}
                roles={table.roles}
                row={row}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
// J4's table on a phone (J4 §10): one card per permission under its group's label, group by group in the API's order.
