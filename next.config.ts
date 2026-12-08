import type { NextConfig } from "next";

// Same security headers the production Canvas deployment ships (tools/build.mjs -> _headers).
const csp = [
  "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://static.cloudflareinsights.com",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.razorpay.com https://canvas-files.tervixa.in https://www.googleapis.com https://raw.githack.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // /demo/N/site/ must keep its trailing slash exactly as the worker redirects it.
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // The demo websites and the worker-served pages set their own headers.
        source: "/((?!demo|price-demos|s/|api).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: csp },
        ],
      },
    ];
  },
};

export default nextConfig;
