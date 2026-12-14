import { http } from "@/lib/http/client";

import {
  deviceEnrolledSchema,
  type DeviceEnrolled,
  type DeviceEnrolment,
} from "../schemas/enrolment";

type EnrolRequest = {
  server: string;
  body: DeviceEnrolment;
  accessToken: string;
  idempotencyKey: string;
};

export async function enrolDevice({
  server,
  body,
  accessToken,
  idempotencyKey,
}: EnrolRequest): Promise<DeviceEnrolled> {
  const response = await http.post<unknown>("/v1/devices", body, {
    baseURL: server,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Idempotency-Key": idempotencyKey,
    },
  });
  return deviceEnrolledSchema.parse(response.data);
}
// POST /v1/devices at the chosen server (enrolDevice in the contract), with the Keycloak bearer, an Idempotency-Key and X-App-Version.
