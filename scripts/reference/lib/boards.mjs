const ENTITIES = { "&quot;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#39;": "'" };

export function decodeEntities(text) {
  return text.replace(/&quot;|&amp;|&lt;|&gt;|&#39;/g, (entity) => ENTITIES[entity]);
}

export function slugify(name) {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function listBoards(template) {
  const pattern = /<h2>([^<]*)<\/h2><iframe src="about:blank#([0-9a-f-]+)"[^>]*width="(\d+)" height="(\d+)"/g;
  return [...template.matchAll(pattern)].map((match) => {
    const name = decodeEntities(match[1]);
    const id = /^[A-K]\d+ · /.test(name) ? name.split(" · ")[0] : null;
    return {
      id,
      name,
      slug: slugify(name),
      kind: id ? "screen" : "foundation",
      width: Number(match[3]),
      height: Number(match[4]),
      pageId: match[2],
    };
  });
}

function unique(matches) {
  return [...new Set([...matches].map((match) => match[1]))];
}

export function splitStyles(html) {
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]);
  return { shared: styles[0] ?? "", fonts: styles[1] ?? "", local: styles[2] ?? "" };
}

function readSettings(html) {
  const match = html.match(/data-props="([^"]*)"/);
  const props = match ? JSON.parse(decodeEntities(match[1])) : {};
  const settings = {};
  for (const [key, value] of Object.entries(props)) {
    if (!key.startsWith("$")) settings[key] = { options: value.options, default: value.default };
  }
  return settings;
}

export function describeBoard(html) {
  const local = splitStyles(html).local;
  return {
    title: (html.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "",
    settings: readSettings(html),
    conditions: unique(html.matchAll(/<sc-if value="\{\{\s*(\w+)\s*\}\}"/g)),
    actions: unique(html.matchAll(/sc-camel-on-(?:click|submit)="\{\{\s*(\w+)\s*\}\}"/g)),
    links: unique(html.matchAll(/href="(\w+)\.dc\.html"/g)),
    localClasses: unique(local.matchAll(/\.([a-z][\w-]*)(?=[\s{,:.>])/g)),
  };
}

export function linkName(title) {
  return title
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
}
// Lists the boards in the export and reads each board's settings, conditions, actions and links.
