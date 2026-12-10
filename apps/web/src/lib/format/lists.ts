const either = new Intl.ListFormat("en-GB", { type: "disjunction" });
const ARTICLE = /^(?:An?|The)(?=\s)/;

export function formatEither(items: readonly string[]): string {
  return either.format(items);
}

export function inSentence(label: string): string {
  return label.replace(ARTICLE, (article) => article.toLowerCase());
}
// Labels put into a sentence (06 §12): alternatives, "Reviewer, Manager or Workspace admin", and "A manager" as "a manager".
