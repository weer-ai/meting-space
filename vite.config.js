import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const ILLO_DIR = path.join(root, "public/illustrations");
const PARTIALS = path.join(root, "src/partials");

const PAGES = ["index.html", "cohort/index.html", "minutes/index.html", "log/index.html", "zh/cohort/index.html"];

const readIllos = () => JSON.parse(fs.readFileSync(path.join(root, "illustrations.json"), "utf8"));
const exists = (file) => fs.existsSync(path.join(ILLO_DIR, file));
const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function parseAttrs(str) {
  const attrs = {};
  for (const m of str.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[m[1]] = m[2] ?? true;
  return attrs;
}

/** Width variants listed in illustrations.json ("widths": [960, 1344]) live next to each other as name-960.webp … */
const variants = (item) =>
  item.widths ? item.widths.map((w) => ({ w, file: item.file.replace(/(\.\w+)$/, `-${w}$1`) })) : null;

/** The art counts as delivered when the file (or every width variant) exists. */
const hasArt = (item) => (variants(item) ? variants(item).every((v) => exists(v.file)) : exists(item.file));

/** Largest file for src; srcset from width variants, else 1x/2x when a "-1x" file sits next to the full-size one. */
const mainFile = (item) => (variants(item) ? variants(item).at(-1).file : item.file);

function srcset(item) {
  const v = variants(item);
  if (v) return v.map((x) => `/illustrations/${x.file} ${x.w}w`).join(", ");
  const oneX = item.file.replace(/(\.\w+)$/, "-1x$1");
  return exists(oneX) ? `/illustrations/${oneX} 1x, /illustrations/${item.file} 2x` : null;
}

function placeholder(name, item, cls) {
  return (
    `<div class="illo-ph ${cls}" style="aspect-ratio: ${item.width} / ${item.height}" aria-hidden="true" data-illo="${name}">` +
    `<span class="illo-ph__file">${escape(item.file)}</span>` +
    `<span class="illo-ph__desc">${escape(item.desc)}</span></div>`
  );
}

function image(name, item, cls, eager, sizesAttr) {
  const set = srcset(item);
  const sizes = variants(item) ? ` sizes="${sizesAttr || item.sizes || "100vw"}"` : "";
  return (
    `<img class="illo ${cls}" src="/illustrations/${mainFile(item)}"${set ? ` srcset="${set}"${sizes}` : ""}` +
    ` width="${item.width}" height="${item.height}" alt="" decoding="async"` +
    (eager ? ` fetchpriority="high"` : ` loading="lazy"`) +
    ` data-illo="${name}" />`
  );
}

function renderIllo(attrs, illos) {
  const name = attrs.name;
  const item = illos[name];
  if (!item) return `<!-- TODO(ting): unknown illustration "${name}" -->`;
  const cls = attrs.class || "";
  const eager = Boolean(attrs.eager);
  // "optional": layers that must not show a placeholder render nothing until their art exists.
  const one = (n, c) =>
    hasArt(illos[n]) ? image(n, illos[n], c, eager, attrs.sizes) : attrs.optional ? "" : placeholder(n, illos[n], c);

  if (!attrs.mobile) return one(name, cls);

  const mobile = illos[attrs.mobile];
  if (hasArt(item) && hasArt(mobile)) {
    const mset = srcset(mobile) || `/illustrations/${mobile.file}`;
    const msizes = variants(mobile) ? ` sizes="${mobile.sizes || "100vw"}"` : "";
    return (
      `<picture class="${cls}"><source media="(max-width: 767px)" srcset="${mset}"${msizes} width="${mobile.width}" height="${mobile.height}" />` +
      image(name, item, "", eager) +
      `</picture>`
    );
  }
  return one(name, `${cls} only-desktop`) + one(attrs.mobile, `${cls} only-mobile`);
}

// TODO(ting): the public domain. Social cards need absolute URLs; meting.space still points at Framer until launch.
const SITE_URL = (process.env.SITE_URL || "https://meting.space").replace(/\/$/, "");
const OG_IMAGE = "og-image.png"; // public/og-image.png, 1200 × 630
const OG_ALT = "Don't fly a paper plane into the AI era."; // the headline printed on the image (CONTENT.md hero)

function socialMeta(html, pagePath) {
  const pick = (re) => (html.match(re) || [])[1] || "";
  const title = pick(/<meta property="og:title" content="([^"]*)"/) || pick(/<title>([^<]*)<\/title>/);
  const desc = pick(/<meta name="description" content="([^"]*)"/);
  const route = "/" + pagePath.replace(/^\//, "").replace(/index\.html$/, "").replace(/\/$/, "");
  const url = SITE_URL + (route === "/" ? "/" : route);
  const tags = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", "me/ting space"],
    ["property", "og:url", url],
    ["property", "og:description", desc],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", desc],
  ];
  if (fs.existsSync(path.join(root, "public", OG_IMAGE))) {
    const img = `${SITE_URL}/${OG_IMAGE}`;
    tags.push(
      ["property", "og:image", img],
      ["property", "og:image:width", "1200"],
      ["property", "og:image:height", "630"],
      ["property", "og:image:alt", OG_ALT],
      ["name", "twitter:image", img],
      ["name", "twitter:image:alt", OG_ALT],
    );
  }
  return tags.map(([k, n, v]) => `<meta ${k}="${n}" content="${escape(v)}" />`).join("\n    ");
}

/** Serve /cohort, /zh/cohort … from their folder index, like Vercel's cleanUrls. */
function cleanUrls(req, _res, next) {
  const [pathname, query = ""] = req.url.split("?");
  const page = PAGES.find((p) => p !== "index.html" && "/" + p.replace(/\/index\.html$/, "") === pathname);
  if (page) req.url = `/${page}${query ? "?" + query : ""}`;
  next();
}

/** Build-time HTML helpers: partials, illustration slots, station pins, nav state. */
function sitePlugin() {
  return {
    name: "meting-site-html",
    configureServer(server) {
      server.middlewares.use(cleanUrls);
      server.watcher.add([ILLO_DIR, PARTIALS, path.join(root, "illustrations.json")]);
      const reload = (file) => {
        if (file.startsWith(ILLO_DIR) || file.startsWith(PARTIALS) || file.endsWith("illustrations.json")) {
          server.ws.send({ type: "full-reload" });
        }
      };
      server.watcher.on("add", reload);
      server.watcher.on("unlink", reload);
      server.watcher.on("change", reload);
    },
    configurePreviewServer(server) {
      server.middlewares.use(cleanUrls);
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const illos = readIllos();

        // Partials (one level of nesting is enough here).
        for (let i = 0; i < 2; i++) {
          html = html.replace(/<!--\s*@include\s+([\w.-]+)\s*-->/g, (_, file) =>
            fs.readFileSync(path.join(PARTIALS, file), "utf8"),
          );
        }

        html = html.replace(/<illo\s+([^>]*?)\s*\/?>(?:<\/illo>)?/g, (_, a) => renderIllo(parseAttrs(a), illos));

        // Station pins read their positions from illustrations.json.
        const pins = illos["terminal-panorama"].pins;
        html = html.replace(/data-pin="(\d+)"/g, (m, n) => {
          const p = pins[Number(n) - 1];
          return p ? `${m} style="--x: ${p.x}%; --y: ${p.y}%"${p.y > 50 ? " data-up" : ""}` : m;
        });

        // Layers that only make sense once their art exists (data-needs="name") stay hidden until then.
        // data-needs="a b": every listed file must exist; data-needs-any="a b": at least one.
        html = html.replace(/data-needs(-any)?="([\w\s-]+)"/g, (m, any, list) => {
          const names = list.trim().split(/\s+/);
          const ok = (n) => illos[n] && hasArt(illos[n]);
          return (any ? names.some(ok) : names.every(ok)) ? m : `${m} hidden`;
        });

        // Hero preload, only once the real art exists; one per breakpoint so each device fetches one image.
        const hero = illos["hero-paper-planes"];
        const heroM = illos["hero-paper-planes-mobile"];
        const preload = (item, media) =>
          `<link rel="preload" as="image" href="/illustrations/${mainFile(item)}"` +
          (variants(item) ? ` imagesrcset="${srcset(item)}" imagesizes="${item.sizes || "100vw"}"` : "") +
          ` media="${media}" fetchpriority="high" />`;
        html = html.replace(
          "<!-- @preload-hero -->",
          hasArt(hero) && hasArt(heroM)
            ? preload(hero, "(min-width: 768px)") + "\n    " + preload(heroM, "(max-width: 767px)")
            : "",
        );

        // Social cards: og + twitter meta built from each page's own title and description.
        html = html.replace("<!-- @og-image -->", () => socialMeta(html, ctx.path));

        // Mark the current page in the nav.
        const route = "/" + ctx.path.replace(/^\//, "").replace(/index\.html$/, "").replace(/\/$/, "");
        html = html.replace(/<a([^>]*?) data-nav href="([^"]+)"/g, (m, pre, href) =>
          href === route ? `<a${pre} data-nav aria-current="page" href="${href}"` : m,
        );
        return html;
      },
    },
  };
}

/** Build only: inline each page's CSS so the first paint doesn't wait for a stylesheet request. */
function inlineCss() {
  return {
    name: "meting-inline-css",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        return html.replace(/<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/g, (tag, file) => {
          const asset = ctx.bundle[file];
          return asset ? `<style>${asset.source}</style>` : tag;
        });
      },
    },
  };
}

export default defineConfig({
  appType: "mpa",
  plugins: [sitePlugin(), inlineCss()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        PAGES.filter((p) => fs.existsSync(path.join(root, p))).map((p) => [p.replace(/\/?index\.html$/, "") || "home", p]),
      ),
    },
  },
});
