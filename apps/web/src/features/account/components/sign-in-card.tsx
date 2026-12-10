"use client";

import dynamic from "next/dynamic";

import { AuthCard } from "@/components/layout/auth-card";
import { usePublicSettings } from "@/lib/session";

import { useSignIn } from "../hooks/use-sign-in";
import type { SignInWords } from "../lib/sign-in-words";
import { SignInBanner } from "./sign-in-banner";
import { SignInForm } from "./sign-in-form";

const CompanySignIn = dynamic(() =>
  import("./company-sign-in").then((module) => module.CompanySignIn),
);

export function SignInCard({ words }: { words: SignInWords }) {
  const controls = useSignIn();
  const { singleSignOn } = usePublicSettings();
  const busy = controls.status === "submitting";
  return (
    <AuthCard
      title={words.title}
      description={words.line}
      banner={<SignInBanner status={controls.status} words={words} />}
    >
      <SignInForm words={words} controls={controls} />
      {singleSignOn ? (
        <CompanySignIn
          or={words.or}
          label={words.company}
          busy={busy}
          loading={busy && controls.via === "company"}
          onPress={() => void controls.signInWithCompany()}
        />
      ) : null}
    </AuthCard>
  );
}
// A1's card (A1 §4): the head, the error banner, the form and, with single_sign_on on, the company sign-in, over one sign-in store.
