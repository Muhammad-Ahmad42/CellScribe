import { basename, extname, relative, sep } from "node:path";

import { COPY_JSON_PATHS, DOCUMENTS, EXEMPT_PATHS, FAMILIES, HASH_NAMES, INLINE_STYLE_ALLOWED, PRODUCT_PATHS, STYLE_PATHS, TEST_PATHS, TOKEN_FILES, UI_PATHS } from "../config.mjs";

function familyOf(name, ext) {
  if (HASH_NAMES.includes(name)) return "hash";
  const found = Object.entries(FAMILIES).find(([, extensions]) => extensions.includes(ext));
  return found ? found[0] : null;
}

export function describeFile(absolutePath, root) {
  const path = relative(root, absolutePath).split(sep).join("/");
  const name = basename(path);
  const ext = extname(name).toLowerCase();
  const matches = (patterns) => patterns.some((pattern) => pattern.test(path));
  return {
    path,
    name,
    ext,
    skip: path.startsWith("..") || matches(EXEMPT_PATHS),
    family: familyOf(name, ext),
    isTest: matches(TEST_PATHS),
    isProduct: matches(PRODUCT_PATHS),
    isUi: matches(UI_PATHS),
    isTokenFile: matches(TOKEN_FILES),
    isDocument: DOCUMENTS.includes(ext),
    isCopyJson: ext === ".json" && matches(COPY_JSON_PATHS),
    inlineStyleAllowed: matches(INLINE_STYLE_ALLOWED),
    isStyleFile: matches(STYLE_PATHS),
  };
}
// Describes a file for the rule checks: its language family and which rules apply to its path.
