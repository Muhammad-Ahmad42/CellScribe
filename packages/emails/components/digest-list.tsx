import { Heading, Link, Section, Text } from "react-email";
import { FactTable, type FactRow } from "./fact-table.tsx";

export interface DigestItem {
  id: string;
  heading: string;
  rows: readonly FactRow[];
  link?: { label: string; href: string };
}

export interface DigestListProps {
  items: readonly DigestItem[];
  numeric?: boolean;
  zoneLine?: string;
}

export function DigestList({ items, numeric = false, zoneLine }: DigestListProps) {
  return (
    <>
      {items.map((item) => (
        <Section key={item.id} className="mt-6">
          <Heading as="h2" className="m-0 text-section-heading text-text">
            {item.heading}
          </Heading>
          <FactTable rows={item.rows} numeric={numeric} />
          {item.link === undefined ? null : (
            <Text className="m-0 mt-2 text-secondary">
              <Link href={item.link.href} className="text-primary-text underline">
                {item.link.label}
              </Link>
            </Text>
          )}
        </Section>
      ))}
      {zoneLine === undefined ? null : <Text className="m-0 mt-4 text-meta text-text-muted">{zoneLine}</Text>}
    </>
  );
}
// A digest's items: each a level-two heading, its facts and an optional link, then one time-zone line.
