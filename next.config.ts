import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Arena previews proxy the development server through an e2b.app origin.
  allowedDevOrigins: ["*.e2b.app", "127.0.0.1"],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
