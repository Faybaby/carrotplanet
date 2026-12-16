import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import rehypeSlug from "rehype-slug";
import { loadSiteConfig } from "./src/lib/site-config.mjs";
import { rehypeImageTodo } from "./src/plugins/rehype-image-todo.mjs";
import { rehypeWrapTables } from "./src/plugins/rehype-wrap-tables.mjs";
import { rehypeLazyImages } from "./src/plugins/rehype-lazy-images.mjs";
import { rehypeAdSlots } from "./src/plugins/rehype-ad-slots.mjs";
import { imageTodoInventory } from "./src/integrations/image-todo-inventory.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const site = loadSiteConfig(root);
const base = site.pathPrefix || "/";

export default defineConfig({
  site: `https://${site.domain}`,
  base,
  trailingSlash: "always",
  compressHTML: false,
  vite: {
    // Share navigation and search scripts across pages.
    build: { assetsInlineLimit: file => file.endsWith(".js") ? false : undefined },
    plugins: [tailwindcss()],
  },
  integrations: [
    imageTodoInventory({
      root,
      show: site.showTodoPlaceholders !== false,
    }),
  ],
  markdown: {
    rehypePlugins: [
      rehypeSlug,
      [rehypeImageTodo, { show: site.showTodoPlaceholders !== false }],
      rehypeWrapTables,
      rehypeLazyImages,
      rehypeAdSlots,
    ],
  },
});
