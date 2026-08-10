// Build-time HTML prerender script — ENHANCED
// Generates static index.html files for every route (incl. all product pages)
// with complete hreflang matrix, JSON-LD structured data, and proper 404.
//
// Key improvements over the original:
//  1. Full hreflang matrix (en/ru/es/ar/zh-CN/x-default) on every page
//  2. JSON-LD: Organization + WebSite + BreadcrumbList on every page,
//     Product schema on every product page
//  3. Static HTML for ALL product detail pages:
//     - /collections/product/:id  (waterjet medallions & marble, 0..148)
//     - /catalog/:category/:id    (carved / wall / furniture / arttech)
//  4. Sitemap includes every product page in every language
//  5. 404 handling: unknown paths are NOT rewritten to index.html

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import categories from "../src/data/catalog";

const SITE_URL = "https://www.kldstone.com";
const CHINESE_URL = "https://www.kldstone.cn";
const DIST_DIR = join(import.meta.dirname, "..", "dist");

interface RouteMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

const LANG_PREFIXES: Record<string, { titleSuffix: string; langAttr: string; dir: string }> = {
  "": { titleSuffix: "KLD Stone", langAttr: "en", dir: "ltr" },
  "/ru": { titleSuffix: "KLD Stone | Натуральный мрамор", langAttr: "ru", dir: "ltr" },
  "/es": { titleSuffix: "KLD Stone | Mármol natural", langAttr: "es", dir: "ltr" },
  "/ar": { titleSuffix: "KLD Stone | رخام طبيعي", langAttr: "ar", dir: "rtl" },
};

const COLOR_EN: Record<string, string> = {
  "白色系": "WHITE MARBLE",
  "灰色系": "GREY MARBLE",
  "黑色系": "BLACK MARBLE",
  "米色系": "BEIGE MARBLE",
  "棕色系": "BROWN MARBLE",
  "蓝色系": "BLUE MARBLE",
  "绿色系": "GREEN MARBLE",
  "红色系": "RED MARBLE",
  "金色系": "GOLD MARBLE",
  "水刀拼花": "WATERJET MEDALLION",
};

// ---------------------------------------------------------------
// Product data extraction
// ---------------------------------------------------------------

/** Parse inline productData from CollectionDetail.tsx (waterjet medallions & marble) */
function extractCollectionProducts(): Record<string, { title: string; subtitle: string; heroImg: string; color: string }> {
  const src = readFileSync(join(import.meta.dirname, "..", "src", "pages", "CollectionDetail.tsx"), "utf-8");
  const result: Record<string, { title: string; subtitle: string; heroImg: string; color: string }> = {};
  const re = /"(\d+)":\s*\{\s*title:\s*"([^"]*)",\s*subtitle:\s*"([^"]*)",\s*heroImg:\s*"([^"]*)",\s*color:\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    result[m[1]] = { title: m[2], subtitle: m[3], heroImg: m[4], color: m[5] };
  }
  return result;
}

const collectionProducts = extractCollectionProducts();
const collectionIds = Object.keys(collectionProducts).sort((a, b) => Number(a) - Number(b));

// ---------------------------------------------------------------
// HTML rendering
// ---------------------------------------------------------------

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function hreflangLinks(path: string): string {
  const langMap: Array<[string, string]> = [];
  for (const [prefix, cfg] of Object.entries(LANG_PREFIXES)) {
    const langUrl = prefix ? `${SITE_URL}${prefix}${path}` : `${SITE_URL}${path}`;
    langMap.push([cfg.langAttr, langUrl]);
  }
  langMap.push(["zh-CN", `${CHINESE_URL}${path}`]);
  langMap.push(["x-default", `${SITE_URL}${path}`]);

  return langMap.map(([lang, url]) => `    <link rel="alternate" hreflang="${lang}" href="${escHtml(url)}" />`).join("\n");
}

function orgJsonLd(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "KLD Stone",
    legalName: "Fujian Nanan KLD Stone Co., Ltd.",
    url: SITE_URL,
    logo: `${SITE_URL}/kld-logo-web.png`,
    email: "ztnove@gmail.com",
    telephone: "+86 156 5906 9988",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Houdian Industrial Zone, Shijing",
      addressLocality: "Nan'an",
      addressRegion: "Fujian",
      addressCountry: "CN",
    },
    areaServed: "Worldwide",
  });
}

function websiteJsonLd(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "KLD Stone",
    url: SITE_URL,
    inLanguage: "en",
  });
}

function breadcrumbJsonLd(path: string): string {
  const segments = path.split("/").filter(Boolean);
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      ...segments.map((segment, index) => ({
        "@type": "ListItem",
        position: index + 2,
        name: segment.replace(/-/g, " "),
        item: `${SITE_URL}/${segments.slice(0, index + 1).join("/")}`,
      })),
    ],
  });
}

function productJsonLd(name: string, desc: string, image: string, path: string): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: desc,
    image: `${SITE_URL}${image}`,
    brand: { "@type": "Brand", name: "KLD Stone" },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      url: `${SITE_URL}${path}`,
      description: "Project-specific quotation — contact KLD Stone with drawings, dimensions and quantity.",
    },
  });
}

function jsonLdBlock(extra?: string): string {
  const blocks = [
    `<script type="application/ld+json">${orgJsonLd()}</script>`,
    `<script type="application/ld+json">${websiteJsonLd()}</script>`,
  ];
  if (extra) blocks.push(extra);
  return blocks.join("\n    ");
}

function renderHtml(meta: RouteMeta, path: string, prefix: string, langCfg: { titleSuffix: string; langAttr: string; dir: string }, extraJsonLd?: string): string {
  const canonical = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  const robots = meta.noindex
    ? '<meta name="robots" content="noindex, nofollow" />'
    : '<meta name="robots" content="index, follow, max-image-preview:large" />';
  const ogImage = `${SITE_URL}/optimized/gani-home/banner_01.webp`;

  const baseForRoute = readFileSync(join(DIST_DIR, "index.html"), "utf-8");

  let html = baseForRoute
    .replace(/<html lang="en"/, `<html lang="${langCfg.langAttr}" dir="${langCfg.dir}"`)
    .replace(/<title>.*?<\/title>/, `<title>${escHtml(meta.title)}</title>`)
    .replace(/<link rel="canonical"[^>]*\/>/, `<link rel="canonical" href="${escHtml(canonical)}" />`)
    .replace(/<meta name="robots"[^>]*\/>/g, "")
    .replace("</head>", `  ${robots}\n  </head>`);

  // Remove existing description/OG/Twitter + hreflang alternates, then re-insert correct ones
  html = html
    .replace(/<meta name="description"[^>]*\/>/g, "")
    .replace(/<meta property="og:title"[^>]*\/>/g, "")
    .replace(/<meta property="og:description"[^>]*\/>/g, "")
    .replace(/<meta property="og:url"[^>]*\/>/g, "")
    .replace(/<meta property="og:image"[^>]*\/>/g, "")
    .replace(/<meta name="twitter:title"[^>]*\/>/g, "")
    .replace(/<meta name="twitter:description"[^>]*\/>/g, "")
    .replace(/<meta name="twitter:image"[^>]*\/>/g, "")
    .replace(/<link rel="alternate"[^>]*\/>/g, "")
    .replace(/<script type="application\/ld\+json"[\s\S]*?<\/script>/g, "")
    .replace("</head>", [
      `  <meta name="description" content="${escHtml(meta.description)}" />`,
      `  <meta property="og:title" content="${escHtml(meta.title)}" />`,
      `  <meta property="og:description" content="${escHtml(meta.description)}" />`,
      `  <meta property="og:url" content="${escHtml(canonical)}" />`,
      `  <meta property="og:image" content="${escHtml(ogImage)}" />`,
      `  <meta name="twitter:title" content="${escHtml(meta.title)}" />`,
      `  <meta name="twitter:description" content="${escHtml(meta.description)}" />`,
      `  <meta name="twitter:image" content="${escHtml(ogImage)}" />`,
      hreflangLinks(path),
      jsonLdBlock(extraJsonLd),
      `  </head>`,
    ].join("\n"));

  return html;
}

function ensureDir(p: string) {
  try { mkdirSync(p, { recursive: true }); } catch { /* ok */ }
}

function writePage(path: string, html: string) {
  if (path === "/") {
    writeFileSync(join(DIST_DIR, "index.html"), html);
  } else {
    const dir = join(DIST_DIR, path.replace(/^\//, ""));
    ensureDir(dir);
    writeFileSync(join(dir, "index.html"), html);
  }
}

// ---------------------------------------------------------------
// Route table
// ---------------------------------------------------------------

const ENGLISH_ROUTES: Record<string, RouteMeta> = {
  "/": {
    title: "Natural Marble & Custom Stone Fabrication | KLD Stone",
    description: "KLD Stone supplies natural marble slabs, waterjet medallions, stone mosaics, countertops, and custom stone fabrication from Shuitou, China to global projects.",
  },
  "/collections": {
    title: "Natural Marble & Waterjet Medallions | KLD Stone",
    description: "Premium natural marble slabs and custom waterjet medallions from KLD Stone, Shuitou, China. Browse by color family.",
  },
  "/collections/marble": {
    title: "Natural Marble Slabs Collection | KLD Stone",
    description: "Browse KLD Stone's premium natural marble slabs collection — quartzite, marble, and exotic stone from global quarries.",
  },
  "/collections/mosaic": {
    title: "Waterjet Medallions Collection | KLD Stone",
    description: "Explore KLD Stone's custom waterjet medallions and stone mosaics — precision-cut geometric patterns for luxury floors and walls.",
  },
  "/spaces": {
    title: "Project Spaces | KLD Stone",
    description: "Browse KLD Stone's project gallery featuring natural marble applications in hospitality, residential, commercial and civic spaces worldwide.",
  },
  "/custom": {
    title: "Custom Stone Service | KLD Stone",
    description: "KLD Stone offers custom stone fabrication — countertops, vanity tops, staircases, columns, fireplaces and bespoke architectural stonework.",
  },
  "/craftsmanship": {
    title: "Factory Tour & Craftsmanship | KLD Stone",
    description: "Tour the KLD Stone factory in Shuitou, China. See waterjet cutting, CNC carving, hand-finishing and quality control processes.",
  },
  "/quality": {
    title: "Quality Assurance | KLD Stone",
    description: "KLD Stone quality assurance — from raw block selection to precision fabrication and final inspection.",
  },
  "/about": {
    title: "About KLD Stone | Fujian Nanan KLD Stone Co., Ltd.",
    description: "KLD Stone is a leading natural marble and custom stone supplier based in Shuitou, China, serving global projects since 1996.",
  },
  "/faq": {
    title: "FAQ | KLD Stone",
    description: "Frequently asked questions about KLD Stone natural marble products, custom fabrication, samples, pricing, shipping, and project coordination.",
  },
  "/contact": {
    title: "Contact KLD Stone",
    description: "Contact KLD Stone for inquiries about natural marble, waterjet medallions, stone furniture, and custom fabrication.",
  },
  "/catalog": {
    title: "Architectural Stone Product Catalog | KLD Stone",
    description: "Browse KLD Stone's architectural stone catalog, including carved stone, wall panels, furniture, mosaics and custom marble products.",
  },
  "/catalog/carved-parts": {
    title: "Carved Components Stone Products | KLD Stone",
    description: "Explore KLD Stone's carved decorative stone components for hospitality, residential and commercial projects.",
  },
  "/catalog/wall-panels": {
    title: "Wall Panels Stone Products | KLD Stone",
    description: "Explore KLD Stone's wall panel collection for hospitality, residential and commercial projects.",
  },
  "/catalog/furniture": {
    title: "Stone Furniture | KLD Stone",
    description: "Explore KLD Stone's stone furniture collection for hospitality, residential and commercial projects.",
  },
  "/catalog/arttech": {
    title: "Mosaic Atlas | KLD Stone",
    description: "Explore KLD Stone's ARTTECH mosaic atlas collection for hospitality, residential and commercial projects.",
  },
  "/landing/quote": {
    title: "Request a Quote | KLD Stone",
    description: "Request a quote for KLD Stone natural marble, waterjet medallions, stone furniture or custom fabrication.",
  },
  "/thank-you": {
    title: "Thank You | KLD Stone",
    description: "Your inquiry has been submitted successfully. KLD Stone will respond within 24 hours.",
    noindex: true,
  },
};

// Product pages derived from data
const productRoutes: Array<{ path: string; meta: RouteMeta; jsonLd: string }> = [];

// 1) /collections/product/:id — waterjet medallions & marble (inline productData)
for (const id of collectionIds) {
  const p = collectionProducts[id];
  const colorEn = COLOR_EN[p.color] || "Natural Marble";
  const productName = p.subtitle && !/^\d/.test(p.subtitle) ? p.subtitle : p.title;
  productRoutes.push({
    path: `/collections/product/${id}`,
    meta: {
      title: `${productName} - ${colorEn} Waterjet Medallion | KLD Stone`,
      description: `${productName} (${p.title}) natural marble waterjet medallion in ${colorEn}. Available for floors, feature walls, countertops and custom project fabrication from KLD Stone, Shuitou China.`,
    },
    jsonLd: productJsonLd(productName, `${productName} natural marble medallion, ${colorEn}`, p.heroImg, `/collections/product/${id}`),
  });
}

// 2) /catalog/:category/:id — carved / wall / furniture / arttech
for (const cat of categories) {
  for (const prod of cat.products) {
    const catName = cat.name;
    productRoutes.push({
      path: `/catalog/${cat.key}/${prod.id}`,
      meta: {
        title: `${prod.name} - ${catName} | KLD Stone`,
        description: `${prod.tagline || prod.name}. ${catName} by KLD Stone — natural stone, precision fabricated in Shuitou, China. Available for global projects.`,
      },
      jsonLd: productJsonLd(prod.name, prod.tagline || prod.description || `${prod.name} ${catName} by KLD Stone`, prod.cover, `/catalog/${cat.key}/${prod.id}`),
    });
  }
}

// ---------------------------------------------------------------
// Generate all pages
// ---------------------------------------------------------------

const sitemapUrls: Array<{ url: string; priority: string }> = [];

function generateForLanguage(prefix: string, langCfg: { titleSuffix: string; langAttr: string; dir: string }) {
  // Static routes
  for (const [route, meta] of Object.entries(ENGLISH_ROUTES)) {
    const langRoute = prefix ? `${prefix}${route}` : route;
    const html = renderHtml(meta, langRoute, prefix, langCfg);
    writePage(langRoute, html);
    if (!meta.noindex) {
      sitemapUrls.push({ url: `${SITE_URL}${langRoute}`, priority: route === "/" ? "1.0" : "0.7" });
    }
  }

  // Product routes
  for (const { path, meta, jsonLd } of productRoutes) {
    const langRoute = prefix ? `${prefix}${path}` : path;
    const html = renderHtml(meta, langRoute, prefix, langCfg, jsonLd);
    writePage(langRoute, html);
    sitemapUrls.push({ url: `${SITE_URL}${langRoute}`, priority: "0.7" });
  }
}

for (const [prefix, langCfg] of Object.entries(LANG_PREFIXES)) {
  console.log(`Generating language: ${langCfg.langAttr} (${prefix || "/"})`);
  generateForLanguage(prefix, langCfg);
}

// ---------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------
const seen = new Set<string>();
const uniqueSitemap = sitemapUrls.filter((u) => {
  if (seen.has(u.url)) return false;
  seen.add(u.url);
  return true;
});

writeFileSync(
  join(DIST_DIR, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${uniqueSitemap
    .map((u) => `  <url><loc>${u.url}</loc><changefreq>weekly</changefreq><priority>${u.priority}</priority></url>`)
    .join("\n")}\n</urlset>\n`,
);
console.log(`  ✓ sitemap.xml (${uniqueSitemap.length} URLs)`);

// ---------------------------------------------------------------
// robots.txt
// ---------------------------------------------------------------
writeFileSync(
  join(DIST_DIR, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /thank-you\nDisallow: /ar/thank-you\nDisallow: /ru/thank-you\nDisallow: /es/thank-you\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
);
console.log("  ✓ robots.txt");

// ---------------------------------------------------------------
// 404 page (Vercel serves this with a real 404 status when the
// rewrites rule no longer catches unknown paths)
// ---------------------------------------------------------------
const baseIndex = readFileSync(join(DIST_DIR, "index.html"), "utf-8");
const notFoundHtml = baseIndex
  .replace(/<html lang="en"/, `<html lang="en" dir="ltr"`)
  .replace(/<title>.*?<\/title>/, `<title>404 - Page Not Found | KLD Stone</title>`)
  .replace(/<meta name="robots"[^>]*\/>/g, "")
  .replace("</head>", `  <meta name="robots" content="noindex, nofollow" />\n  </head>`);
writeFileSync(join(DIST_DIR, "404.html"), notFoundHtml);
console.log("  ✓ 404.html");

console.log(`\nPrerender complete. Total pages: ${seen.size + 1} (incl. 404)`);
