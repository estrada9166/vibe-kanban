import path from "path";
import type { NextConfig } from "next";

const workspaceRoot = path.resolve(process.cwd(), "..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: workspaceRoot,
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: workspaceRoot,
  },
};

export default nextConfig;
