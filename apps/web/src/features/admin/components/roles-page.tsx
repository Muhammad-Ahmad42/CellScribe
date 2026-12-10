"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { InPlace } from "@/components/feedback/in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useRoleTable } from "../hooks/use-role-table";
import type { RolesWords } from "../lib/roles-words";
import { PermissionCards } from "./permission-cards";
import { PermissionTable } from "./permission-table";
import { RoleSummaryCard } from "./role-summary-card";
import { RolesSkeleton } from "./roles-skeleton";

export type RolesPageProps = { words: RolesWords; access: AccessWords };

export function RolesPage({ words, access }: RolesPageProps) {
  const { organisationId, resource, retry } = useRoleTable();
  if (showsInPlace(resource.error)) {
    const scope = organisationId ? { organisationId } : null;
    const roles = resource.error.requiredRoles;
    return (
      <InPlace
        missing={false}
        {...{ words: access, page: words.title }}
        {...{ scope, roles }}
      />
    );
  }
  const header = <PageHeader title={words.title} description={words.line} />;
  if (resource.status === "error") {
    return (
      <>
        {header}
        <PartError
          title={words.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  const table = resource.data;
  if (!table) return <RolesSkeleton words={words} />;
  const lines = table.integration_keys
    ? [...table.roles, { key: "integration_keys", ...table.integration_keys }]
    : table.roles;
  return (
    <>
      {header}
      <RoleSummaryCard words={words} lines={lines} />
      <PermissionTable words={words} table={table} />
      <PermissionCards words={words} table={table} />
    </>
  );
}
// J4 Roles and permissions (J4 §4, §8): the header, the role summary and the table as the API lists them, or its loading, error or A8.
