import { onMockControlsChanged } from "@/lib/mock";

import { changeNow } from "../mocks/change-detail-mock";
import {
  VERIFICATION_SOURCE,
  verificationRead,
} from "../mocks/verification-mock-read";
import { onFinished } from "../mocks/verification-mock-state";
import type { ChangeDetailService } from "./change-detail-service";

export const changeDetailService: ChangeDetailService = {
  getChange: (workspaceId, changeId) =>
    verificationRead(workspaceId, () => changeNow(changeId)),
  subscribe(listener) {
    const stopControls = onMockControlsChanged(listener, VERIFICATION_SOURCE);
    const stopFinished = onFinished(listener);
    return () => {
      stopControls();
      stopFinished();
    };
  },
};
// The mock change read (D10 §6): the change under the changes source's scenario and variant, refreshed when a rerun finishes.
