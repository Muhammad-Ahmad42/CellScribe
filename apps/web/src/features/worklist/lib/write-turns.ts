export type TakeTurn = <T>(run: () => Promise<T>) => Promise<T>;

export function createTurns(): TakeTurn {
  let last: Promise<unknown> = Promise.resolve();
  return (run) => {
    const next = last.then(run);
    last = next.catch(() => undefined);
    return next;
  };
}
// Writes to one note, one after the other, so a tick and a save never meet each other's version.
