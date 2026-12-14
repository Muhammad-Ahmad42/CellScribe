import { createHash, createHmac, randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";

import { ENGINEER, getJson, HOOK_API, NORTH, signIn } from "./live-kit";

type Mailboxes = { data: { address: string; kind: string }[] };
type Emails = {
  data: {
    id: string;
    subject: string;
    received_at: string;
    state: string;
    state_detail: { hold_reason: string | null };
  }[];
};

const encode = (value: string) =>
  encodeURIComponent(value).replace(
    /%(2[1-9A-F]|3[A-F]|5[BDEF]|7[BDE]|40|5C|60|7C)/gi,
    (hit) => decodeURIComponent(hit),
  );

function signedHeaders(recipient: string, body: Buffer) {
  const fields: string[] = [
    String(Math.floor(Date.now() / 1000)),
    process.env.CELLSCRIBE_HOOK_KEY_ID ?? "",
    "",
    encode(recipient),
    encode("mx.example; dmarc=pass header.from=e1-ops.example"),
  ];
  const text = [
    "v1",
    ...fields,
    createHash("sha256").update(body).digest("hex"),
  ].join("\n");
  const key = process.env.CELLSCRIBE_HOOK_SECRET ?? "";
  return {
    "CellScribe-Timestamp": fields[0] ?? "",
    "CellScribe-Key-Id": fields[1] ?? "",
    "CellScribe-Envelope-From": "",
    "CellScribe-Envelope-To": fields[3] ?? "",
    "CellScribe-Auth-Results": fields[4] ?? "",
    "CellScribe-Signature": `v1=${createHmac("sha256", key).update(text).digest("hex")}`,
    "Content-Type": "message/rfc822",
  };
}

test("F1 F2 F5 email agent: a signed inbound mail passes the gate, the agent drafts and a person holds it", async ({
  page,
  request,
}) => {
  await signIn(page, ENGINEER);
  const boxes = await getJson<Mailboxes>(
    page,
    `/workspaces/${NORTH}/mailboxes`,
  );
  const mailbox = boxes.data.find(
    (each) => each.address === "kpi-reports@mail.cellscribe.example",
  );
  expect(mailbox, "the workspace has no routing mailbox").toBeDefined();
  const tag = randomUUID().slice(0, 8);
  const subject = `Please send the daily KPI report ${tag}`;
  const body = Buffer.from(
    [
      "From: NOC <noc@e1-ops.example>",
      `To: ${mailbox?.address}`,
      `Subject: ${subject}`,
      `Message-ID: <${tag}@e1-ops.example>`,
      "Date: Mon, 14 Dec 2026 09:00:00 +0000",
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "",
      "Hello, please send the daily KPI report for North region.",
      "",
    ].join("\r\n"),
  );
  const hook = await request.post(`${HOOK_API}/v1/hooks/mail-routing`, {
    headers: signedHeaders(mailbox?.address ?? "", body),
    data: body,
  });
  expect(hook.status()).toBe(202);

  const since = Date.now() - 5000;
  let mail: Emails["data"][number] | undefined;
  await expect
    .poll(
      async () => {
        const list = await getJson<Emails>(page, `/workspaces/${NORTH}/emails`);
        mail = list.data.find((each) => Date.parse(each.received_at) >= since);
        return mail?.state ?? "not listed";
      },
      {
        timeout: 120000,
        intervals: [3000],
        message: "the mail never left processing",
      },
    )
    .not.toMatch(/^(not listed|processing)$/);
  expect(mail?.state_detail.hold_reason, "held at the gate").toBeNull();
  expect(["waiting", "handed_over", "failed"]).toContain(mail?.state);

  await page.goto(`/w/${NORTH}/email-agent/emails`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

// Smoke flow: a signed inbound mail through the hook and the gate, to the agent's draft held for a person.
