import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

import type { SsoWords } from "../lib/sso-words";

type SsoHeaderProps = {
  words: SsoWords;
  saving: boolean;
  testing: boolean;
  onTest: () => void;
};

export function SsoHeader({ words, saving, testing, onTest }: SsoHeaderProps) {
  return (
    <PageHeader
      title={words.title}
      description={words.line}
      actions={
        <div className="flex flex-wrap items-center gap-2 max-tablet:w-full max-tablet:flex-col-reverse max-tablet:*:w-full">
          <Button loading={testing} disabled={saving} onClick={onTest}>
            {words.test}
          </Button>
          <Button type="submit" kind="primary" loading={saving}>
            {words.save}
          </Button>
        </div>
      }
    />
  );
}
// J5's page header (J5 §4, §10): the title and line, with "Test sign-in" and "Save changes" at the end, Save first on a phone.
