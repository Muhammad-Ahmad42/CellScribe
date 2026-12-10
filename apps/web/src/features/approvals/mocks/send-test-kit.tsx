import { render } from "@testing-library/react";
import { LazyMotion, MotionGlobalConfig, domAnimation } from "motion/react";
import { vi } from "vitest";

import {
  type SendClose,
  type SendDecide,
  type SendSubjectType,
  sendText,
} from "@/lib/approvals";
import { REGULATOR_APPROVAL_ID } from "@/lib/approvals/mocks/outgoing.fixtures";
import {
  DEFAULT_CONTROLS,
  getMockControls,
  type MockControls,
  setMockControls,
} from "@/lib/mock/controls";
import { SessionProvider, SessionScopeProvider } from "@/lib/session";
import { buildMe } from "@/lib/session/mocks/build-me";
import { NORTH } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";
import { StoreRegistryProvider } from "@/lib/store";
import { ToastProvider } from "@/lib/toasts";

import { ConfirmSendDialog } from "@/components/overlays/confirm-send-dialog";
import { rejectWords } from "@/components/overlays/reject-test-kit";

MotionGlobalConfig.skipAnimations = true;
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => undefined;
Element.prototype.scrollIntoView ??= () => undefined;

export const sendWords = (type: SendSubjectType = "external_reply") =>
  sendText(rejectWords, type);

export const setSendControls = (next: Partial<MockControls> = {}) =>
  setMockControls({ ...DEFAULT_CONTROLS, workspaceId: NORTH.id, ...next });

type RenderSend = {
  decide?: SendDecide;
  secondary?: "back" | "cancel";
  subjectType?: SendSubjectType;
  approvalId?: string;
};

export function renderSend(options: RenderSend = {}) {
  const { subjectType = "external_reply", secondary = "cancel" } = options;
  const controls = getMockControls();
  const me = buildMe({
    preset: controls.rolePreset,
    workspaceId: NORTH.id,
    release: controls.release,
  });
  const fake = fakeSession(me);
  const decide: SendDecide =
    options.decide ?? vi.fn(async () => ({ ok: true as const, data: null }));
  const onClose = vi.fn<(close: SendClose) => void>();
  const opening = {
    approvalId: options.approvalId ?? REGULATOR_APPROVAL_ID,
    subjectType,
    secondary,
  };
  const view = render(
    <LazyMotion features={domAnimation} strict>
      <SessionProvider service={fake.service}>
        <ToastProvider>
          <StoreRegistryProvider scope={NORTH.id}>
            <SessionScopeProvider scope={{ workspaceId: NORTH.id }}>
              <ConfirmSendDialog
                opening={opening}
                words={sendWords(subjectType)}
                decide={decide}
                onClose={onClose}
              />
            </SessionScopeProvider>
          </StoreRegistryProvider>
        </ToastProvider>
      </SessionProvider>
    </LazyMotion>,
  );
  return { ...view, decide, onClose };
}
// Test kit for O6: its real words from the message file, the mock controls at the north workspace, and the dialog inside its providers.
