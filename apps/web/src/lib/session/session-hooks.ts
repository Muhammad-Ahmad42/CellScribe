import type { FlagName } from "@/config/flags";

import {
  allowsRule,
  type CapabilityRule,
  flagIn,
  type SessionScope,
} from "./access";
import type { MeWorkspace } from "./services/session-service";
import { readSessionClock, type SessionClockReading } from "./session-clock";
import {
  useSessionScope,
  useSessionSelector,
  useShallowSession,
} from "./session-context";
import type { SessionActions, SessionState } from "./session-types";

export const useMe = () => useSessionSelector((state) => state.me);

export function useWorkspace(id: string): MeWorkspace | null {
  return useSessionSelector(
    (state) => state.me?.workspaces.find((each) => each.id === id) ?? null,
  );
}

export interface AccessRule {
  capability?: CapabilityRule;
  flag?: FlagName;
  scope?: SessionScope;
}

export function useAccess({ capability, flag, scope }: AccessRule): boolean {
  const current = useSessionScope();
  const chosen = scope ?? current;
  return useSessionSelector(
    ({ me }) =>
      (capability === undefined || allowsRule(me, capability, chosen)) &&
      (flag === undefined || flagIn(me, flag, chosen)),
  );
}

export const useCan = (capability: CapabilityRule, scope?: SessionScope) =>
  useAccess({ capability, scope });

export const useFlag = (flag: FlagName, scope?: SessionScope) =>
  useAccess({ flag, scope });

export function useSessionStatus() {
  return useShallowSession(({ status, reason, error }) => ({
    status,
    reason,
    error,
  }));
}

const actionsOf = (state: SessionState): SessionActions => ({
  load: state.load,
  retry: state.retry,
  refresh: state.refresh,
  check: state.check,
  markActive: state.markActive,
  renew: state.renew,
  signOut: state.signOut,
  expire: state.expire,
  tick: state.tick,
});

export const useSessionActions = () => useShallowSession(actionsOf);

export const useSessionRenewal = () =>
  useSessionSelector((state) => state.renewal);

export function useSessionClock(): SessionClockReading {
  return useShallowSession((state) => readSessionClock(state, state.now));
}
// Selector hooks over the session store (06 §5): /v1/me, a workspace, capabilities and flags in a scope, status, actions, clock.
