import { siteConfig } from "./config";
import type { Guide } from "./guides";

export type ReleaseStatusValue = "announced" | "early_access" | "released" | "unknown";
export type SaveTransferValue = "yes" | "no" | "unknown";

export interface ReleaseFacts {
  release: {
    status: ReleaseStatusValue;
    actualDate: string | null;
    expectedDate: string | null;
    source: string;
    verifiedOn: string;
  };
  demo: {
    saveTransfer: SaveTransferValue;
    source: string;
  };
  mechanicsBaseline: {
    scope: string;
    fullGameVerified: boolean;
  };
}

const CARROT_APP_ID = "5520870";

const RELEASE_SLUG = "/guides/carrot-planet-release-date/";
const DEMO_SLUG = "/guides/carrot-planet-demo-vs-full-game/";

function assertLen(label: string, value: string, max: number): string {
  if (value.length > max) {
    throw new Error(label + ' is ' + value.length + ' characters (max ' + max + '): ' + value);
  }
  return value;
}

function formatLongDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatShortDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Read optional releaseFacts. Other profiles without the block keep old rendering. */
export function getReleaseFacts(): ReleaseFacts | null {
  const raw = (siteConfig as { releaseFacts?: ReleaseFacts }).releaseFacts;
  if (!raw || typeof raw !== "object") return null;

  if (String(siteConfig.steamAppId) !== CARROT_APP_ID) {
    return null;
  }

  const status = raw.release?.status;
  if (!["announced", "early_access", "released", "unknown"].includes(status)) {
    throw new Error('releaseFacts.release.status is invalid: ' + status);
  }
  const saveTransfer = raw.demo?.saveTransfer;
  if (!["yes", "no", "unknown"].includes(saveTransfer)) {
    throw new Error('releaseFacts.demo.saveTransfer is invalid: ' + saveTransfer);
  }

  // Never auto-promote to released just because expectedDate has passed.
  return {
    release: {
      status,
      actualDate: raw.release.actualDate ?? null,
      expectedDate: raw.release.expectedDate ?? null,
      source: String(raw.release.source || "").trim() || "Steam",
      verifiedOn: String(raw.release.verifiedOn || "").trim(),
    },
    demo: {
      saveTransfer,
      source: String(raw.demo.source || "").trim() || "Developer demo notes",
    },
    mechanicsBaseline: {
      scope: String(raw.mechanicsBaseline?.scope || "demo"),
      fullGameVerified: Boolean(raw.mechanicsBaseline?.fullGameVerified),
    },
  };
}

export function hasReleaseFacts(): boolean {
  return getReleaseFacts() !== null;
}

/** Homepage quick-fact chip, e.g. "Released Dec 11, 2026". */
export function homepageStatusLabel(facts = getReleaseFacts()): string | null {
  if (!facts) return null;
  const short = formatShortDate(facts.release.actualDate);
  switch (facts.release.status) {
    case "released":
      return short ? "Released " + short : "Released";
    case "early_access":
      return short ? "Early Access · " + short : "Early Access";
    case "announced": {
      const expected = formatShortDate(facts.release.expectedDate);
      return expected ? "Announced · " + expected : "Announced";
    }
    default:
      return null;
  }
}

export function demoSaveSentence(facts = getReleaseFacts()): string {
  if (!facts) {
    return "The Demo has its own save and does not carry into the full game.";
  }
  switch (facts.demo.saveTransfer) {
    case "yes":
      return "Demo progress can carry into the full game.";
    case "no":
      return "Demo saves do not transfer into the full game.";
    default:
      return "Demo save transfer into the full game is not verified yet.";
  }
}

/** One-sentence About / body status line. */
export function aboutReleaseSentence(facts = getReleaseFacts()): string | null {
  if (!facts) return null;
  const long = formatLongDate(facts.release.actualDate);
  const expected = formatLongDate(facts.release.expectedDate);
  const demoLine = demoSaveSentence(facts);
  switch (facts.release.status) {
    case "released":
      return long
        ? "The full game released on " + long + ". " + demoLine
        : "The full game is released. " + demoLine;
    case "early_access":
      return long
        ? "The full game is in Early Access (listed " + long + "). " + demoLine
        : "The full game is in Early Access. " + demoLine;
    case "announced":
      return expected
        ? "The full game is still unreleased, with a planned store date of " + expected + ". " + demoLine
        : "The full game is still unreleased. " + demoLine;
    default:
      return "Release status is not verified yet. " + demoLine;
  }
}

export function releaseDateSentence(facts = getReleaseFacts()): string | null {
  if (!facts) return null;
  const long = formatLongDate(facts.release.actualDate);
  const expected = formatLongDate(facts.release.expectedDate);
  switch (facts.release.status) {
    case "released":
      return long ? "Carrot Planet released on " + long + "." : "Carrot Planet is released.";
    case "early_access":
      return long
        ? "Carrot Planet is in Early Access (listed " + long + ")."
        : "Carrot Planet is in Early Access.";
    case "announced":
      return expected
        ? "The full game is planned for " + expected + "."
        : "The full game release date is not confirmed yet.";
    default:
      return "The full game release status is not verified yet.";
  }
}

export function isReleaseDateGuide(guide: Guide): boolean {
  return normalizeSlug(guide.data.slug) === RELEASE_SLUG;
}

export function isDemoSaveGuide(guide: Guide): boolean {
  return normalizeSlug(guide.data.slug) === DEMO_SLUG;
}

function normalizeSlug(slug: string): string {
  const value = String(slug || "").trim();
  if (!value) return "";
  const withSlash = value.startsWith("/") ? value : "/" + value;
  return withSlash.endsWith("/") ? withSlash : withSlash + "/";
}

export interface DerivedArticleCopy {
  seoTitle: string;
  metaDescription: string;
  quickAnswer: string;
  description: string;
  cardDescription: string;
  faqs?: Array<{ heading: string; text: string }>;
}

/** Derived SEO + quick answer for the two status-sensitive guides. */
export function derivedArticleCopy(guide: Guide, facts = getReleaseFacts()): DerivedArticleCopy | null {
  if (!facts) return null;
  const releasePage = isReleaseDateGuide(guide);
  if (!releasePage && !isDemoSaveGuide(guide)) return null;

  const { status, actualDate, expectedDate } = facts.release;
  const actual = formatShortDate(actualDate);
  const planned = formatShortDate(expectedDate);
  const titles = {
    released: actual ? "Carrot Planet Release Date: Out " + actual : "Carrot Planet Release Guide: Out Now & Demo Saves",
    announced: "Carrot Planet Release Date Guide" + (planned ? " (Planned " + planned + ")" : " Pending"),
    early_access: "Carrot Planet Early Access Guide" + (actual ? " (Since " + actual + ")" : ""),
    unknown: "Carrot Planet Release Guide: Status & Demo Saves",
  };
  const title = releasePage ? titles[status] : "Does Carrot Planet Demo Save Transfer to Full Game? [Answer]";
  const date = releaseDateSentence(facts)!;
  const save = demoSaveSentence(facts);
  const advice = facts.demo.saveTransfer === "no" ? " Start a fresh save when you play the full game." : "";
  const description = releasePage ? date + " " + save : save + " " + date;
  const dateFaq = { heading: "What is the Carrot Planet release status?", text: date };
  const saveFaq = { heading: "Does Carrot Planet Demo progress carry into the full game?", text: save + advice };
  return {
    seoTitle: assertLen("seoTitle", title, 60),
    metaDescription: assertLen("metaDescription", description, 160),
    quickAnswer: description + advice,
    description,
    cardDescription: description,
    faqs: releasePage ? [dateFaq, saveFaq] : [saveFaq, dateFaq],
  };
}

/** GuideCard description override for the two status-sensitive guides only. */
export function guideCardDescription(guide: Guide): string | null {
  const derived = derivedArticleCopy(guide);
  return derived?.cardDescription ?? null;
}

/** Mechanics-only game_version label for reading mode / stamps. */
export function mechanicsGameVersion(raw: string | undefined): string {
  return String(raw || "")
    .replace(/;\s*full game unreleased\s*$/i, "")
    .replace(/\s*full game unreleased\s*/i, "")
    .trim();
}
