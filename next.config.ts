import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build a new release alongside the directory used by a running local server.
  distDir: process.env.ERP_PARALLEL_BUILD === "true" ? ".next/release" : ".next",
};

export default nextConfig;
