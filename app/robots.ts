import type { MetadataRoute } from "next";
import { profile } from "@/lib/content";

/** Everyone may read the site. That includes the search and AI crawlers of Google, Bing, OpenAI, Anthropic and Perplexity. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${profile.site}/sitemap.xml` };
}
