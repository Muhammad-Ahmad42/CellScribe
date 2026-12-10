import { Button, Link, Section, Text } from "react-email";

export interface EmailButtonProps {
  href: string;
  label: string;
  copyLinkLabel: string;
}

export function EmailButton({ href, label, copyLinkLabel }: EmailButtonProps) {
  return (
    <Section data-text-block="true" className="mt-6">
      <Button
        href={href}
        data-text-label="true"
        className="box-border inline-block min-h-control-touch rounded-md bg-primary px-6 py-3 text-center text-control text-on-primary no-underline max-narrow:block max-narrow:w-full"
      >
        {label}
      </Button>
      <Text data-text-line="true" className="m-0 mt-4 text-secondary text-text-muted">
        {copyLinkLabel}
      </Text>
      <Text data-text-line="true" className="m-0 text-secondary break-all">
        <Link href={href} className="text-primary-text underline">
          {href}
        </Link>
      </Text>
    </Section>
  );
}
// The one call to action: a button at least 44 high, then the full link as text to copy.
