import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["googleapis", "@google-cloud/storage"],
};

export default nextConfig;
