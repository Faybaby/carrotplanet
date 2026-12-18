import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { loadSiteConfig, siteInitials, textOnAccent } from "../src/lib/site-config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = loadSiteConfig(root);
const initials = siteInitials(site);
const ink = textOnAccent(site.accentColor);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 32 32" role="img" aria-label="${initials}">
  <rect width="32" height="32" rx="8" fill="${site.accentColor}"/>
  <text x="16" y="21.5" text-anchor="middle" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="13" font-weight="700" fill="${ink}">${initials}</text>
</svg>
`;

const target = path.join(root, "public", "favicon.svg");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, svg);
const publicDir = path.dirname(target);
const bitmap = (size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer();
for (const [file, size] of [["favicon-96x96.png", 96], ["icon-192.png", 192]]) {
  fs.writeFileSync(path.join(publicDir, file), await bitmap(size));
}

// Each ICO directory entry points at a PNG-encoded frame.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map(bitmap));
const directory = Buffer.alloc(6 + 16 * frames.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(frames.length, 4);
let offset = directory.length;
for (const [i, frame] of frames.entries()) {
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = sizes[i];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
}
fs.writeFileSync(path.join(publicDir, "favicon.ico"), Buffer.concat([directory, ...frames]));
console.log(`Favicons → ${initials} on ${site.accentColor}`);
