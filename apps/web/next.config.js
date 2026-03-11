/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@shipsafe/shared", "@shipsafe/analyzer"],
  experimental: {
    serverComponentsExternalPackages: ["isomorphic-git"],
  },
};

module.exports = nextConfig;
