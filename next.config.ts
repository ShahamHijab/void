import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // three.js ships ESM; let Next transpile it so the R3F stack bundles cleanly
  transpilePackages: ["three"],
};

export default nextConfig;
