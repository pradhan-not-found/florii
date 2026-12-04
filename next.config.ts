import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  poweredByHeader: false,
  // The site moved to www.florii.art: the old address forwards every page there for good, so search
  // engines carry its ranking across. Google's verification file stays put so Search Console can
  // still confirm the old address while it moves.
  async redirects() {
    return [
      {
        source: "/:path((?!google2c7138a4605c4b48\\.html$).*)",
        has: [{ type: "host", value: "floriii.vercel.app" }],
        destination: "https://www.florii.art/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
