/**
 * When AdSense is enabled, insert one ad unit immediately after the first
 * image in the prose of standalone Guides articles.
 * Does not modify /read/, /settings/, or /tools/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { adsenseClient, adsenseEnabled } from "../src/lib/adsense.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const guidesDir = path.join(root, "dist", "guides");

function slotHtml() {
  return `<aside class="ad-slot ad-slot--in-content" data-ad-slot="after-lead" data-ad-variant="in-content" aria-label="Advertisement"><ins class="adsbygoogle" style="display:block" data-ad-client="${adsenseClient}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script></aside>`;
}

function insertAfterFirstProseImage(html) {
  if (html.includes('data-ad-slot="after-lead"')) return { html, changed: false };
  const prose = html.indexOf('class="prose prose-theme');
  if (prose < 0) return { html, changed: false };
  const img = html.indexOf("<img", prose);
  if (img < 0) return { html, changed: false };
  // Prefer closing </p> that wraps the image, else end of img tag.
  const imgEnd = html.indexOf(">", img);
  if (imgEnd < 0) return { html, changed: false };
  let insertAt = imgEnd + 1;
  const after = html.slice(insertAt, insertAt + 8);
  if (after.startsWith("</p>")) insertAt += 4;
  return {
    html: html.slice(0, insertAt) + slotHtml() + html.slice(insertAt),
    changed: true,
  };
}


function moveEndSlotBeforeMarkdownRelated(html) {
  const marker = 'data-ad-slot="before-related"';
  const slotAt = html.indexOf(marker);
  if (slotAt < 0) return { html, moved: false };
  const asideStart = html.lastIndexOf("<aside", slotAt);
  const asideEnd = html.indexOf("</aside>", slotAt);
  if (asideStart < 0 || asideEnd < 0) return { html, moved: false };
  const end = asideEnd + "</aside>".length;
  const slot = html.slice(asideStart, end);
  const without = html.slice(0, asideStart) + html.slice(end);
  const related = without.indexOf('<h2 id="related-guides"');
  if (related < 0) return { html, moved: false };
  // Already directly before that heading?
  const before = without.slice(Math.max(0, related - slot.length - 40), related);
  if (before.includes(marker)) return { html, moved: false };
  return {
    html: without.slice(0, related) + slot + "\n" + without.slice(related),
    moved: true,
  };
}

if (!adsenseEnabled || !adsenseClient) {
  console.log("[after-lead-ad] AdSense gate off. No in-content ad inserted.");
  process.exit(0);
}

if (!fs.existsSync(guidesDir)) {
  console.log("[after-lead-ad] No dist/guides directory.");
  process.exit(0);
}

let inserted = 0;
for (const name of fs.readdirSync(guidesDir)) {
  const file = path.join(guidesDir, name, "index.html");
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  let next = html;
  const result = insertAfterFirstProseImage(next);
  next = result.html;
  const moved = moveEndSlotBeforeMarkdownRelated(next);
  next = moved.html;
  if (result.changed || moved.moved) {
    fs.writeFileSync(file, next);
    inserted += 1;
  }
}
console.log(`[after-lead-ad] Inserted after-lead slot into ${inserted} guides article(s).`);
