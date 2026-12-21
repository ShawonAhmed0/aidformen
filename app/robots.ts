import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Staff and member pages: behind a sign-in, nothing to index.
      disallow: ["/admin", "/dashboard", "/api/", "/bn/account", "/en/account"],
    },
    sitemap: "https://aidformen.com/sitemap.xml",
  };
}
