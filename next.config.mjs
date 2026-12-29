const isDev = process.env.NODE_ENV === 'development';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : '';

// Google's sign-in button
const google = 'https://accounts.google.com/gsi/';

const contentSecurityPolicy = [
  "default-src 'self'",
  // React needs eval in development only
  `script-src 'self' 'unsafe-inline' ${google}client${isDev ? " 'unsafe-eval'" : ''}`,
  `style-src 'self' 'unsafe-inline' ${google}style`,
  // Admins can set a tool's image and icon to any https address
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `frame-src ${google}`,
  `connect-src 'self' ${google} ${supabaseOrigin} ${supabaseOrigin.replace(/^http/, 'ws')}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The development badge covers the first item of the navigation bar on phones. Errors still show
  devIndicators: false,
  output: 'standalone',
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(), payment=(), usb=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
