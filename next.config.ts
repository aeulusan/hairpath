import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The default Vercel hostname served a full indexable copy of the site.
  // API routes are left alone so anything calling them there keeps working.
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "hairpath.vercel.app" }],
        destination: "https://www.hairpath.io/",
        permanent: true,
      },
      {
        source: "/:path((?!api/).+)",
        has: [{ type: "host", value: "hairpath.vercel.app" }],
        destination: "https://www.hairpath.io/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
