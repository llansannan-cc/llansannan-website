// Runs after `astro build` and before Pagefind.
//
// The pages are written once, with English and Welsh side by side. This script
// turns each built page into two separate pages so search engines see one
// language per address:
//
//   English  ->  the normal address, e.g. /meetings/
//   Welsh    ->  the same address under /cy/, e.g. /cy/meetings/
//
// For each copy it: keeps only that language's text, sets <html lang>, writes
// the matching title and description, adds hreflang links pointing at the other
// language, points the language switch at the other copy, rewrites internal
// links in the Welsh copy to stay under /cy/, and finally rewrites
// sitemap-0.xml so it lists both languages with their hreflang alternates.
//
// Pages that are not part of the public site (admin, pagefind, 404) are left alone.

import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { cyPath, unmappedParts } from '../src/lib/cy-path.mjs';

const DIST = 'dist';
const config = JSON.parse(await fs.readFile('src/data/config.json', 'utf8'));
const SITE = config.site.url.replace(/\/$/, '');
const SKIP_TOP = new Set(['pagefind', 'admin', 'assets', 'cy', '_astro']);

// ---- find every built page ------------------------------------------------
async function findPages(dir, rel = '') {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (rel === '' && SKIP_TOP.has(entry.name)) continue;
      out.push(...await findPages(path.join(dir, entry.name), `${rel}${entry.name}/`));
    } else if (entry.name === 'index.html') {
      out.push({ file: path.join(dir, entry.name), route: `/${rel}` });
    }
  }
  return out;
}

// ---- helpers ----------------------------------------------------------------
const toCyHref = (href) => {
  if (!href) return href;
  let h = href.startsWith(SITE) ? href.slice(SITE.length) || '/' : href;
  if (!h.startsWith('/') || h.startsWith('//')) return href;            // external, #anchor, mailto:, tel:
  const m = h.match(/^([^?#]*)(.*)$/);
  const [, p, rest] = m;
  if (p === '/cy' || p.startsWith('/cy/')) return href;
  if (!p.endsWith('/')) return href;                                    // a file (PDF, image...) - not a page
  if (/^\/(assets|pagefind|admin|_astro)\//.test(p)) return href;
  return `${cyPath(p)}${rest}`;
};

// Attributes such as aria-label and alt carry "Welsh / English" (or the other way round).
// Keep only the part for this language.
const ENGLISH_FIRST = /^(Map of|Language|Next meeting|Meeting dates)/;
function splitBilingualAttrs($, lang) {
  $('[aria-label], [alt], [title]').each((_, el) => {
    for (const attr of ['aria-label', 'alt', 'title']) {
      const v = $(el).attr(attr);
      if (!v || !v.includes(' / ')) continue;
      const parts = v.split(' / ');
      if (parts.length !== 2) continue;
      const [first, second] = parts;
      const [en, cy] = ENGLISH_FIRST.test(first) ? [first, second] : [second, first];
      $(el).attr(attr, lang === 'en' ? en : cy);
    }
  });
}

function transform(html, lang, route) {
  const $ = cheerio.load(html);
  const other = lang === 'en' ? 'cy' : 'en';
  const enUrl = `${SITE}${route}`;
  const cyUrl = `${SITE}${cyPath(route)}`;

  // Read the Welsh hints that the layout carries, then remove them.
  const titleCy = $('meta[name="ll:title-cy"]').attr('content');
  const descCy = $('meta[name="ll:description-cy"]').attr('content');
  $('meta[name^="ll:"]').remove();

  // Keep only this language's text.
  $(`body [lang="${other}"]`).not('[data-keep]').remove();

  splitBilingualAttrs($, lang);

  // Document language.
  $('html').attr({ lang: lang === 'en' ? 'en-GB' : 'cy-GB', 'data-lang': lang });

  if (lang === 'cy') {
    if (titleCy) {
      $('title').text(titleCy);
      $('meta[property="og:title"]').attr('content', titleCy);
    }
    if (descCy) {
      $('meta[name="description"]').attr('content', descCy);
      $('meta[property="og:description"]').attr('content', descCy);
    }
    $('meta[property="og:site_name"]').attr('content', config.site.name_cy);
    $('meta[property="og:locale"]').attr('content', 'cy_GB');
    $('meta[property="og:locale:alternate"]').attr('content', 'en_GB');
    $('meta[property="og:image:alt"]').attr('content',
      "Pentref Llansannan a'r bryniau ym Mro Aled, gydag enw Cyngor Cymuned Llansannan a'r arwyddlun cerflun");
    $('link[rel="canonical"]').attr('href', cyUrl);
    $('meta[property="og:url"]').attr('content', cyUrl);

    // Welsh name first in the structured data.
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const data = JSON.parse($(el).html());
        for (const node of data['@graph'] || []) {
          if (node.name && node.alternateName) [node.name, node.alternateName] = [node.alternateName, node.name];
          if (node['@type'] === 'WebSite') node.url = `${SITE}/cy/`;
        }
        for (const node of data['@graph'] || []) node.inLanguage = 'cy-GB';
        $(el).text(JSON.stringify(data));
      } catch { /* leave as is */ }
    });

    // Keep visitors inside the Welsh copy.
    $('a[href]').each((_, el) => {
      const a = $(el);
      if (a.is('[data-lang-switch]')) return;
      a.attr('href', toCyHref(a.attr('href')));
    });
  }

  // hreflang links.
  $('link[rel="alternate"][hreflang]').remove();
  $('link[rel="canonical"]').after(
    `\n  <link rel="alternate" hreflang="en" href="${enUrl}">` +
    `\n  <link rel="alternate" hreflang="cy" href="${cyUrl}">` +
    `\n  <link rel="alternate" hreflang="x-default" href="${enUrl}">`
  );

  // The language switch is a plain link to the other copy.
  $('[data-lang-switch]').each((_, el) => {
    const a = $(el);
    if (lang === 'en') {
      a.attr({ href: cyPath(route), lang: 'cy', hreflang: 'cy' }).text('Cymraeg');
    } else {
      a.attr({ href: route, lang: 'en', hreflang: 'en' }).text('English');
    }
    a.removeAttr('data-lang-switch').removeAttr('data-keep');
  });
  $('[data-keep]').removeAttr('data-keep');

  return $.html();
}

// ---- run ----------------------------------------------------------------------
const pages = (await findPages(DIST)).filter(p => !p.route.startsWith('/404'));
for (const { route } of pages) {
  const missing = unmappedParts(route);
  if (missing.length) console.warn(`[build-languages] WARNING: no Welsh address for "${missing.join('", "')}" (${route}) - add it to src/lib/cy-path.mjs`);
}
for (const { file, route } of pages) {
  const html = await fs.readFile(file, 'utf8');
  const en = transform(html, 'en', route);
  const cy = transform(html, 'cy', route);
  await fs.writeFile(file, en);
  const cyFile = path.join(DIST, cyPath(route), 'index.html');
  await fs.mkdir(path.dirname(cyFile), { recursive: true });
  await fs.writeFile(cyFile, cy);
}

// ---- sitemap with hreflang alternates --------------------------------------
const urls = pages.map(({ route }) => {
  const en = `${SITE}${route}`;
  const cy = `${SITE}${cyPath(route)}`;
  const alts =
    `<xhtml:link rel="alternate" hreflang="en" href="${en}"/>` +
    `<xhtml:link rel="alternate" hreflang="cy" href="${cy}"/>` +
    `<xhtml:link rel="alternate" hreflang="x-default" href="${en}"/>`;
  return `<url><loc>${en}</loc>${alts}</url><url><loc>${cy}</loc>${alts}</url>`;
}).join('');
await fs.writeFile(
  path.join(DIST, 'sitemap-0.xml'),
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`
);

console.log(`[build-languages] ${pages.length} pages written in English and Welsh (${pages.length * 2} total)`);
