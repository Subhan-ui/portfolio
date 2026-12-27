import type { MetadataRoute } from "next";
import { profile } from "@/lib/content";

/** Built with the site, so the date is that of the latest update. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${profile.site}/`, lastModified: new Date() }];
}
