import { Section, Text } from "react-email";

export interface FactRow {
  label: string;
  value: string;
}

export interface FactTableProps {
  rows: readonly FactRow[];
  numeric?: boolean;
  zoneLine?: string;
  moreLine?: string;
}

const cellStack = "max-narrow:block max-narrow:w-full";
const valueStack = "max-narrow:text-start";

function renderMeta(text: string | undefined) {
  if (text === undefined) return null;
  return (
    <Text data-text-line="true" className="m-0 mt-2 text-meta text-text-muted">
      {text}
    </Text>
  );
}

export function FactTable({ rows, numeric = false, zoneLine, moreLine }: FactTableProps) {
  const valueAlign = numeric ? "text-end" : "text-start";
  return (
    <Section data-text-block="true" className="mt-4">
      <table data-facts="true" className="w-full border-collapse" cellPadding={0} cellSpacing={0}>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} data-fact="row">
              <th scope="row" data-fact="label" className={`w-2/5 py-1 pe-3 text-start align-top text-secondary text-text-muted ${cellStack}`}>
                {row.label}
              </th>
              <td data-fact="value" className={`py-1 align-top text-prose text-text tabular-nums break-words ${valueAlign} ${cellStack} ${valueStack}`}>
                {row.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {renderMeta(moreLine)}
      {renderMeta(zoneLine)}
    </Section>
  );
}
// Facts as a data table of label and value rows with row headers, stacking under 480, then a count of rows left out and the time-zone line.
