import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  serverExternalPackages: ['groq-sdk'],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
