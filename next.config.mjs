/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  compress: true, // Enable gzip compression for all responses

  images: {
    // unoptimized: false lets Next.js still proxy/optimize non-Bunny remote
    // images (e.g. Unsplash, Google avatars, Stripe). Bunny CDN images
    // already arrive pre-optimized via the Bunny Optimizer query params, so
    // Next.js mostly just passes those through.
    unoptimized: false,
    // Serve AVIF first (best compression), fall back to WebP
    formats: ['image/avif', 'image/webp'],
    // Cache transformed images for 7 days
    minimumCacheTTL: 604800,
    // Device sizes cover mobile → desktop breakpoints
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    // Explicit sizes used in property cards and thumbnails
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 600],
    remotePatterns: [
      {
        // Bunny CDN Pull Zone default hostname (e.g. propertyme.b-cdn.net)
        // and Bunny Stream video CDN hostname (e.g. vz-xxxxx.b-cdn.net) —
        // both end in .b-cdn.net.
        protocol: 'https',
        hostname: '*.b-cdn.net',
        pathname: '/**',
      },
      {
        // If a custom domain is mapped to the Bunny Pull Zone
        // (e.g. cdn.propertyme.sg), add it here explicitly:
        // { protocol: 'https', hostname: 'cdn.propertyme.sg', pathname: '/**' },
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.stripe.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'randomuser.me',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
    ],
  },

  // Security headers (omit HSTS in dev — it can confuse browsers on http://localhost)
  headers: async () => {
    const baseHeaders = [
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        key: "X-XSS-Protection",
        value: "1; mode=block",
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "geolocation=(), microphone=(), camera=()",
      },
    ];

    if (process.env.NODE_ENV === "production") {
      baseHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains; preload",
      });
    }

    return [
      {
        source: "/:path*",
        headers: baseHeaders,
      },
    ];
  },
};

export default nextConfig;
