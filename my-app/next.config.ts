import type { NextConfig } from "next";

const userService = process.env.USER_SERVICE_INTERNAL_URL;
const chatService = process.env.CHAT_SERVICE_INTERNAL_URL;

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/chat-service/:path*",
        destination: `${chatService}/:path*`,
      },
      {
        source: "/user-service/:path*",
        destination: `${userService}/:path*`,
      },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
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
