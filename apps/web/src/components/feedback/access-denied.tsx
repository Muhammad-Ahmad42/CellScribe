"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import { Card } from "@/components/ui/card";
import { hrefFor, paramsFor } from "@/lib/navigation";
import { type Me, type SessionScope, useMe } from "@/lib/session";

import { type AccessWords, fillWords } from "./access-words";
import { NoPermission } from "./no-permission";
import { useInPlacePage } from "./use-in-place-page";

type AccessDeniedProps = {
  words: AccessWords;
  page?: string;
  scope: SessionScope | null;
  roles?: readonly string[];
  admin?: string;
};

function scopeName(me: Me | null, scope: SessionScope | null): string {
  if (!me || !scope) return "";
  if ("workspaceId" in scope) {
    return me.workspaces.find(({ id }) => id === scope.workspaceId)?.name ?? "";
  }
  const { organisationId } = scope;
  return me.organisations.find(({ id }) => id === organisationId)?.name ?? "";
}

function reasonLine(
  words: AccessWords["denied"],
  values: { page: string; scope: string },
  roles: readonly string[],
): string {
  if (roles.length === 0) return fillWords(words.noRoles, values);
  const template = roles.length === 1 ? words.roleOne : words.roleMany;
  return fillWords(template, { ...values, roles: roles.join(", ") });
}

export function AccessDenied({
  words,
  page,
  scope,
  roles = [],
  admin,
}: AccessDeniedProps) {
  const me = useMe();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useInPlacePage(ref, words.documents.accessDenied);
  const { denied } = words;
  const values = { page: page ?? denied.thisPage, scope: scopeName(me, scope) };
  const { organisationId } = paramsFor(me, scope);
  const canSwitch = (me?.workspaces.length ?? 0) > 0;
  return (
    <div ref={ref} className="flex w-full justify-center pt-8">
      <Card className="w-full max-w-sign-in-card p-8">
        <NoPermission
          title={denied.title}
          description={reasonLine(denied, values, roles)}
          adminLine={
            admin ? fillWords(denied.admin, { admin }) : denied.noAdmin
          }
          actionLabel={canSwitch ? denied.switchWorkspace : undefined}
          onAction={() => router.push(hrefFor("onboarding.chooseWorkspace"))}
          secondaryLabel={organisationId ? denied.roles : undefined}
          onSecondary={() =>
            router.push(hrefFor("organisation.roles", { organisationId }))
          }
        />
      </Card>
    </div>
  );
}
// A8 in place (A8 §4, §8): the page, scope and roles it needs, whom to ask, Switch workspace and the roles table.
