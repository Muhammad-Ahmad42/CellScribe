import { Text } from "react-native";

import { ActionBar } from "@/components/action-bar";
import { Screen } from "@/components/screen";

import { EnrolmentHead } from "./enrolment-head";

type StepButton = { label: string; onPress: () => void };

type FullStepProps = {
  title: string;
  line: string;
  extra?: string;
  note?: string;
  primary: StepButton;
  secondary?: StepButton;
};

export function FullStep({
  title,
  line,
  extra,
  note,
  primary,
  secondary,
}: FullStepProps) {
  return (
    <Screen bar={<ActionBar primary={primary} secondary={secondary} />}>
      <EnrolmentHead title={title} line={line} />
      {extra ? (
        <Text className="text-body-mobile text-text-muted">{extra}</Text>
      ) : null}
      {note ? <Text className="text-meta text-text-muted">{note}</Text> : null}
    </Screen>
  );
}
// A K1 step that is only its head and lines, with its buttons in the bar: no screen lock, too old, not a field engineer, expired.
