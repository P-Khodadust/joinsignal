import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// On your own computer, the API and the dashboard share one .env.
const sharedEnv = "../../.env";
if (existsSync(sharedEnv)) process.loadEnvFile(sharedEnv);

const apiUrl = process.env.API_URL;
if (!apiUrl) throw new Error("Set API_URL to the address of the JoinSignal API");

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Lets the Docker image contain only what the server needs.
  output: "standalone",
  transpilePackages: ["@joinsignal/contract"],
  // The browser talks to the API through this address, so the login cookie is first-party.
  rewrites: async () => [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
  headers: async () => [
    {
      source: "/:path*",
      headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
