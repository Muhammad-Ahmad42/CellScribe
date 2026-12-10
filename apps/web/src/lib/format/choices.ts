import { zoneOffset } from "./zone";

export interface ChoiceOption {
  value: string;
  label: string;
}

const COUNTRY_CODES =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  );

export function isCountryCode(code: string): boolean {
  return COUNTRY_CODES.includes(code);
}

export function countryName(code: string, locale = "en"): string {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return names.of(code) ?? code;
}

export function countryOptions(locale = "en"): ChoiceOption[] {
  return COUNTRY_CODES.map((value) => ({
    value,
    label: countryName(value, locale),
  })).sort((one, other) => one.label.localeCompare(other.label, locale));
}

function knownZones(): string[] {
  return Intl.supportedValuesOf("timeZone");
}

export function zoneOptions(now: number): ChoiceOption[] {
  return knownZones().map((zone) => ({
    value: zone,
    label: `${zone} · ${zoneOffset(zone, now)}`,
  }));
}

export function isZone(zone: string): boolean {
  return knownZones().includes(zone);
}

export function browserZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isZone(zone) ? zone : "";
}
// The choice lists of the setup forms (B2, B3): ISO 3166-1 countries by name in the locale, and IANA zones with their offset today.
