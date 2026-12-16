import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.name.endsWith(".html")) acc.push(full);
  }
  return acc;
}

let patched = 0;
for (const file of walk(dist)) {
  const html = fs.readFileSync(file, "utf8");
  const next = html.replace(/<img\b[^>]*>/g, (tag) => {
    if (/\bwidth=/.test(tag) && /\bheight=/.test(tag)) return tag;
    let out = tag;
    if (!/\bwidth=/.test(out)) out = out.replace(/<img\b/, '<img width="1200"');
    if (!/\bheight=/.test(out)) out = out.replace(/<img\b/, '<img height="630"');
    patched += 1;
    return out;
  });
  if (next !== html) fs.writeFileSync(file, next);
}
console.log(`ensure-img-dims: patched ${patched} <img> tag(s)`);

// Preserve the existing build workflow of the other demo profiles.
const config = JSON.parse(fs.readFileSync(new URL('../site.config.json', import.meta.url)));
if (config.domain === 'carrotplanetguide.com' && config.siteMode === 'mixed') {
  const { verifyImages } = await import('./measure-carrot-images.mjs');
  console.log('Carrot image metadata', await verifyImages({ write: true }));
}
