import type { NextConfig } from "next";
import { securityHeaders } from "./config/security";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Project guidance lives in CLAUDE.md; don't let `next dev` write its own AGENTS.md into the repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(isDev) }];
  },
};

export default nextConfig;
