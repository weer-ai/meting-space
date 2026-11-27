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

/** 1x/2x srcset when a "-1x" file sits next to the full-size one. */
function srcset(file) {
  const oneX = file.replace(/(\.\w+)$/, "-1x$1");
  return exists(oneX) ? `/illustrations/${oneX} 1x, /illustrations/${file} 2x` : null;
}

function placeholder(name, item, cls) {
  return (
    `<div class="illo-ph ${cls}" style="aspect-ratio: ${item.width} / ${item.height}" aria-hidden="true" data-illo="${name}">` +
    `<span class="illo-ph__file">${escape(item.file)}</span>` +
    `<span class="illo-ph__desc">${escape(item.desc)}</span></div>`
  );
}

function image(name, item, cls, eager) {
  const set = srcset(item.file);
  return (
    `<img class="illo ${cls}" src="/illustrations/${item.file}"${set ? ` srcset="${set}"` : ""}` +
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
  const one = (n, c) => (exists(illos[n].file) ? image(n, illos[n], c, eager) : placeholder(n, illos[n], c));

  if (!attrs.mobile) return one(name, cls);

  const mobile = illos[attrs.mobile];
  if (exists(item.file) && exists(mobile.file)) {
    const mset = srcset(mobile.file) || `/illustrations/${mobile.file}`;
    return (
      `<picture class="${cls}"><source media="(max-width: 767px)" srcset="${mset}" width="${mobile.width}" height="${mobile.height}" />` +
      image(name, item, "", eager) +
      `</picture>`
    );
  }
  return one(name, `${cls} only-desktop`) + one(attrs.mobile, `${cls} only-mobile`);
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

        // Hero preload, only once the real art exists.
        const hero = illos["hero-paper-planes"];
        html = html.replace(
          "<!-- @preload-hero -->",
          exists(hero.file)
            ? `<link rel="preload" as="image" href="/illustrations/${hero.file}" fetchpriority="high" />`
            : "",
        );

        const og = illos["og-image"];
        html = html.replace(
          "<!-- @og-image -->",
          exists(og.file)
            ? `<meta property="og:image" content="/illustrations/${og.file}" />`
            : "<!-- TODO(ting): og-image.png not delivered yet -->",
        );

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
