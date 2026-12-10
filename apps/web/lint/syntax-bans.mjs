export const ROLES =
  "org_admin|workspace_admin|manager|reviewer|engineer|field_engineer|care_agent|viewer";
export const GLOBALS = "window|globalThis|self";

export const ban = (message, ...selectors) => ({
  selector: selectors.join(", "),
  message,
});

const named = (node, field, pattern) => [
  `${node}[${field}.name=/^(${pattern})$/i]`,
  `${node}[${field}.value=/^(${pattern})$/i]`,
];
const assigned = (pattern) => [
  `AssignmentExpression > MemberExpression.left[property.name=/^(${pattern})$/i]`,
  `AssignmentExpression > MemberExpression.left[property.value=/^(${pattern})$/i]`,
];
const attribute = (pattern) =>
  `CallExpression[callee.property.name=/^setAttribute(NS)?$/] > Literal.arguments[value=/^(${pattern})$/i]`;
const rootPath = (parent) => [
  `${parent} > Literal[value=/^\\//]`,
  `${parent} > TemplateLiteral > TemplateElement:first-child[value.raw=/^\\//]`,
  `${parent} > BinaryExpression > Literal.left[value=/^\\//]`,
];

const HTML = "Only SafeEmailBody shows HTML, in a sandboxed frame (06d L10).";
const AUTHORIZATION =
  "No Authorization header in browser code; the web tier forwards the token (06d L9).";

export const SYNTAX_BANS = {
  authorization: {
    syntax: [
      ban(
        AUTHORIZATION,
        "Literal[value=/^authorization$/i]",
        "TemplateElement[value.raw=/^authorization$/i]",
        "Property[key.name=/^authorization$/i]",
        "MemberExpression[property.name=/^authorization$/i]",
      ),
    ],
  },
  srcDoc: {
    syntax: [
      ban(
        HTML,
        "JSXAttribute[name.name=/^srcdoc$/i]",
        ...named("Property", "key", "srcdoc"),
        ...assigned("srcdoc"),
        attribute("srcdoc"),
      ),
    ],
  },
  html: {
    syntax: [
      ban(
        HTML,
        ...named(
          "Property",
          "key",
          "dangerouslySetInnerHTML|innerHTML|outerHTML",
        ),
        ...assigned("innerHTML|outerHTML"),
        "CallExpression[callee.property.name=/^(insertAdjacentHTML|createContextualFragment|setHTMLUnsafe|parseHTMLUnsafe)$/]",
        "MemberExpression[object.name='document'][property.name=/^(write|writeln)$/]",
        "MemberExpression[object.property.name='document'][property.name=/^(write|writeln)$/]",
        "JSXAttribute[name.name='sandbox'] Literal[value=/allow-(scripts|same-origin)/]",
        "JSXAttribute[name.name='sandbox'] TemplateElement[value.raw=/allow-(scripts|same-origin)/]",
      ),
    ],
  },
  style: {
    syntax: [
      ban(
        "No inline style except computed chart geometry in components/data-viz (CLAUDE.md rule 5; P134).",
        "JSXAttribute[name.name='style']",
        "JSXSpreadAttribute Property[key.name='style']",
        "CallExpression[callee.name='createElement'] Property[key.name='style']",
        "CallExpression[callee.property.name='createElement'] Property[key.name='style']",
      ),
    ],
  },
  role: {
    syntax: [
      ban(
        "Never name a role in app code; read capabilities (06d L7, 06 §2.1).",
        `Literal[value=/^(${ROLES})$/]`,
        `TemplateElement[value.raw=/^(${ROLES})$/]`,
      ),
    ],
  },
  href: {
    syntax: [
      ban(
        "Build internal paths with hrefFor (06d L11).",
        ...rootPath("JSXAttribute[name.name='href']"),
        ...rootPath("JSXAttribute[name.name='href'] > JSXExpressionContainer"),
        "JSXAttribute[name.name='href'] Property[key.name='pathname'] > Literal[value=/^\\//]",
        ...rootPath(
          "CallExpression[callee.property.name=/^(push|replace|prefetch)$/]",
        ),
        ...rootPath(
          "CallExpression[callee.name=/^(redirect|permanentRedirect)$/]",
        ),
      ),
    ],
  },
};
// The syntax bans of 06d L7, L9 (the Authorization header), L10 and L11, keyed so an exception lifts one.
