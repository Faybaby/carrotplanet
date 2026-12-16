import { slug } from "github-slugger";
import { cardEyebrow, cardTitle, type CardTopic } from "./card-topics";
import { guideMarkdown, guidePath, type Guide } from "./guides";
import { extractFaqs, extractToc } from "./markdown";
import { derivedArticleCopy } from "./release";

export const topics: Record<CardTopic, string> = {
  beginner: "Beginner", automation: "Automation", coop: "Co-op", checklist: "Upgrades",
  settings: "Settings", events: "Events", release: "Release",
};
export const sections = Object.entries(topics) as [CardTopic, string][];

export function shortDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
  });
}

type Reference = { label: string; href: string; scope: string };
export type Answer = Reference & {
  id: string; question: string; text: string; topic: CardTopic;
  related: Reference[];
};

// Editorially reviewed variants only. Keep every article and its original anchor.
const variants = [
  ["how-many-players-can-join-one-planet", "how-many-players-can-join-one-planet-in-carrot-planet"],
  ["do-bunnybots-need-giant-grip-for-giant-carrots", "can-bunnybots-pull-giant-carrots", "can-bunnybots-pull-giant-carrots-without-extra-upgrades"],
  ["where-can-the-host-turn-voice-chat-off-for-everyone", "where-can-the-host-disable-voice-chat-for-everyone"],
  ["what-happens-if-the-versions-do-not-match-when-i-join", "why-does-joining-a-friends-planet-fail-with-a-version-prompt"],
];

// Reuse published answers, never a generated SEO export. Prefer release facts and
// later patch notes over old demo answers to the same question.
export function publishedAnswers(guides: Guide[]) {
  const entries = new Map<string, Answer>();
  const priority = (g: Guide) => derivedArticleCopy(g) ? 2 : /patch notes/i.test(g.data.game_version ?? "") ? 1 : 0;
  for (const guide of [...guides].sort((a, b) => priority(b) - priority(a))) {
    const derived = derivedArticleCopy(guide);
    const md = guideMarkdown(guide);
    const toc = extractToc(md);
    const pairs = derived?.faqs ?? extractFaqs(md);
    for (const { heading, text } of pairs) {
      const id = slug(heading);
      const target = derived?.faqs ? "faq-heading" : toc.findLast(item => item.text === heading)?.id;
      if (!target || !text.trim()) throw Error("Missing FAQ passage: " + heading);
      const version = guide.data.game_version ?? "";
      const scope = derived?.faqs ? "Release & saves" :
        /patch notes/i.test(version) ? version.split(" · ")[0] + " + demo" : "Demo baseline";
      const ref = { scope, label: cardTitle(guide), href: guidePath(guide) + "#" + target };
      const previous = entries.get(id);
      if (previous) {
        previous.related.push(ref);
      } else {
        entries.set(id, {
          ...ref, id, question: heading, text, topic: cardEyebrow(guide).topic, related: [],
        });
      }
    }
  }
  for (const [primary, ...others] of variants) {
    const answer = entries.get(primary);
    if (!answer) throw Error("Review primary FAQ: " + primary);
    for (const variant of others) {
      const item = entries.get(variant);
      if (!item) continue;
      answer.related.push({label: item.label, href: item.href, scope: item.scope}, ...item.related);
      entries.delete(variant);
    }
  }
  return [...entries.values()];
}

export function featuredAnswers(answers: Answer[]) {
  return [
    "how-many-players-can-join-one-planet",
    "does-carrot-planet-demo-progress-carry-into-the-full-game",
    "where-do-i-buy-early-upgrades-in-carrot-planet",
    "where-should-conveyor-belts-connect-in-carrot-planet",
    "what-key-is-push-to-talk-in-carrot-planet",
  ].map(id => {
    const item = answers.find(a => a.id === id);
    if (!item) throw Error("Review featured question: " + id);
    return item;
  });
}
