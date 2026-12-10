"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useSsoForm } from "../hooks/use-sso-form";
import { useSsoMappings } from "../hooks/use-sso-mappings";
import { useSsoSave } from "../hooks/use-sso-save";
import { useSsoTest } from "../hooks/use-sso-test";
import { lastTestLine } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";
import type { SsoSettings } from "../schemas/sso-schema";
import type { SsoStore } from "../store/sso-store";
import { SsoBanners } from "./sso-banners";
import { SsoConnectionCard } from "./sso-connection-card";
import { SsoHeader } from "./sso-header";
import { SsoMappingCard } from "./sso-mapping-card";

export type SsoFormProps = {
  settings: SsoSettings;
  store: SsoStore;
  organisationId: string;
  zone: string;
  words: SsoWords;
  access: AccessWords;
};

export function SsoForm(props: SsoFormProps) {
  const { settings, store, organisationId, zone, words, access } = props;
  const api = useSsoForm(settings);
  const context = { store, organisationId, api, access };
  const save = useSsoSave({ ...context, words });
  const test = useSsoTest({ ...context, settings });
  const mappings = useSsoMappings(api, settings, words);
  return (
    <form
      noValidate
      aria-label={words.title}
      className="flex flex-col gap-page-region"
      onSubmit={(event) => void save.submit(event)}
    >
      <SsoHeader
        words={words}
        saving={save.busy}
        testing={test.testing}
        onTest={() => void test.test()}
      />
      <SsoBanners
        words={words}
        test={test.shown}
        unsaved={api.dirty}
        message={save.banner}
        fresh={save.fresh}
        onVerify={save.verify}
      />
      <SsoConnectionCard api={api} settings={settings} words={words} />
      <SsoMappingCard
        api={api}
        settings={settings}
        mappings={mappings}
        words={words}
      />
      <p className="text-meta text-text-muted ground-text">
        {lastTestLine(settings.last_test, zone, words)}
      </p>
    </form>
  );
}
// J5's form (J5 §4, §7): the header, the banner slot, the two cards and the last-test line, in one form with the guard.
