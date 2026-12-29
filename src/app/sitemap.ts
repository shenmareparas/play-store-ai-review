import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
export default function sitemap(): MetadataRoute.Sitemap {
  return site ? [{ url: new URL("/", site).href }] : [];
}
