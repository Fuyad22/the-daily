import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // For photo uploads (see src/lib/media/limits.ts). Without this it is 1 MB.
    serverActions: { bodySizeLimit: "4.4mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other site can show this one inside its own page, where a visitor
          // could be tricked into clicking buttons in Studio.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
