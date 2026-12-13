import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Link previews (Zalo, Messenger…) read only <head>, so these get title and description there.
  htmlLimitedBots: /zalo|bot|crawler|spider|preview|externalhit|whatsapp|lighthouse/i,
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
