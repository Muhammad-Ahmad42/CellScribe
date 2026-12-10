"use client";

import { useSupportActions } from "../hooks/use-support-actions";
import type { SupportAccessView } from "../hooks/use-support-access";
import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { SupportAccess } from "../schemas/support-grants-schema";
import { SupportGrantArea } from "./support-grant-area";
import { SupportGrantRow } from "./support-grant-row";
import { SupportPastAccess } from "./support-past-access";

type SupportAccessBodyProps = {
  workspaceId: string;
  view: SupportAccessView;
  access: SupportAccess;
  clock: Clock;
  meId: string | null;
  words: ServiceHealthWords;
};

export function SupportAccessBody(props: SupportAccessBodyProps) {
  const { workspaceId, view, access, clock, meId, words } = props;
  const actions = useSupportActions({ workspaceId, view, words, clock });
  const { mode } = access.staff;
  const past = (
    <SupportPastAccess
      {...{ workspaceId, access, clock, meId, words }}
      loadingMore={view.loadingMore}
      onMore={() => void view.showMore()}
    />
  );
  if (mode !== "available") {
    const air = mode === "air_gapped";
    return (
      <>
        <p className="font-semibold">
          {air ? words.support.airGapped : words.support.noneSetUp}
        </p>
        <p className="text-secondary text-text-muted">
          {air ? words.support.airGappedHelp : words.support.noneSetUpHelp}
        </p>
        {past}
      </>
    );
  }
  return (
    <>
      {access.active.length ? (
        <ul className="flex flex-col">
          {access.active.map((grant) => (
            <SupportGrantRow
              key={grant.id}
              {...{ workspaceId, grant, clock, meId, words }}
              busy={actions.busy.includes(grant.id)}
              extending={actions.extending === grant.id}
              onExtendOpen={(open) =>
                actions.setExtending(open ? grant.id : null)
              }
              onExtend={(hours) => actions.extend(grant, hours)}
              onEnd={() => void actions.end(grant)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-secondary text-text-muted">{words.support.off}</p>
      )}
      <SupportGrantArea access={access} words={words} actions={actions} />
      {past}
    </>
  );
}
// J21's support access once read (J21 §4.2): the active grants or "off", the grant button or form, past access; V1 install states.
