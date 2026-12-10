import { Fragment } from "react";

type AddressLineProps = { template: string; address: string };

export function AddressLine({ template, address }: AddressLineProps) {
  const parts = template.split("{email}");
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 ? (
        <span className="font-medium wrap-anywhere text-text">{address}</span>
      ) : null}
      {part}
    </Fragment>
  ));
}
// A line of copy with an address inside it, the address in medium weight and wrapping inside the line (A3 §4, §10, A4 §10).
