const THEME_SELECTORS = {
  light: ':root, [data-theme="light"]',
  dark: '[data-theme="dark"]',
  onImage: ".cs-on-image",
};

const GROUPS = [
  ["space", /^--space-/],
  ["radius", /^--radius-/],
  ["duration", /^--dur-/],
  ["font", /^--font-/],
  ["shadow", /^--shadow-/],
  ["blur", /^--blur-/],
];

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function readDeclarations(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const tokens = {};
  for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[name] = value.trim();
  }
  return tokens;
}

function resolveValue(value, tokens, depth = 0) {
  if (depth > 8) return value;
  return value.replace(/var\((--[\w-]+)\)/g, (whole, name) =>
    tokens[name] ? resolveValue(tokens[name], tokens, depth + 1) : whole,
  );
}

function groupOf(name) {
  const found = GROUPS.find(([, pattern]) => pattern.test(name));
  return found ? found[0] : "colour";
}

function describe(tokens, scope = tokens) {
  const described = {};
  for (const [name, value] of Object.entries(tokens)) {
    const resolved = resolveValue(value, scope);
    described[name] = { group: groupOf(name), value, ...(resolved === value ? {} : { resolved }) };
  }
  return described;
}

export function readTokens(rawCss, source) {
  const css = stripComments(rawCss);
  const light = readDeclarations(css, THEME_SELECTORS.light);
  const darkOnly = readDeclarations(css, THEME_SELECTORS.dark);
  const dark = { ...light, ...darkOnly };
  const onImage = readDeclarations(css, THEME_SELECTORS.onImage);
  return {
    source,
    defaultTheme: "dark",
    themes: {
      dark: { label: "Midnight", selector: THEME_SELECTORS.dark, tokens: describe(dark) },
      light: { label: "Daylight", selector: THEME_SELECTORS.light, tokens: describe(light) },
    },
    sameInBothThemes: Object.keys(light).filter((name) => resolveValue(light[name], light) === resolveValue(dark[name], dark)),
    onImage: { selector: THEME_SELECTORS.onImage, appliesTo: "dark", tokens: describe(onImage, { ...dark, ...onImage }) },
  };
}
// Reads both token sets and the on-image overrides from the shared stylesheet.
