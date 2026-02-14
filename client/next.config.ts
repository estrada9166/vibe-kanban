import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Force webpack instead of Turbopack for production builds.
  // Turbopack cannot resolve packages through pnpm symlinks in monorepos.
  webpack: (config) => config,
};

export default nextConfig;
