import type { APIRoute } from "astro";
import sharp from "sharp";
import { siteConfig } from "../../lib/config";
import { atlasWidth, renderAtlas } from "../../lib/upgrade-art";

export function getStaticPaths() {
  return siteConfig.isMixed ? [{ params: { items: "upgrade-items" } }] : [];
}

export const GET: APIRoute = async () => {
  const image = await sharp(Buffer.from(renderAtlas()))
    .resize(atlasWidth)
    .webp({ quality: 95, alphaQuality: 100, effort: 5, smartSubsample: true })
    .toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/webp" } });
};
