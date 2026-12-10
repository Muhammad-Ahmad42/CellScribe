import type { ComponentType } from "react";
import { render } from "react-email";
import { plainTextOptions } from "./plain-text.ts";

export interface EmailTemplate<P extends object> {
  Component: ComponentType<P>;
  subject: (props: P) => string;
  preheader: (props: P) => string | undefined;
  text?: (props: P) => string;
}

export interface RenderedEmail {
  subject: string;
  preheader: string | undefined;
  html: string;
  text: string;
}

export async function renderEmail<P extends object>(template: EmailTemplate<P>, props: P): Promise<RenderedEmail> {
  const { Component } = template;
  const element = <Component {...props} />;
  const plain = template.text === undefined ? render(element, { plainText: true, htmlToTextOptions: plainTextOptions }) : Promise.resolve(template.text(props));
  const [html, text] = await Promise.all([render(element), plain]);
  return { subject: template.subject(props), preheader: template.preheader(props), html, text: text.trim() };
}
// Renders one email to its subject, preheader, HTML part and plain-text part, or the template's own text part when it has one.
