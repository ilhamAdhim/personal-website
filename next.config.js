const { i18n } = require("./next-i18next.config");

const withPWA = require("@ducanh2912/next-pwa").default({
  dest: "public",
  disable:
    process.env.NODE_ENV === "development" ||
    process.env.NODE_ENV === "preview" ||
    process.env.NODE_ENV === "production",
  // delete two lines above to enable PWA in production deployment
  // add your own icons to public/manifest.json
  // to re-generate manifest.json, you can visit https://tomitm.github.io/appmanifest/
});

const isDev = process.env.NODE_ENV === "development";

/*
 * Content-Security-Policy. Only what the site actually loads:
 * - scripts: our own bundle plus the inline boot/theme scripts in _document
 *   and Next's inline page data ('unsafe-inline'). 'unsafe-eval' is needed by
 *   blog posts: next-mdx-remote turns compiled MDX back into components with
 *   `new Function`. It has to be site-wide, because a CSP belongs to the first
 *   page loaded and visitors reach posts by client-side navigation. Compiling
 *   posts at build time would let us drop it.
 * - styles/fonts: Google Fonts (stylesheet + font files), Emotion's inline styles.
 * - images: remote covers (e.g. Medium) over https, data:/blob: for canvases.
 * - Vercel Analytics / Speed Insights are served from our own domain.
 */
const ContentSecurityPolicy = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  img-src 'self' data: blob: https:;
  font-src 'self' data: https://fonts.gstatic.com;
  media-src 'self';
  connect-src 'self' https:${isDev ? " ws:" : ""};
  object-src 'none';
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self';
`
  .replace(/\s{2,}/g, " ")
  .trim();

const securityHeaders = [
  { key: "Content-Security-Policy", value: ContentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

/** @type {import('next').NextConfig} */
module.exports = withPWA({
  reactStrictMode: true,
  // Don't advertise the framework in every response.
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "miro.medium.com",
      },
    ],
    minimumCacheTTL: 60,
    formats: ["image/webp"],
  },
  i18n,
  eslint: {
    dirs: ["src"],
  },
  async headers() {
    return [
      {
        // Every route, with or without a locale prefix (/en, /id).
        source: "/:path*",
        locale: false,
        headers: securityHeaders,
      },
    ];
  },
});
