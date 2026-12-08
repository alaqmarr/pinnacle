import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products", "/categories", "/about", "/contact"],
        disallow: [
          "/admin/",
          "/setup",
          "/api/",
          "/checkout/",
          "/cart",
          "/account",
          "/login",
          "/register",
          "/logout",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
