import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";

const isDevelopment = process.env.NODE_ENV === "development";

const verificationSecurityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
      `connect-src 'self'${isDevelopment ? " ws:" : ""}`,
      "manifest-src 'self'",
      ...(isDevelopment ? [] : ["upgrade-insecure-requests"]),
    ].join("; "),
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
] as const;

const authSecurityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
] as const;

const nextConfig: NextConfig = {
  // The page comparing the three memberships was removed; each plan has its
  // own page and "Membership" opens the free one. Old links and search
  // results follow this instead of landing on a 404.
  async redirects() {
    return [
      {
        source: "/:lang(bn|en)/membership",
        destination: "/:lang/membership/free",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/verify/:path*",
        headers: verificationSecurityHeaders.map(({ key, value }) => ({
          key,
          value,
        })),
      },
      ...[
        "/:lang/forgot-password",
        "/:lang/reset-password",
        "/:lang/auth/callback",
        "/:lang/auth/recovery-complete",
      ].map((source) => ({
        source,
        headers: authSecurityHeaders.map(({ key, value }) => ({ key, value })),
      })),
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },

      {
        protocol: "https",
        hostname: "yhnyeiagrbudowecuaxy.supabase.co",
      },
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      // YouTube thumbnails for the homepage media section.
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
      {
        protocol: "https",
        hostname: "www.svgrepo.com",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
    ],
  },
};

// withBotId adds the rewrites that proxy BotID's challenge script through this
// site's own domain (see instrumentation-client.ts).
export default withBotId(nextConfig);
