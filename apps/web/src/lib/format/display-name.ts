const DIRECTION_MARKS = /[؜‎‏‪-‮⁦-⁩]/g;

export function displayName(name: string): string {
  return name.replace(DIRECTION_MARKS, "");
}
// A file name as the screen shows it: without the hidden direction marks that could make it read as another file or day.
