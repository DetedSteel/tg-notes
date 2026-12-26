import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import path from "node:path";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/_app/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ["@tg-notes/db", "@tg-notes/shared"],
  serverExternalPackages: ["postgres", "ioredis", "bullmq"],
  outputFileTracingRoot: path.join(__dirname, "../.."),
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default function config(phase: string) {
  return withNextIntl({
    ...nextConfig,
    // Building production must not replace chunks served by a running dev server.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  });
}
