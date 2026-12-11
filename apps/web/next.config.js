import process from "node:process";

/** @type {import('next').NextConfig} */
const gatewayOrigin = new URL(
  process.env.MEDIA_API_ORIGIN ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:3001/api/v1",
).origin;

const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/photo-*",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/media/:path*",
        destination: `${gatewayOrigin}/media/:path*`,
      },
    ];
  },
};

export default nextConfig;
