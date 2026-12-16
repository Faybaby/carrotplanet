import { guideDate, type Guide } from "./guides";

export type CardTopic =
  | "beginner"
  | "automation"
  | "coop"
  | "settings"
  | "checklist"
  | "events"
  | "release";

/**
 * Card eyebrow label. Every label below is one of the article's own frontmatter
 * tags or its category, so the card never invents a category.
 */
const EYEBROW_BY_LEAF: Record<string, { label: string; topic: CardTopic }> = {
  "carrot-planet-beginner-bunny-terminal": { label: "Beginner", topic: "beginner" },
  "carrot-planet-bunnybots-dock-zone": { label: "Automation", topic: "automation" },
  "carrot-planet-coop-host": { label: "Co-op", topic: "coop" },
  "carrot-planet-vehicles-villagers-coop": { label: "Co-op", topic: "coop" },
  "carrot-planet-build-messages": { label: "Settings", topic: "settings" },
  "carrot-planet-controller-camera": { label: "Settings", topic: "settings" },
  "carrot-planet-conveyor-splitters": { label: "Automation", topic: "automation" },
  "carrot-planet-demo-vs-full-game": { label: "Demo", topic: "release" },
  "carrot-planet-explosive-carrots-safe-harvest": { label: "Safe Harvest", topic: "events" },
  "carrot-planet-giant-carrots-orders": { label: "Giant Carrots", topic: "automation" },
  "carrot-planet-planting-mode": { label: "Planting", topic: "automation" },
  "carrot-planet-slot-machine-shrines": { label: "Slot Machine", topic: "events" },
  "upgrade-machine-unlock-checklist": { label: "Upgrades", topic: "checklist" },
  "carrot-planet-voice-chat": { label: "Voice Chat", topic: "settings" },
  "carrot-planet-release-date": { label: "Release", topic: "release" },
};

function leafOf(guide: Guide): string {
  return guide.data.slug.replace(/\/+$/, "").split("/").pop() || "";
}

export function cardEyebrow(guide: Guide): { label: string; topic: CardTopic } {
  const known = EYEBROW_BY_LEAF[leafOf(guide)];
  if (known) return known;
  const firstTag = guide.data.tags?.[0];
  return { label: firstTag || guide.data.category, topic: "beginner" };
}

/** Card-only display title: drop the repeated game-name prefix. Article H1 is untouched. */
/** Card-only titles from the review. Article H1 and slug stay unchanged. */
const CARD_TITLE_BY_LEAF: Record<string, string> = {
  "carrot-planet-beginner-bunny-terminal": "Beginner Guide: First Harvest to Bunny Terminal",
  "carrot-planet-bunnybots-dock-zone": "Bunnybots & Dock Zone Automation Guide",
  "carrot-planet-coop-host": "16-Player Co-op Host Duties & Fixes",
  "carrot-planet-demo-vs-full-game": "Demo Save Transfer to Full Game",
  "upgrade-machine-unlock-checklist": "All Bunny Terminal Upgrades & Unlock Order",
};

export function cardTitle(guide: Guide): string {
  const override = CARD_TITLE_BY_LEAF[leafOf(guide)];
  if (override) return override;
  const title = guide.data.title;
  const stripped = title.replace(/^Carrot Planet\s+/i, "").trim();
  return stripped.length ? stripped : title;
}

/** Short card timestamp, e.g. "Updated Dec 10, 2026 · Demo v3.2". Frontmatter is unchanged. */
export function cardStamp(guide: Guide): string {
  const raw = guideDate(guide);
  const [year, month, day] = raw.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  const shortDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const version = String(guide.data.game_version ?? "");
  const shortVersion = /3\.2/.test(version)
    ? "Demo v3.2"
    : version.replace(/;\s*full game unreleased\s*$/i, "").trim();
  return shortVersion ? `Updated ${shortDate} · ${shortVersion}` : `Updated ${shortDate}`;
}

// Small local derivatives of screenshots already used by the guide collection.
// The link title supplies the accessible name. New guides can ship without an image.
const PREVIEWS: Record<string, string> = {
  "beginner-bunny-terminal": "shrine",
  "bunnybots-dock-zone": "bots",
  "coop-host": "sunset",
  "vehicles-villagers-coop": "vehicles",
  "build-messages": "builder",
  "controller-camera": "controls",
  "conveyor-splitters": "bots",
  "demo-vs-full-game": "claw",
  "explosive-carrots-safe-harvest": "snow",
  "giant-carrots-orders": "giant",
  "planting-mode": "harvest",
  "slot-machine-shrines": "slots",
  "upgrade-machine-unlock-checklist": "terminal",
  "voice-chat": "sunset",
  "release-date": "rockets",
};

export function cardPreview(guide: Guide) {
  const file = PREVIEWS[leafOf(guide).replace(/^carrot-planet-/, "")];
  return file && `${import.meta.env.BASE_URL}images/guides/${file}.webp`;
}
