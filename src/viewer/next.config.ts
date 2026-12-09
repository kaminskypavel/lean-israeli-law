import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // no generated AGENTS.md in the repository
  experimental: { agentUpgrade: false },
  // the app is one folder of a larger repository
  outputFileTracingRoot: path.join(import.meta.dirname),
  turbopack: { root: path.join(import.meta.dirname) },
  serverExternalPackages: ["libsql", "@libsql/client"],
  // card routes read the Hebrew font from disk
  outputFileTracingIncludes: { "/**/opengraph-image*": ["./assets/fonts/*"] },
};

export default nextConfig;
