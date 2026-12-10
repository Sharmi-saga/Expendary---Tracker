/** @type {import('next').NextConfig} */
const nextConfig = {
  // Locally, dev and production builds use separate folders so they never clash.
  // Hosting platforms such as Vercel expect the standard ".next" folder.
  distDir:
    process.env.VERCEL || process.env.NODE_ENV === 'development'
      ? '.next'
      : '.next-production',
  reactStrictMode: false,
  images: {
    domains: ['images.unsplash.com', 'localhost'],
  },
};

export default nextConfig;
