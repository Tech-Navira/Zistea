/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // node:sqlite is a built-in Node module used by the server-only data layer.
  serverExternalPackages: ["node:sqlite"],
  // The ZISTEA asset library ships pre-sized WebP files (30-210 KB each) in
  // public/images/zistea. Serving them directly avoids a runtime image
  // optimizer round-trip, keeps TTFB low and behaves identically in dev,
  // production and on Vercel.
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
