import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the small "N" badge during development (errors still pop up).
  devIndicators: false,
  // Let phones and other devices on your home Wi-Fi open the app during development.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
