// Only the Carrot mixed build uses this module. No remote requests at build time.
import { parse } from 'parse5';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const origin = 'https://carrotplanetguide.com';
// Re-measure and review the exact URL whenever a Steam screenshot is replaced.
const remote = JSON.parse(fs.readFileSync(new URL('./carrot-steam-images.json', import.meta.url)));
const sizes = new Map();
async function measure(src, page) {
  const u = new URL(src, new URL(page, origin));
  if (!sizes.has(u.href)) {
    let data;
    if (u.origin === origin) {
      const file = fs.realpathSync(path.resolve(dist, '.' + decodeURIComponent(u.pathname)));
      if (!file.startsWith(fs.realpathSync(dist) + path.sep)) throw Error('Invalid image path');
      const info = await sharp(file).metadata();
      data = info.autoOrient ?? info;
    } else {
      data = remote[u.href];
    }
    if (!Number.isInteger(data?.width) || !Number.isInteger(data?.height)
        || data.width < 1 || data.height < 1) {
      throw Error(page + ' needs reviewed dimensions for ' + src);
    }
    sizes.set(u.href, { width: data.width, height: data.height });
  }
  return sizes.get(u.href);
}

export async function verifyImages({ write = false } = {}) {
  let tags = 0;
  for (const page of fs.readdirSync(dist, { recursive: true }).filter(f => f.endsWith('.html'))) {
    const file = path.join(dist, page);
    let html = fs.readFileSync(file, 'utf8');
    const nodes = [parse(html, { sourceCodeLocationInfo: true })], edits = [];
    let social;
    for (const node of nodes) {
      nodes.push(...(node.childNodes ?? []));
      if (!['img','meta'].includes(node.tagName)) continue;
      const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
      function fix(key, value) {
        if (attrs[key] === String(value)) return;
        const span = node.sourceCodeLocation.attrs[key];
        if (!span || !write) throw Error(page + ' incorrect ' + (attrs.src ?? attrs.property) + ' ' + key);
        edits.push([span.startOffset, span.endOffset, key + '="' + value + '"']);
      }
      if (node.tagName === 'img') {
        const size = await measure(attrs.src, page);
        fix('width', size.width);
        fix('height', size.height);
        tags++;
      } else if (attrs.property === 'og:image') {
        social = await measure(attrs.content, page);
      } else if (['og:image:width','og:image:height'].includes(attrs.property)) {
        if (!social) throw Error(page + ' og:image missing before its dimensions');
        fix('content', social[attrs.property.slice(9)]);
        tags++;
      }
    }
    if (edits.length) {
      for (const [from,to,text] of edits.sort((a,b) => b[0] - a[0])) {
        html = html.slice(0, from) + text + html.slice(to);
      }
      fs.writeFileSync(file, html);
    }
  }
  return { tags, images: sizes.size };
}
