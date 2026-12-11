import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // no generated AGENTS.md in the repository
  experimental: { agentUpgrade: false },
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ["libsql", "@libsql/client"],
  // card routes read the Hebrew font from disk
  outputFileTracingIncludes: { "/**/opengraph-image*": ["./assets/fonts/Alef-Bold.ttf", "./assets/fonts/FrankRuhlLibre-Black.ttf"] },
};

export default nextConfig;
