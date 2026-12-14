import { ProblemError } from "@/lib/http/problem";
import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { runMock } from "@/lib/mock/run-mock";

import {
  deviceCodeFixtures,
  enrolmentFixtures,
} from "../mocks/enrolment.fixtures";
import { normaliseCode } from "../schemas/code";
import type { DeviceEnrolled, DeviceEnrolment } from "../schemas/enrolment";

type EnrolRequest = {
  server: string;
  body: DeviceEnrolment;
  accessToken: string;
  idempotencyKey: string;
};

export async function enrolDevice({
  body,
}: EnrolRequest): Promise<DeviceEnrolled> {
  const answer = await runMock(() => enrolmentFixtures.hamzaPixel8, {
    error: problemFixtures.serverError,
    offline: problemFixtures.offline,
    noPermission: problemFixtures.enrolNotAllowed,
    rateLimited: problemFixtures.rateLimited,
    signInTooOld: problemFixtures.signInTooOld,
    signInExpired: problemFixtures.signInExpired,
  });
  const code = normaliseCode(body.code);
  if (code === normaliseCode(deviceCodeFixtures.notAccepted))
    throw new ProblemError(problemFixtures.deviceCodeInvalid);
  if (code === normaliseCode(deviceCodeFixtures.otherPerson))
    throw new ProblemError(problemFixtures.deviceCodeOtherPerson);
  return answer;
}
// POST /v1/devices on mock data: FAKE-2026 enrols, FAKE-0000 is not accepted, FAKE-7777 is someone else's, and the scenarios' refusals.
