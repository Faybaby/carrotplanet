import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSiteConfig, siteInitials, textOnAccent } from "../src/lib/site-config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = loadSiteConfig(root);
const initials = siteInitials(site);
const ink = textOnAccent(site.accentColor);

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="${initials}">
  <rect width="32" height="32" rx="8" fill="${site.accentColor}"/>
  <text x="16" y="21.5" text-anchor="middle" font-family="Inter, ui-sans-serif, system-ui, sans-serif" font-size="13" font-weight="700" fill="${ink}">${initials}</text>
</svg>
`;

const target = path.join(root, "public", "favicon.svg");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, svg);
console.log(`favicon.svg → ${initials} on ${site.accentColor}`);
