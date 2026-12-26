import type { NextConfig } from "next";

// NEXT_PUBLIC_DEMO=1 builds a static site with sample data for GitHub Pages. The normal build is unchanged.
const demo = process.env.NEXT_PUBLIC_DEMO === "1";

const nextConfig: NextConfig = demo
  ? { output: "export", trailingSlash: true, basePath: process.env.BASE_PATH || "" }
  : {};

export default nextConfig;
