"use client";

import { useEffect, useRef, useState } from "react";

import { circleXGlyph } from "@/components/ui/icons";
import { mergeClasses } from "@/lib/styling/variants";

import { Banner } from "./banner";

export type EmailBody = { format: "html" | "text"; content: string };

type SafeEmailBodyProps = {
  body: EmailBody;
  title: string;
  failedLine: string;
  className?: string;
  tabbable?: boolean;
};

type Frame = { document: string; failed: boolean };

const BLANK: Frame = { document: "", failed: false };
const PARAGRAPHS = /\n\s*\n/;
const FRAME =
  "h-(--container-split-side) w-full rounded-sm border border-border bg-transparent";

function textBody(content: string, className?: string) {
  const paragraphs = content.split(PARAGRAPHS).filter((part) => part.trim());
  return (
    <div className={mergeClasses("flex flex-col gap-3 text-prose", className)}>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

async function frameOf(html: string, host: HTMLElement): Promise<Frame> {
  const { font, color, colorScheme } = getComputedStyle(host);
  try {
    const { frameDocument, sanitiseEmailHtml } =
      await import("@/lib/email-html");
    const look = { font, color, colorScheme: colorScheme || "normal" };
    return {
      document: frameDocument(sanitiseEmailHtml(html), look),
      failed: false,
    };
  } catch {
    return { document: "", failed: true };
  }
}

function useFrame(html: string | null) {
  const host = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(BLANK);
  useEffect(() => {
    if (html === null || !host.current) return;
    let live = true;
    void frameOf(html, host.current).then((next) => live && setFrame(next));
    return () => {
      live = false;
    };
  }, [html]);
  return { host, ...frame };
}

export function SafeEmailBody(props: SafeEmailBodyProps) {
  const { body, title, failedLine, className, tabbable = true } = props;
  const html = body.format === "html" ? body.content : null;
  const { host, document, failed } = useFrame(html);
  if (html === null) return textBody(body.content, className);
  return (
    <div ref={host} className={mergeClasses("text-prose text-text", className)}>
      {failed ? (
        <Banner tone="critical" icon={circleXGlyph} role="alert">
          {failedLine}
        </Banner>
      ) : document ? (
        <iframe
          title={title}
          sandbox=""
          tabIndex={tabbable ? undefined : -1}
          referrerPolicy="no-referrer"
          srcDoc={document}
          className={FRAME}
        />
      ) : (
        <div aria-busy="true" className={FRAME} />
      )}
    </div>
  );
}
// SafeEmailBody (06 §16; P131, P132): text as text; HTML sanitised into a frame that runs and loads nothing, or the line that it failed.
