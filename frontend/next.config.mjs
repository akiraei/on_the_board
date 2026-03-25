/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Static export - no SSR
  reactStrictMode: true,
  images: {
    unoptimized: true, // Required for static export
  },
  trailingSlash: true, // Better for static hosting
};

export default nextConfig;
