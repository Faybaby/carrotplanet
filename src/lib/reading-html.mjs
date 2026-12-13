import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypeSlug from "rehype-slug";
import { loadSiteConfig } from "./site-config.mjs";
import { rehypeImageTodo } from "../plugins/rehype-image-todo.mjs";
import { rehypeWrapTables } from "../plugins/rehype-wrap-tables.mjs";
import { rehypeLazyImages } from "../plugins/rehype-lazy-images.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const site = loadSiteConfig(root);

/**
 * Prefix element ids and in-document hash links so merged /read/ HTML stays unique.
 * @param {string} prefix
 */
function rehypePrefixIds(prefix) {
  return (tree) => {
    const walk = (node) => {
      if (!node || typeof node !== "object") return;
      if (node.type === "element") {
        const props = node.properties || (node.properties = {});
        if (typeof props.id === "string" && props.id && !props.id.startsWith(prefix)) {
          props.id = prefix + props.id;
        }
        if (node.tagName === "a" && typeof props.href === "string") {
          const href = props.href;
          if (href.startsWith("#") && href.length > 1 && !href.startsWith("#article-")) {
            const id = href.slice(1);
            if (!id.startsWith(prefix)) {
              props.href = "#" + prefix + id;
            }
          }
        }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) walk(child);
      }
    };
    walk(tree);
  };
}

const processors = new Map();

async function getProcessor(prefix) {
  if (processors.has(prefix)) return processors.get(prefix);
  const processor = await createMarkdownProcessor({
    rehypePlugins: [
      rehypeSlug,
      [rehypePrefixIds, prefix],
      [rehypeImageTodo, { show: site.showTodoPlaceholders !== false }],
      rehypeWrapTables,
      rehypeLazyImages,
      // Reading mode stays ad-free at the article body level.
    ],
  });
  processors.set(prefix, processor);
  return processor;
}

/** Render guide markdown for continuous reading mode with article-prefixed heading ids. */
export async function renderReadingMarkdown(markdown, articleNum) {
  const prefix = `article-${articleNum}-`;
  const processor = await getProcessor(prefix);
  const result = await processor.render(String(markdown || ""));
  return result.code;
}
