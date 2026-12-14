import { Controller, useForm } from "react-hook-form";
import { useTranslations } from "use-intl";

import { ActionBar } from "@/components/action-bar";
import { Field } from "@/components/field";
import { Input } from "@/components/input";
import { Screen } from "@/components/screen";
import { defaultServer } from "@/lib/config/app-config";

import { useEnrolment, useEnrolmentActions } from "../hooks/use-enrolment";
import { EnrolmentHead } from "./enrolment-head";

export function ServerForm({ onBack }: { onBack: () => void }) {
  const t = useTranslations("enrolment.server");
  const actions = useEnrolmentActions();
  const busy = useEnrolment((state) => state.busy === "connecting");
  const error = useEnrolment((state) => state.serverError);
  const { control, handleSubmit } = useForm({ defaultValues: { address: "" } });
  const submit = handleSubmit(({ address }) => actions.connect(address));
  const bar = (
    <ActionBar
      secondary={
        defaultServer
          ? {
              kind: "tertiary",
              label: t("useDefault"),
              onPress: () => void actions.chooseDefaultServer(),
            }
          : undefined
      }
      primary={{
        label: t("connect"),
        onPress: () => void submit(),
        loading: busy,
      }}
    />
  );
  return (
    <Screen keyboard bar={bar}>
      <EnrolmentHead
        logo={false}
        title={t("title")}
        line={t("line")}
        back={{ label: t("back"), onPress: onBack }}
      />
      <Controller
        control={control}
        name="address"
        render={({ field }) => (
          <Field
            label={t("label")}
            help={t("help")}
            error={error ? t(error) : null}
          >
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t("placeholder")}
              accessibilityLabel={t("label")}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              invalid={Boolean(error)}
              editable={!busy}
            />
          </Field>
        )}
      />
    </Screen>
  );
}
// K1's other-server step (P87): the address, checked for https and read for the server's public field settings.
