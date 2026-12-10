type Person = { external: boolean };

type Lists = { to: readonly Person[]; cc: readonly Person[] };

export function hasExternalPerson(lists: Lists): boolean {
  return [...lists.to, ...lists.cc].some(({ external }) => external);
}
// Whether any recipient is outside the company, which sends the decision through O6 whatever the reply's kind (P66 review N4).
