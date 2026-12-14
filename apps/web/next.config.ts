import path from "node:path";

import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { PAGE_EXTENSIONS, sourceAliases } from "./src/config/data-source";

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), display-capture=(), browsing-topics=()",
  },
];

const noReferrer = [{ key: "Referrer-Policy", value: "no-referrer" }];

const LINK_PAGES = [
  "/invitations/:token",
  "/verify-email",
  "/reset-password/:token",
  "/sign-in",
  "/session-expired",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  distDir: process.env.CELLSCRIBE_DIST_DIR || ".next",
  ...(process.env.CELLSCRIBE_STANDALONE === "1"
    ? {
        output: "standalone" as const,
        outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
      }
    : {}),
  devIndicators: false,
  pageExtensions: PAGE_EXTENSIONS,
  productionBrowserSourceMaps:
    process.env.CELLSCRIBE_BROWSER_SOURCE_MAPS === "1",
  turbopack: { resolveAlias: sourceAliases() },
  transpilePackages: ["@cellscribe/contracts", "@cellscribe/tokens"],
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 1280, 1920, 2560],
    localPatterns: [{ pathname: "/_next/static/media/**", search: "" }],
  },
  poweredByHeader: false,
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/auth/:step(sign-in|callback|sign-out)",
          destination: "/api/auth/:step",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      ...LINK_PAGES.map((source) => ({ source, headers: noReferrer })),
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
// Next.js settings: strict mode, the data source aliases, no powered-by header, the security headers, no referrer on link pages.
