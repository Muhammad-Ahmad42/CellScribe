import { readFileSync } from "node:fs";

const base = process.env.CELLSCRIBE_KEYCLOAK_URL ?? "http://localhost:8180";
const realm = process.env.CELLSCRIBE_KEYCLOAK_REALM ?? "cellscribe";
const admin = process.env.CELLSCRIBE_KEYCLOAK_ADMIN_USER;
const adminPassword = process.env.CELLSCRIBE_KEYCLOAK_ADMIN_PASSWORD;
const password = process.env.CELLSCRIBE_DEV_USER_PASSWORD;
const seedPath = new URL("../../infra/seed/cellscribe-seed.json", import.meta.url);

if (!admin || !adminPassword || !password || password.length < 12) {
  process.stderr.write(
    "Set CELLSCRIBE_KEYCLOAK_ADMIN_USER, CELLSCRIBE_KEYCLOAK_ADMIN_PASSWORD and CELLSCRIBE_DEV_USER_PASSWORD (12 characters or more).\n",
  );
  process.exit(1);
}

async function call(path, init, token) {
  const headers = { ...(init.headers ?? {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${base}${path}`, { ...init, headers });
}

async function adminToken() {
  const answer = await call("/realms/master/protocol/openid-connect/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "password",
      client_id: "admin-cli",
      username: admin,
      password: adminPassword,
    }),
  });
  if (!answer.ok) throw new Error(`Admin sign-in failed (${answer.status}).`);
  return (await answer.json()).access_token;
}

function userOf(person) {
  return {
    id: person.id,
    username: person.email,
    email: person.email,
    emailVerified: true,
    enabled: true,
    firstName: person.display_name.split(" ")[0],
    lastName: person.display_name.split(" ").slice(1).join(" "),
    credentials: [{ type: "password", value: password, temporary: false }],
  };
}

async function importUsers(token, people) {
  const answer = await call(
    `/admin/realms/${realm}/partialImport`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ifResourceExists: "SKIP",
        users: people.map(userOf),
      }),
    },
    token,
  );
  const text = await answer.text();
  process.stdout.write(`partial import ${answer.status}: ${text}\n`);
  return answer.ok;
}

const token = await adminToken();
const people = JSON.parse(readFileSync(seedPath, "utf8")).people;
process.exit((await importUsers(token, people)) ? 0 : 1);
// Creates a Keycloak user for each seeded person, using the seeded person id as the Keycloak user id.
