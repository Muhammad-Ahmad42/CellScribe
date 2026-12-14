import { dataSource } from "@/lib/config/app-config";
import { phoneService as phone } from "@/lib/device/services";

import * as browserDevice from "./browser-sign-in.device";
import * as browserMock from "./browser-sign-in.mock";
import * as enrolmentHttp from "./enrolment-service.http";
import * as enrolmentMock from "./enrolment-service.mock";
import * as configHttp from "./field-config-service.http";
import * as configMock from "./field-config-service.mock";
import * as setupDevice from "./phone-setup.device";
import * as setupMock from "./phone-setup.mock";

const live = dataSource === "http";

export const fieldConfigService = live ? configHttp : configMock;
export const enrolmentService = live ? enrolmentHttp : enrolmentMock;
export const browserSignIn = live ? browserDevice : browserMock;
export const phoneSetup = live ? setupDevice : setupMock;
export const phoneService = phone;
// Picks K1's services for the build's data source: live data reaches the API, Keycloak and the phone itself.
