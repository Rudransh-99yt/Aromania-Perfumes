import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Local /public/images PNG assets with unoptimized: true render cleanly on all hosts
    unoptimized: true,
    localPatterns: [
      {
        pathname: "/images/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
