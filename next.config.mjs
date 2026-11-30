/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // node:sqlite is a built-in Node module used by the server-only data layer.
  serverExternalPackages: ["node:sqlite"],
};

export default nextConfig;
