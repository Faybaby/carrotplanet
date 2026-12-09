import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Normalize publisher ids like "pub-123" or "ca-pub-123" to "ca-pub-123". */
export function normalizeAdsensePubId(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  const lower = value.toLowerCase();
  if (/^ca-pub-\d+$/.test(lower)) return lower;
  if (/^pub-\d+$/.test(lower)) return `ca-${lower}`;
  if (/^\d+$/.test(lower)) return `ca-pub-${lower}`;
  return "";
}

function readEnvPubId() {
  const fromImport =
    typeof import.meta !== "undefined" && import.meta.env ? import.meta.env.ADSENSE_PUB_ID : "";
  const fromProcess =
    typeof process !== "undefined" && process.env ? process.env.ADSENSE_PUB_ID : "";
  return normalizeAdsensePubId(fromImport || fromProcess || "");
}

function adsTxtContainsPub(pubId) {
  if (!pubId) return false;
  const adsTxtPath = path.join(root, "public", "ads.txt");
  if (!fs.existsSync(adsTxtPath)) return false;
  const text = fs.readFileSync(adsTxtPath, "utf8");
  const bare = pubId.replace(/^ca-/, "");
  return text.includes(pubId) || text.includes(bare);
}

const pubId = readEnvPubId();
const enabled = Boolean(pubId && adsTxtContainsPub(pubId));

/** True only when ADSENSE_PUB_ID is set and public/ads.txt lists that publisher. */
export const adsenseEnabled = enabled;
export const adsenseClient = enabled ? pubId : "";

export function getAdsenseStatus() {
  const id = readEnvPubId();
  const hasAdsTxt = fs.existsSync(path.join(root, "public", "ads.txt"));
  const listed = adsTxtContainsPub(id);
  return {
    pubId: id,
    hasAdsTxt,
    listed,
    enabled: Boolean(id && listed),
  };
}
