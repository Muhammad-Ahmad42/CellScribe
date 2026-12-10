import type { ReactNode } from "react";
import { Body, Container, Head, Html, Preview, Tailwind } from "react-email";
import { emailTailwindConfig } from "./email-tailwind.ts";

export interface EmailShellProps {
  variant: "standard" | "thread";
  title: string;
  preheader?: string;
  lang?: string;
  children: ReactNode;
}

const containerClass = {
  standard: "mx-auto max-w-email-width bg-bg p-6 max-narrow:p-4",
  thread: "mx-0 max-w-email-width p-0",
} as const;

export function EmailShell({ variant, title, preheader, lang = "en", children }: EmailShellProps) {
  return (
    <Html lang={lang} dir="ltr">
      <Tailwind config={emailTailwindConfig}>
        <Head>
          <title>{title}</title>
          <meta name="color-scheme" content="light only" />
          <meta name="supported-color-schemes" content="light only" />
        </Head>
        <Body className="m-0 bg-bg font-sans text-prose text-text">
          {preheader === undefined || variant === "thread" ? null : <Preview useTitleTag={false}>{preheader}</Preview>}
          <Container className={containerClass[variant]}>{children}</Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
// The email page: language, light-only colour scheme, 600-wide column on Daylight's background, and the hidden preheader.
