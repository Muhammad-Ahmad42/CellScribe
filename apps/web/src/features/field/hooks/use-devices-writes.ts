"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useToast } from "@/lib/toasts";

import {
  focusAfterRevoke,
  focusIssue,
  focusRevoke,
} from "../lib/devices-focus";
import type { DevicesWords } from "../lib/devices-words";
import type { Device } from "../schemas/devices-schema";
import {
  type IssuedCode,
  issueDeviceCode,
  revokeDevice,
} from "../store/devices-actions";
import type { DevicesListStore } from "../store/devices-store";

type WritesInput = {
  store: DevicesListStore;
  workspaceId: string;
  words: DevicesWords;
};

type Failing = (error: AppError, message: string, retry: () => void) => void;

function useFailure(words: DevicesWords): Failing {
  const { show } = useToast();
  return (error, message, retry) => {
    if (error.kind === "rate_limited") {
      const seconds = String(error.retryAfter ?? 0);
      const limited = fillTemplate(words.toasts.rateLimited, { seconds });
      return void show({ tone: "alert", message: limited });
    }
    const action = { label: words.toasts.retry, onAct: retry };
    show({ tone: "alert", message, action });
  };
}

function useIssue({ store, workspaceId, words }: WritesInput, fail: Failing) {
  const { show } = useToast();
  const [issued, setIssued] = useState<IssuedCode | null>(null);
  const issue = async (ownerId: string): Promise<boolean> => {
    const outcome = await issueDeviceCode(store, workspaceId, ownerId);
    if (!outcome.ok) {
      fail(outcome.error, words.toasts.issueFailed, () => void issue(ownerId));
      return false;
    }
    const { code, owner } = outcome.value;
    if (!code) {
      show({ tone: "alert", message: words.code.replayed });
      return false;
    }
    const message = fillTemplate(words.toasts.issued, { owner });
    show({ tone: "status", message });
    setIssued(outcome.value);
    return true;
  };
  const closeCode = () => {
    setIssued(null);
    focusIssue();
  };
  return { issued, issue, closeCode };
}

function useRevoke({ store, workspaceId, words }: WritesInput, fail: Failing) {
  const { show } = useToast();
  const [revoking, setRevoking] = useState<Device | null>(null);
  const revoke = async (device: Device, owner: string, model: string) => {
    const ids = store.getState().resource.data?.rows.map(({ id }) => id) ?? [];
    const outcome = await revokeDevice(store, workspaceId, device);
    if (outcome.ok) {
      const message = fillTemplate(words.toasts.revoked, { owner, model });
      show({ tone: "status", message });
      return focusAfterRevoke(ids, device.id);
    }
    if (outcome.error.status === 404) {
      show({ tone: "status", message: words.toasts.revokedAlready });
      return void store.getState().refresh();
    }
    const retry = () => void revoke(device, owner, model);
    fail(outcome.error, words.toasts.revokeFailed, retry);
    focusRevoke(device.id);
  };
  const closeRevoke = (id: string) => {
    setRevoking(null);
    focusRevoke(id);
  };
  return { revoking, revoke, askRevoke: setRevoking, closeRevoke };
}

export function useDevicesWrites(input: WritesInput) {
  const fail = useFailure(input.words);
  return { ...useIssue(input, fail), ...useRevoke(input, fail) };
}

export type DevicesWrites = ReturnType<typeof useDevicesWrites>;
// J16's writes: a code issued once and held only in this state until its dialog closes, and a revoke with its toast and focus.
