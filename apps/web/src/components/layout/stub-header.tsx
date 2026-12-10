"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { type NavId, navEntry } from "@/config/navigation";
import {
  crumbHref,
  crumbsFor,
  scopeFor,
  useNavigationAccess,
} from "@/lib/navigation";

import { type Crumb, Breadcrumbs } from "./breadcrumbs";
import { PageHeader } from "./page-header";

type StubHeaderProps = {
  id: NavId;
  title: string;
  crumbs: readonly string[];
  crumbsLabel: string;
};

export function StubHeader({
  id,
  title,
  crumbs,
  crumbsLabel,
}: StubHeaderProps) {
  const params = useParams() ?? {};
  const access = useNavigationAccess(scopeFor(navEntry(id), params));
  const items: Crumb[] = crumbsFor(id).map((crumb, index) => ({
    label: crumbs[index] ?? "",
    href: crumbHref(crumb, params, access) ?? undefined,
  }));
  const trail = items.length ? (
    <Breadcrumbs
      label={crumbsLabel}
      items={[...items, { label: title }]}
      link={Link}
    />
  ) : undefined;
  return <PageHeader title={title} crumbs={trail} />;
}
// A stub page's header: the entry's title, and its crumbs linked through hrefFor where the address gives their params.
