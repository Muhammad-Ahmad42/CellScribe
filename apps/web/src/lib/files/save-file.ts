export interface SavedFile {
  name: string;
  blob: Blob;
}

export function saveFile({ name, blob }: SavedFile) {
  const address = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(address), 0);
}
// Saves a file the API sent through an object URL, revoked on the next task; nothing is kept in browser storage (O9 §6, F6 §7, ADR 0004).
