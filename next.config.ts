import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  redirects() {
    return [{ source: '/products%20copy', destination: '/products', permanent: false }];
  },
  headers() {
    return [{source:'/api/:path*',headers:[{key:'Cache-Control',value:'private, no-store'}]},
      {source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'}]}];
  },
  /* config options here */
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
