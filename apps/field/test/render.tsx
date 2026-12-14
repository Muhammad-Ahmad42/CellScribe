import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { IntlProvider } from "use-intl";

import messages from "../messages/en.json";

const METRICS = { frame: { x: 0, y: 0, width: 412, height: 915 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export function withCopy(element: ReactElement) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntlProvider locale="en-GB" messages={messages} timeZone="Asia/Riyadh">
        {element}
      </IntlProvider>
    </SafeAreaProvider>
  );
}

export function renderWithCopy(element: ReactElement) {
  return render(withCopy(element));
}
// Renders a component for tests with the English copy, the workspace zone and safe-area metrics of a standard phone.
