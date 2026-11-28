/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully static export: `npm run build` writes the site to ./out
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  // Optional: set NEXT_BASE_PATH=/hyperv-guide at build time to host under a sub-path.
  basePath: process.env.NEXT_BASE_PATH || '',
}

export default nextConfig
