"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";

import type { IntegrationsWords } from "../lib/integrations-words";
import type { ApiKey } from "../schemas/api-keys-schema";
import type { ApiKeyList } from "../store/api-keys-store";
import { ApiKeyCards } from "./api-key-cards";
import { ApiKeyTable } from "./api-key-table";

type ApiKeysBodyProps = {
  list: ApiKeyList;
  workspaceName: string;
  zone: string;
  words: IntegrationsWords;
  access: AccessWords;
  moreState: "idle" | "loading" | "error";
  onRevoke: (key: ApiKey) => void;
  onMore: () => void;
};

export function ApiKeysBody(props: ApiKeysBodyProps) {
  const { list, words, access, moreState, onMore } = props;
  const shared = { keys: list.items, zone: props.zone, words: words.keys };
  return (
    <>
      <ApiKeyTable
        {...shared}
        workspaceName={props.workspaceName}
        onRevoke={props.onRevoke}
      />
      <ApiKeyCards {...shared} onRevoke={props.onRevoke} />
      {moreState === "error" ? (
        <PartError
          title={words.keys.moreFailed}
          error={null}
          access={access}
          onRetry={onMore}
        />
      ) : null}
      {list.nextCursor && moreState !== "error" ? (
        <Button
          kind="tertiary"
          size="sm"
          className="-ms-3 self-start"
          loading={moreState === "loading"}
          onClick={onMore}
        >
          {words.keys.more}
        </Button>
      ) : null}
    </>
  );
}
// J15's key list (J15 §4.7, §7): the table, the phone cards, "Show more" while more remain, and its own failure with Retry.
