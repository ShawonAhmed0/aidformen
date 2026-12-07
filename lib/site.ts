/**
 * The public site's own address, for links that leave the browser: an ID
 * card's QR, a WhatsApp reminder. Vercel provides the production domain on
 * every deployment, previews included, so those links never point at a
 * preview URL; locally it falls back to the live domain.
 */
export const SITE_ORIGIN = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://aidformen.com";
