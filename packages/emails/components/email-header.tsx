import { Column, Img, Row, Section, Text } from "react-email";

export const OPERATOR_LOGO_SRC = "cid:operator-logo";
export const CELLSCRIBE_LOGO_SRC = "cid:cellscribe-logo";

export type EmailHeaderProps = { variant: "cellscribe"; name: string; hasLogo?: boolean } | { variant: "workspace"; name: string; hasLogo: boolean };

function renderMark(props: EmailHeaderProps) {
  if (props.variant === "cellscribe") {
    if (props.hasLogo === false) return null;
    return <Img src={CELLSCRIBE_LOGO_SRC} alt="" width={30} height={30} className="block h-logo-sm w-logo-sm rounded-sm" />;
  }
  if (!props.hasLogo) return null;
  return <Img src={OPERATOR_LOGO_SRC} alt="" height={40} className="block h-logo w-auto max-w-brand-logo" />;
}

export function EmailHeader(props: EmailHeaderProps) {
  const nameClass = props.variant === "cellscribe" ? "text-wordmark" : "text-card-heading";
  const mark = renderMark(props);
  return (
    <Section className="mb-4 border-0 border-b border-solid border-border pb-4">
      <Row>
        {mark === null ? null : <Column className="w-auto pe-3 align-middle">{mark}</Column>}
        <Column className="w-full align-middle">
          <Text data-brand-name="true" className={`m-0 text-text ${nameClass}`}>
            {props.name}
          </Text>
        </Column>
      </Row>
    </Section>
  );
}
// The email header: CellScribe's mark (or its name alone) and wordmark, or the operator's logo and workspace name, over a hairline.
