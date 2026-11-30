import type { NextConfig } from "next";

// GitHub Pages のサブパス (例: /hiroshima-trip) で公開する場合は
// NEXT_PUBLIC_BASE_PATH=/hiroshima-trip を指定してビルドする。
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
