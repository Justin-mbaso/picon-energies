import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/admin", destination: "/admin/index.html", permanent: false }];
  },
  async headers() {
    return [{ source: "/uploads/insights/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Content-Security-Policy", value: "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox" },
    ] }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i0.wp.com", pathname: "/flx.ng/wp-content/uploads/**" },
      { protocol: "https", hostname: "solarvillage.africa", pathname: "/media/catalog/product/**" },
      { protocol: "https", hostname: "inverterdeye.vn", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "deye.com", pathname: "/wp-content/uploads/**" },
    ],
  },
};

export default nextConfig;
