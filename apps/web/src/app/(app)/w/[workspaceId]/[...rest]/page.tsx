import { notFound } from "next/navigation";

export default function UnknownPage(): never {
  notFound();
}
// Any address under this layout with no route of its own: raises A9, which this layout's not-found.tsx shows in the frame (06 Q23).
