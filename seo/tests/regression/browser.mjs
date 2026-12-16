// From repo root, CHROME_PATH=/path/to/chromium node seo/tests/regression/browser.mjs [baseline-dist]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, readdirSync, realpathSync, mkdirSync } from 'node:fs';
import { extname, sep, resolve } from 'node:path';
import sharp from 'sharp'; // Astro's locked image library, only used to compare PNGs.
import { once } from 'node:events';

const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.json':'application/json', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.avif':'image/avif',
};
async function pixelDelta(left, right) {
  const [a,b] = await Promise.all([left, right].map(buffer => sharp(buffer).ensureAlpha().raw().toBuffer()));
  assert.equal(a.length, b.length);
  let channels = 0, maxDelta = 0;
  for (let i=0; i<a.length; i++) {
    if (a[i] !== b[i]) {
      channels++;
      maxDelta = Math.max(maxDelta, Math.abs(a[i] - b[i]));
    }
  }
  return {channels, maxDelta};
}
const servers = [];
async function serve(dir) {
  const root = realpathSync(dir);
  const server = createServer((req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = realpathSync(resolve(root, '.' + path + (path.endsWith('/') ? 'index.html' : '')));
      if (!file.startsWith(root + sep)) throw Error('outside build');
      const data = readFileSync(file);
      res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'});
      res.end(data);
    } catch { res.writeHead(404).end(); }
  });
  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}
const routes = dir => readdirSync(dir, {recursive:true}).filter(f => f.endsWith('.html'))
  .map(f => '/' + f.replaceAll(sep,'/').replace(/(^|\/)index\.html$/, '$1')).sort();
const paths = routes('dist');
assert.ok(paths.includes('/'));
const report = {
  scope: 'Offline Chromium on loopback, third-party traffic blocked. No production, CDN or field measurements.',
  compared: !!process.argv[2], pagesPerViewport: paths.length,
  method: 'Visible body text and first viewport PNGs after fonts, local visible images and paint. No baseline means no visual comparison.',
  tolerance: 'At most 100 color channels per viewport with no channel differing by more than 2/255. Non-identical PNGs are logged separately.',
  lab: 'Single unthrottled home navigation per viewport. FCP and latest observed LCP candidate at capture, not final Core Web Vitals.',
  checks: [], failures: [],
};
const fail = message => { report.failures.push(message); console.error(message); };
async function session(browser, origin, viewport, isMobile, original) {
  const page = await browser.newPage({ viewport, isMobile, hasTouch: isMobile, reducedMotion:'reduce', serviceWorkers:'block' });
  page.setDefaultTimeout(6000);
  await page.context().route('**/*', async route => {
    const url = new URL(route.request().url());
    if (![origin,original].includes(url.origin)) return route.abort();
    // Buffer both local images before delivery to avoid different progressive decode passes.
    if (route.request().resourceType()==='image') {
      const response = await route.fetch({maxRedirects:0});
      await route.fulfill({response, body:await response.body()});
      await response.dispose();
      return;
    }
    return route.continue();
  });
  page.on('pageerror', e => fail(new URL(page.url()).pathname + ' ' + e.message));
  page.on('response', r => { if (r.status() >= 400) fail(new URL(r.url()).pathname + ' HTTP ' + r.status()); });
  await page.addInitScript(() => {
    if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint')) {
      new PerformanceObserver(list => { window.lastLcp = list.getEntries().at(-1).startTime; })
        .observe({type:'largest-contentful-paint', buffered:true});
    }
  });
  return page;
}
async function rendered(page, url, compare) {
  const response = await page.goto(url);
  assert.equal(response.status(), 200, url);
  const data = await page.evaluate(async () => {
    await document.fonts.ready;
    // Cards beyond the horizontal scroller are lazy-loaded. decode() on an
    // offscreen lazy image can wait forever, even when its top is in view.
    const visible = [...document.images].filter(img => {
      const box = img.getBoundingClientRect();
      return box.width && box.height && box.top < innerHeight && box.bottom > 0 &&
        box.left < innerWidth && box.right > 0 && img.src.startsWith(location.origin + '/');
    });
    await Promise.race([
      Promise.all(visible.map(img => img.decode())),
      new Promise((_,reject) => setTimeout(() => reject(Error('Visible image timeout at '+location.pathname)),6000)),
    ]);
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      text: document.body.innerText, title: document.title,
      description: document.querySelector('meta[name="description"]')?.content
    };
  });
  let image = null;
  if (compare) {
    // Let Chromium finish replacing lower-resolution tiles before comparing a scaled JPEG.
    const capture = () => page.screenshot({animations:'disabled', caret:'hide'});
    const localPhoto = await page.evaluate(() => [...document.images].some(el =>
      el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0 &&
      el.src.startsWith(location.origin+'/') && el.naturalWidth > 1000));
    if (localPhoto) {
      await page.waitForTimeout(350);
      let last = await capture();
      for (let frame=0; frame<5; frame++) {
        await page.waitForTimeout(100);
        const next = await capture();
        if (next.equals(last)) { image = next; break; }
        last = next;
      }
      assert(image, 'Unstable image rendering at '+url);
    } else image = await capture();
  }
  return {...data, image};
}
async function interactions(page, origin, checks) {
  const action = selector => page.locator(selector).first().click();
  const tool = '/tools/upgrade-machine-unlock-checklist/';
  await page.goto(origin + '/');
  // The render sweep above visits every article in this same tab.
  await page.evaluate(() => sessionStorage.removeItem("carrot:reading"));
  await page.reload();
  assert.equal(await page.locator('.guide-shortcut').getAttribute('href'), '#starter');
  const clearHeader = async (selector) => {
    const top = await page.locator(selector).evaluate(el => el.getBoundingClientRect().top);
    const header = await page.locator('.site-header').evaluate(el => el.getBoundingClientRect().bottom);
    assert(top >= header - 1 && top < header + 65, selector + ' behind header or off screen');
  };
  await action('main a[href="#guides"]');
  await clearHeader('#guides-heading');
  const all = page.locator('#guides .guide-card');
  const topics = await all.evaluateAll(nodes => nodes.map(n => n.dataset.topic));
  assert(topics.length && topics.every(Boolean));
  for (const topic of new Set(topics)) {
    const choice = page.locator('[data-guide-filter="' + topic + '"]');
    await choice.click();
    assert.equal(await choice.getAttribute('aria-pressed'), 'true');
    const visible = await page.locator('#guides .guide-card:visible').evaluateAll(nodes => nodes.map(n => n.dataset.topic));
    assert.deepEqual(visible, topics.filter(id => id === topic));
  }
  await action('[data-guide-filter="all"]');
  assert.equal(await page.locator('#guides .guide-card:visible').count(), topics.length);
  await action('[data-theme-toggle]');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await action('[data-theme-toggle]');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  checks.push('guide anchor, topic filters, restore all and theme controls');

  const versions = await page.locator('#updates .patch-list').evaluate(list => {
    const labels = [...list.querySelectorAll('b')];
    const fits = () => labels.every(badge => {
      const range = document.createRange();
      range.selectNodeContents(badge);
      const tag = badge.getBoundingClientRect();
      const date = badge.parentElement.querySelector('time').getBoundingClientRect();
      return range.getClientRects().length === 1 && badge.scrollWidth <= badge.clientWidth + 1 &&
        (tag.right <= date.left || tag.bottom <= date.top) && list.scrollWidth <= list.clientWidth + 1;
    });
    const original = labels[0].textContent;
    const current = fits();
    labels[0].textContent = 'v12.34.56';
    const extended = fits();
    labels[0].textContent = original;
    return current && extended;
  });
  assert(versions, 'Game update versions must stay on one line without obscuring dates');
  checks.push('single-line version badges and longer patch numbers');

  await action('main a[href="' + tool + '#tool"]');
  await page.waitForURL(origin + tool + '#tool');
  await clearHeader('#tool');
  const tab = page.locator('[data-category="automation"]');
  await tab.press('End');
  assert.equal(await page.locator('[role=tab]:focus').getAttribute('data-category'), 'all');
  const atlas = await page.locator('[data-cards-grid]').evaluate(async grid => {
    const cards = grid.querySelectorAll('[data-item-card]');
    const positions = new Set(), sources = new Set();
    for (const card of cards) {
      const icons = card.querySelectorAll('.hub-art');
      if (icons.length !== 1 || icons[0].getAttribute('aria-hidden') !== 'true' || !icons[0].getClientRects().length) {
        throw Error('Expected one decorative icon on ' + card.dataset.itemCard);
      }
      const style = getComputedStyle(icons[0]);
      positions.add(style.backgroundPosition);
      sources.add(style.backgroundImage);
    }
    const src = [...sources][0]?.match(/^url\("([^"]+)"\)$/)?.[1];
    const url = src && new URL(src);
    if (sources.size !== 1 || !url || url.origin !== location.origin || !url.pathname.endsWith('.webp')) {
      throw Error('Expected one same-origin WebP atlas for all checklist icons');
    }
    const image = new Image();
    image.src = url.href;
    await image.decode();
    return {cards: cards.length, positions: positions.size,
      overflow: Math.max(grid.scrollWidth - grid.clientWidth, document.documentElement.scrollWidth - innerWidth)};
  });
  assert.equal(atlas.cards, 24);
  assert.equal(atlas.positions, 24, 'Checklist icons must use distinct background positions');
  assert(atlas.overflow <= 1, 'Checklist horizontal overflow ' + atlas.overflow);
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  assert.equal(await tab.getAttribute('aria-selected'), 'true');
  assert.equal(await tab.getAttribute('tabindex'), '0');
  checks.push('checklist anchor and category keyboard controls');
  checks.push('24 distinct decorative checklist icons from one local WebP atlas');
  const thumb = page.locator('[data-scene=automation] button');
  await thumb.click();
  const preview = page.locator('dialog.hub-photo');
  assert.equal(await preview.isVisible(), true);
  await preview.locator('img').evaluate(img => img.decode());
  await page.keyboard.press('Escape');
  assert.equal(await preview.isVisible(), false);
  assert.equal(await thumb.evaluate(btn => document.activeElement === btn), true);
  await action('[role=tab][data-category=planting]');
  assert.equal(await thumb.isVisible(), false);
  assert.equal(await page.locator('[data-scene=planting]').isVisible(), true);
  await tab.click();
  checks.push('category screenshot, local preview, focus return and text-only planting hint');
  const progress = () => page.locator('[data-progress-track]').getAttribute('aria-valuenow');
  const card = page.locator('[data-item-card="bunnybots"]');
  assert.equal(await progress(),'0');
  await card.click();
  assert.equal(await progress(),'1');
  await action('[data-filter="remaining"]');
  assert.equal(await card.isVisible(),false);
  await action('[data-filter="unlocked"]');
  assert.equal(await page.locator('[data-item-card]:visible').count(),1);
  assert.equal(await card.isVisible(),true);
  await action('[data-suction-level="2"]');
  assert.equal(await page.locator('[data-suction-remaining]').innerText(),'288,000');
  await action('[data-dock-level="2"]');
  assert.equal(await page.locator('[data-dock-grid] .is-active').count(),25);
  await page.reload();
  assert.equal(await card.getAttribute('aria-checked'),'true');
  assert.equal(await progress(),'1');
  assert.equal(await page.locator('[data-suction-next]').innerText(),'104,000');
  assert.equal(await page.locator('[data-dock-tiles]').innerText(),'25 tiles');
  checks.push('homepage to checklist, status filters, suction cost, dock preview and reload');

  await page.goto(origin + '/read/');
  const article = 'article-02';
  await action('[data-read-nav="02"]');
  await page.waitForFunction(id => location.hash === '#' + id &&
    Math.abs(document.getElementById(id).getBoundingClientRect().top) < 180, article);
  assert.equal(await card.getAttribute('aria-checked'),'true');
  const unresolved = await page.locator('[data-mixed-hub]').evaluate(hub =>
    [hub, ...hub.querySelectorAll('[aria-controls],[aria-labelledby]')].flatMap(el =>
      ['aria-controls', 'aria-labelledby'].flatMap(k => (el.getAttribute(k) || '').split(/\s+/))
        .filter(id => id && !document.getElementById(id))));
  assert.deepEqual(unresolved, []);
  await action('[data-reset]');
  await page.goto(origin + tool);
  assert.equal(await card.getAttribute('aria-checked'),'false');
  assert.equal(await progress(),'0');
  checks.push('reading contents, shared checklist persistence and reset');

  const leaf = 'carrot-planet-bunnybots-dock-zone';
  await page.goto(origin + '/search/');
  await page.keyboard.press('/');
  const header = page.locator('.site-header [data-search-input]');
  assert.equal(await header.evaluate(el => el === document.activeElement), true);
  await header.fill('no-match-for-this-text');
  await page.locator('.site-header [data-search-panel] [aria-disabled=true]').waitFor();
  await header.press('Escape');
  assert.equal(await header.getAttribute('aria-expanded'), 'false');
  await header.fill('carrot');
  await page.locator('.site-header [data-search-panel] a').first().waitFor();
  const previous = await header.getAttribute('aria-activedescendant');
  await header.press('ArrowDown');
  assert.notEqual(await header.getAttribute('aria-activedescendant'), previous);
  await header.press('Escape');
  checks.push('search shortcut, empty state, option focus and Escape');
  await page.locator('main [data-search-input]').last().fill('bunnybots');
  await action('main [data-search-panel] a[href*="' + leaf + '"]');
  await page.waitForURL(origin + '/guides/' + leaf + '/');
  checks.push('guide search and navigation');

  const chapter = page.locator('.toc-sticky .toc a').nth(1);
  const fragment = await chapter.getAttribute('href');
  await page.locator(fragment).scrollIntoViewIfNeeded();
  await page.evaluate(hash => document.querySelector(hash).scrollIntoView({block:'start'}), fragment);
  await page.waitForFunction(hash => document.querySelector('.toc-sticky [aria-current="location"]')?.hash === hash, fragment);
  await page.goto(origin + '/');
  const shortcut = page.locator('.guide-shortcut');
  await page.waitForFunction(hash => document.querySelector('.guide-shortcut').hash === hash, fragment);
  assert.equal(await shortcut.evaluate(a => a.pathname), '/guides/' + leaf + '/');
  await shortcut.click();
  await page.waitForURL(origin + '/guides/' + leaf + '/' + fragment);
  await page.goBack();
  checks.push('resume at the last chapter in this tab');
  const size=page.locator('#crew-size');
  await size.press('Home');
  for (let i=1; i<=16; i++) {
    if (i>1) await size.press('ArrowRight');
    assert.equal(await page.locator('[data-planet]').innerText(),i<=4?'Small':i<=8?'Medium':'Big');
    assert.equal(await page.locator('#planner output').innerText(),String(i));
  }
  await action('#quick-faq summary');
  assert.ok(await page.locator('#quick-faq details[open] a').isVisible());
  const featured=page.locator('#quick-faq details[open]');
  const answerId=await featured.getAttribute('id');
  await page.evaluate(() => {
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.copied=url;}}});
  });
  await featured.locator('button').click();
  assert.equal(await page.evaluate(()=>window.copied),origin+'/faq/#'+answerId);
  await featured.locator('button').press('Escape');
  assert.equal(await page.locator('#quick-faq details[open]').count(),0);
  assert.equal(await page.locator('#quick-faq summary:focus').count(),1);
  checks.push('all 16 crew sizes and featured answer disclosure');
  await action('main a[href="/library/"]');
  for (const path of ['/library/','/faq/']) {
    await page.waitForURL(origin+path);
    const input=page.locator('[data-hub-search]');
    const rows=page.locator('[data-hub-item]').and(page.locator(':visible'));
    const count=await rows.count();
    await input.fill('bunnybot');
    assert.ok(await rows.count()>0 && await rows.count()<count);
    await input.press('Enter');
    const destination=path==='/library/'?'h3 a:focus':'summary:focus';
    assert.ok(await rows.first().locator(destination).isVisible());
    if (path==='/faq/') {
      assert.ok(await rows.first().evaluate(el=>el.open));
      await page.keyboard.press('Escape');
      assert.ok(!await rows.first().evaluate(el=>el.open));
    } else {
      const filtered = await rows.count();
      await rows.first().locator('h3 a').click();
      await page.goBack();
      assert.equal(await input.inputValue(), 'bunnybot');
      assert.equal(await rows.count(), filtered);
      checks.push('Back preserves the guide search and filtered results');
    }
    await action('[data-hub-group]:visible h2 button');
    assert.ok(await input.evaluate(el=>el===document.activeElement));
    await input.fill('no-match-test-91235');
    assert.equal(await rows.count(),0);
    assert.ok(await page.locator('[data-hub-empty]').isVisible());
    await action('[data-hub-reset]');
    assert.equal(await rows.count(),count);
    if(path==='/library/') await action('main a[href="/faq/"]');
  }
  const item='#how-many-players-can-join-one-planet';
  await page.goto(origin+'/faq/'+item);
  await page.locator(item+'[open]').waitFor();
  await clearHeader(item);
  const link=await page.locator(item+' a').first().getAttribute('href');
  await action(item+' a');
  await page.waitForURL(origin+link);
  assert.equal(await page.locator('#'+link.split('#')[1]).count(),1);
  checks.push('directory searches, reset, deep-linked FAQ and original guide passage');
}
let browser;
try {
  const current = await serve('dist');
  const original = report.compared ? await serve(process.argv[2]) : null;
  if (original) assert.deepEqual(paths, routes(process.argv[2]), 'HTML route set changed');
  browser = await chromium.launch({executablePath: process.env.CHROME_PATH, args:["--disable-gpu", "--force-color-profile=srgb"]});
  report.chromium = browser.version();
  for (const viewport of [{width:390,height:844}, {width:1440,height:900}]) {
    const result = {viewport, rendered:0, sameTextAndMeta:0, sameScreenshot:0, pixelNoise:[], interactions:[]};
    report.checks.push(result);
    const mobile = viewport.width < 600;
    const page = await session(browser, current, viewport, mobile, original);
    for (const path of paths) {
      const key = viewport.width + ' ' + path;
      if (process.env.SEO_VERBOSE) console.log('Checking', key);
      // Compare sequentially in the same foreground tab to avoid compositor differences.
      const before = original && await rendered(page, original + path, true);
      const now = await rendered(page, current + path, !!original);
      if (path === '/') {
        await page.waitForTimeout(150);
        result.homeLabMs = await page.evaluate(() => ({
          ttfb: Math.round(performance.getEntriesByType('navigation')[0].responseStart),
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
          lcpCandidate: window.lastLcp ?? null,
        }));
      }
      if (now.overflow > 1) fail(key + ' horizontal overflow ' + now.overflow);
      if (!now.text.trim()) fail(key + ' no rendered text');
      result.rendered++;
      if (original) {
        if (['title','description','text'].every(field => now[field] === before[field])) result.sameTextAndMeta++;
        else fail(key + ' text, title or description changed');
        if (now.image.equals(before.image)) result.sameScreenshot++;
        else {
          const delta = await pixelDelta(now.image, before.image);
          if (delta.maxDelta <= 2 && delta.channels <= 100) result.pixelNoise.push({path, ...delta});
          else fail(key + ' viewport screenshot changed ' + JSON.stringify(delta));
        }
      }
    }
    await interactions(page, current, result.interactions);
    console.log(result);
    // Image route handlers can still be disposing a response after the final navigation.
    await page.context().unrouteAll({behavior:'wait'});
    await page.context().close();

  }
} catch (e) { fail(e.message); }
finally {
  await browser?.close();
  for (const s of servers) s.close();
  report.status = report.failures.length ? 'failed' : 'passed';
  mkdirSync('seo/technical', {recursive:true});
  writeFileSync('seo/technical/browser-audit.json', JSON.stringify(report,null,2) + '\n');
  if (report.failures.length) process.exitCode = 1;
}
