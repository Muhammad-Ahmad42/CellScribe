export function FieldMessage({ message }: { message: string }) {
  return <span className="text-meta text-critical">{message}</span>;
}
// A field group's error line (O10 §6): the message in the critical colour, under the controls it names.
