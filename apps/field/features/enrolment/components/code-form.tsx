import { Controller, useForm } from "react-hook-form";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { Input } from "@/components/input";
import { ListRow } from "@/components/list-row";
import { Screen } from "@/components/screen";

import {
  useEnrolment,
  useEnrolmentActions,
  useWaitCountdown,
} from "../hooks/use-enrolment";
import { groupCode } from "../schemas/code";
import { hostOf } from "../schemas/field-config";
import { EnrolmentBanner } from "./enrolment-banner";
import { EnrolmentHead } from "./enrolment-head";
import { FullStep } from "./full-step";

export function CodeForm() {
  const t = useTranslations("enrolment.code");
  const full = useTranslations("enrolment.full");
  const actions = useEnrolmentActions();
  useWaitCountdown();
  const state = useEnrolment((current) => current);
  const { control, handleSubmit } = useForm({
    defaultValues: { code: state.code },
  });
  const name = state.signedIn?.name ?? "";
  if (state.fullStep === "notFieldEngineer") {
    return (
      <FullStep
        title={full("notFieldEngineerTitle")}
        line={full("notFieldEngineerLine", { name })}
        primary={{
          label: t("useAnotherAccount"),
          onPress: () => void actions.switchAccount(),
        }}
      />
    );
  }
  const submit = handleSubmit(({ code }) =>
    state.needsSignIn ? actions.signInAgain(code) : actions.enrol(code),
  );
  const waiting = state.waitSeconds !== null;
  const values = {
    serverName: state.config?.server_name ?? hostOf(state.server),
    name,
    seconds: state.waitSeconds ?? 0,
  };
  const bar = (
    <ActionBar
      primary={{
        label: state.needsSignIn ? t("signInAgain") : t("enrol"),
        onPress: () => void submit(),
        loading: state.busy === "enrolling" || state.busy === "opening",
        disabled: waiting || !state.connected,
        reason: waiting ? t("wait", { seconds: values.seconds }) : undefined,
      }}
    />
  );
  return (
    <Screen keyboard bar={bar}>
      <EnrolmentHead logo={false} title={t("title")} line={t("line")} />
      <ListRow
        title={t("signedInAs", { name })}
        trailing={
          <Button
            kind="tertiary"
            size="sm"
            label={t("useAnotherAccount")}
            onPress={() => void actions.switchAccount()}
          />
        }
      />
      {state.banner ? (
        <EnrolmentBanner
          banner={state.banner}
          values={values}
          action={
            state.banner.key === "otherPerson"
              ? {
                  label: t("useAnotherAccount"),
                  onPress: () => void actions.switchAccount(),
                }
              : undefined
          }
        />
      ) : null}
      <Controller
        control={control}
        name="code"
        render={({ field }) => (
          <Field
            label={t("label")}
            help={t("help")}
            error={state.codeError ? t(state.codeError) : null}
          >
            <Input
              variant="code"
              value={field.value}
              onChangeText={(typed) => field.onChange(groupCode(typed))}
              accessibilityLabel={t("label")}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
              invalid={Boolean(state.codeError)}
              editable={state.busy !== "enrolling"}
              selectTextOnFocus
            />
          </Field>
        )}
      />
    </Screen>
  );
}
// K1's code step: the signed-in person, the one-time code regrouped as typed, and every refusal of the enrolment with its copy.
