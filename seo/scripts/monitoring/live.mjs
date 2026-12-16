// Manual public GETs only. Never follow redirects, links, sitemap entries or user-supplied URLs.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import { navigation } from './navigation.mjs';

const origin = 'https://carrotplanetguide.com';
const standalone = ['/library/', '/faq/'];
const quick = [
  '/', ...standalone, '/about/', '/category/guides/', '/read/', '/tools/upgrade-machine-unlock-checklist/',
  '/guides/carrot-planet-bunnybots-dock-zone/', '/settings/carrot-planet-voice-chat/'
];
const historical = ['/disclaimer/'];
const missing = '/does-not-exist-20261215/';

// Historical expectations are review signals, never instructions to change a route.
export function targets(mapping) {
  const paths = new Set(quick);
  if (mapping !== undefined) {
    for (const {page, candidate} of mapping) {
      if (!candidate) continue;
      if (typeof page !== 'string' || !/^\/(?:[a-z0-9-]+\/)*$/.test(page) ||
          page.length > 200 || historical.includes(page) || page === missing)
        throw new Error('Unexpected candidate path in reviewed mapping');
      paths.add(page);
      if (paths.size > 40) throw new Error('Review the live request budget before expanding the sample');
    }
  }
  return [
    ...[...paths, '/robots.txt', '/sitemap.xml', ...historical].map(path => ({url: origin + path, expectedStatus: 200})),
    {url: origin + missing, expectedStatus: 404},
    ...['/about/', '/disclaimer/'].map(path => ({
      url: 'https://www.carrotplanetguide.com' + path, expectedStatus: 301, expectedLocation: origin + path
    }))
  ];
}

// A fallback can return 200 with the requested title and URL but the wrong page body.
// Compare the static main content only, without exposing any response text in reports.
function mainDigest(document) {
  const elements = [document];
  for (const node of elements) {
    if (node.tagName === 'main') {
      const text = n => ['script','style','template'].includes(n.tagName) ? '' :
        n.nodeName === '#text' ? n.value : (n.childNodes ?? []).map(text).join(' ');
      const value = text(node).replace(/\s+/g, ' ').trim();
      return value ? createHash('sha256').update(value).digest('hex') : null;
    }
    elements.push(...(node.childNodes ?? []));
  }
  return null;
}

function snapshot(html, url) {
  const document = parse(html);
  const nodes = document.childNodes.find(n=>n.tagName==='html').childNodes.find(n=>n.tagName==='head').childNodes;
  const lookup = (key,value,name) => nodes.find(n=>n.attrs?.some(a=>a.name===key && a.value===value))?.attrs.find(a=>a.name===name)?.value;
  const graph = nodes.filter(n=>n.attrs?.some(a=>a.value==='application/ld+json')).flatMap(n=>JSON.parse(n.childNodes[0].value)['@graph']??[]);
  return {...navigation(document, url),
    ...(standalone.includes(new URL(url).pathname) ? {mainDigest:mainDigest(document)} : {}),
    title:nodes.find(n=>n.tagName==='title')?.childNodes[0]?.value, canonical:lookup('rel','canonical','href'),
    robots:lookup('name','robots','content'),schema:graph.map(n=>n['@type']).sort()};
}

function inspect(target, response, readLocal) {
  const {url, expectedStatus, expectedLocation} = target;
  const path = new URL(url).pathname;
  const {at = null, status = null, body, location = null, xRobots = null} = response ?? {};
  const problems = [];
  const row = {...target, path, at, status, location, xRobots, problems};
  if (!status || body == null) {
    problems.push('response not verified');
    return row;
  }
  row.sha256 = createHash('sha256').update(body).digest('hex');
  if (status !== expectedStatus) problems.push('status expected ' + expectedStatus);
  if (expectedLocation && location !== expectedLocation) problems.push('Location expected ' + expectedLocation);
  if (expectedStatus === 200 && xRobots) problems.push('review X-Robots-Tag');
  const html = path.endsWith('/');
  try {
    const actual = html && snapshot(body.toString(), url);
    if (actual) Object.assign(row, {
      title: actual.title, canonical: actual.canonical, robots: actual.robots, indexLinks: actual.indexLinks.length
    });
    if (status === 200 && expectedStatus === 200) {
      const legacy = historical.includes(path);
      const local = readLocal(legacy ? '/' : path).toString();
      if (html) {
        const built = snapshot(local, legacy ? origin + '/' : url);
        if (standalone.includes(path)) {
          if (actual.canonical !== url) problems.push('expected self canonical');
          if (!actual.mainDigest) problems.push('missing static main content');
        }
        const keys = legacy ? ['canonical', 'robots', 'title'] : Object.keys(built);
        for (const key of keys) {
          if (JSON.stringify(actual[key]) !== JSON.stringify(built[key]))
            problems.push((legacy ? 'review historical home alias: ' : 'build differs: ') + key);
        }
      } else if (body.toString().trim() !== local.trim()) problems.push('build differs');
    }
  } catch {
    problems.push('could not parse response or compare local build');
  }
  return row;
}

// Resolve first-hop destinations only against the fixed set of sampled URLs.
export function createReport(plan, responses, readLocal) {
  const byUrl = new Map(responses.map(r => [r.url, r]));
  const samples = plan.map(target => inspect(target, byUrl.get(target.url), readLocal));
  for (const row of samples) {
    if (row.expectedLocation && row.location === row.expectedLocation &&
        byUrl.get(row.expectedLocation)?.status !== 200) row.problems.push('review destination status');
  }
  const total = samples.length, flagged = samples.filter(r => r.problems.length).length;
  return {origin, summary: {total, passed: total - flagged, flagged}, samples};
}

async function main(args) {
  if (args.some(arg => !['--full', '--json'].includes(arg))) throw new Error('Usage: live [--full] [--json]');
  const plan = targets(args.includes('--full') ? JSON.parse(readFileSync('seo/mapping/page-mapping.json')) : undefined);
  const responses = [];
  for (const {url} of plan) {
    await wait(800);
    try {
      const output = execFileSync('curl', ['-q','-sS','--compressed','--max-time','15','--max-filesize','1500000',
        '--write-out','\n%{http_code}\n%header{location}\n%header{x-robots-tag}',url], {maxBuffer:1800000});
      // Parse only the three appended lines. Hash the unmodified, decompressed response bytes.
      const tail = () => {
        const split = end > 0 ? output.lastIndexOf(10, end - 1) : -1;
        if (split < 0) throw new Error('Incomplete HTTP metadata');
        const value = output.toString('utf8', split + 1, end);
        end = split;
        return value || null;
      };
      let end = output.length;
      const xRobots = tail(), location = tail(), status = Number(tail());
      responses.push({at:new Date().toISOString(), url, status, location, xRobots, body:output.subarray(0, end)});
    } catch {
      responses.push({at:new Date().toISOString(), url});
    }
  }
  const report = createReport(plan, responses, path => readFileSync('dist' + path + (path.endsWith('/') ? 'index.html' : '')));
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else for (const row of report.samples) console.log(JSON.stringify(row));
  if (report.summary.flagged) process.exitCode = 1;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
