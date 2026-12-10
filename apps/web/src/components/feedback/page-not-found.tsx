"use client";

import { useRef } from "react";

import { AuthCard } from "@/components/layout/auth-card";
import { Card } from "@/components/ui/card";
import { searchXGlyph } from "@/components/ui/icons";

import type { AccessWords } from "./access-words";
import { EmptyPage } from "./empty-page";
import { NotFoundActions } from "./not-found-actions";
import { useInPlacePage } from "./use-in-place-page";

type PageNotFoundProps = { words: AccessWords; form?: "frame" | "card" };

export function PageNotFound({ words, form = "frame" }: PageNotFoundProps) {
  const ref = useRef<HTMLDivElement>(null);
  useInPlacePage(ref, words.documents.pageNotFound);
  const { title, description } = words.notFound;
  if (form === "card") {
    return (
      <div ref={ref} className="flex w-full justify-center">
        <AuthCard title={title} description={description}>
          <NotFoundActions words={words} />
        </AuthCard>
      </div>
    );
  }
  return (
    <div ref={ref} className="flex w-full justify-center pt-8">
      <Card className="w-full max-w-sign-in-card p-8">
        <EmptyPage
          icon={searchXGlyph}
          headingLevel="h1"
          title={title}
          description={description}
        >
          <NotFoundActions words={words} />
        </EmptyPage>
      </Card>
    </div>
  );
}
// A9 in place (A9 §4, §8): the address tried, Go to Home and, with several memberships, Choose a workspace; in the frame or a card.
