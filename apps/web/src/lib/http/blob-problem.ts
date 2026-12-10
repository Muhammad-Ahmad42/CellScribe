import { isAxiosError } from "axios";

const JSON_TYPE = /json/i;

export async function withBlobProblem(error: unknown): Promise<unknown> {
  if (!isAxiosError(error) || !error.response) return error;
  const { data } = error.response;
  if (!(data instanceof Blob) || !JSON_TYPE.test(data.type)) return error;
  try {
    error.response.data = JSON.parse(await data.text()) as unknown;
  } catch {
    error.response.data = null;
  }
  return error;
}
// Reads a problem+json answer that arrived as a Blob (a file download's error) back as JSON, so its type, detail and roles are kept.
