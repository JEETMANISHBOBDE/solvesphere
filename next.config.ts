import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Let the dev server accept HMR connections from both loopback spellings.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
