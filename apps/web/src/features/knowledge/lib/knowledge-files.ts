export const KNOWLEDGE_MAX_BYTES = 20 * 1024 * 1024;

export const KNOWLEDGE_ACCEPT =
  ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

const EXTENSIONS = [".pdf", ".docx", ".txt"];

export type FileProblem = "type" | "size";

export function fileProblem(file: File): FileProblem | null {
  const name = file.name.toLowerCase();
  if (!EXTENSIONS.some((extension) => name.endsWith(extension))) return "type";
  if (file.size > KNOWLEDGE_MAX_BYTES) return "size";
  return null;
}
// D12's advisory file checks (D12-Q2 (a), contract 14): PDF, Word or plain text up to 20 MB; the API's 413 and 415 are the real ones.
