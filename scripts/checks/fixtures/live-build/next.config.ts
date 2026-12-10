import type { NextConfig } from "next";

import { PAGE_EXTENSIONS, sourceAliases } from "../../apps/web/src/config/data-source";

const config: NextConfig = {
  distDir: process.env.CELLSCRIBE_DIST_DIR || ".next",
  pageExtensions: PAGE_EXTENSIONS,
  productionBrowserSourceMaps: true,
  turbopack: { resolveAlias: sourceAliases() },
  typescript: { ignoreBuildErrors: true },
};

export default config;
// The proof app's settings, built from build/live-proof: the web app's own page extensions and data source aliases.
