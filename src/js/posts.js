// Field notes: one Markdown file per post in content/log/ (see content/log/README.md).
// Front matter: title, date, module (01–06), summary, optional cover. The body sets the read time.
import illos from "../../illustrations.json";

const MODULES = {
  "01": "Discover",
  "02": "Define",
  "03": "Prototype",
  "04": "Fund",
  "05": "Environment",
  "06": "Resilience",
};

const WORDS_PER_MINUTE = 220;

// README.md and anything starting with "_" (like _template.md) are not posts.
const files = import.meta.glob(["/content/log/*.md", "!/content/log/README.md", "!/content/log/_*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
});

function parse(raw, path) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  const meta = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  const body = m ? raw.slice(m[0].length) : raw;
  const words = body.replace(/[#>*_`[\]()-]/g, " ").split(/\s+/).filter(Boolean).length;
  meta.minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  meta.module = String(meta.module || "").padStart(2, "0");
  meta.slug = path.split("/").pop().replace(/\.md$/, "");
  return meta;
}

export const posts = Object.entries(files)
  .map(([path, raw]) => parse(raw, path))
  .filter((p) => p.title && p.date)
  .sort((a, b) => (a.date < b.date ? 1 : -1));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tbd = (s) => `<span class="tbd">${esc(s)}</span>`;

function formatDate(d) {
  const date = new Date(d + "T00:00:00");
  return Number.isNaN(date.getTime())
    ? d
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/* Posts without a cover get a crop of art that already exists, never an empty box.
   Add more { name, pos } entries here as illustrations arrive. */
// The tall mobile hero gives three distinct 16:9 slices: airliners, the sunset city, the hands.
const FALLBACK_COVERS = [
  { name: "hero-paper-planes-mobile", pos: "50% 27%" },
  { name: "hero-paper-planes-mobile", pos: "50% 64%" },
  { name: "hero-paper-planes-mobile", pos: "50% 96%" },
];
const SIZES = "(max-width: 767px) 85vw, 420px";

function fallbackCover(i) {
  const { name, pos } = FALLBACK_COVERS[i % FALLBACK_COVERS.length];
  const item = illos[name];
  const files = (item.widths || []).map((w) => ({ w, file: item.file.replace(/(\.\w+)$/, `-${w}$1`) }));
  const src = files.length ? files.at(-1).file : item.file;
  const set = files.map((f) => `/illustrations/${f.file} ${f.w}w`).join(", ");
  return `<img src="/illustrations/${src}"${set ? ` srcset="${set}" sizes="${SIZES}"` : ""} alt="" loading="lazy" decoding="async" style="object-position: ${pos}" />`;
}

function cover(p, i) {
  return p.cover
    ? `<img src="${esc(p.cover)}" alt="" loading="lazy" decoding="async" />`
    : fallbackCover(i);
}

// TODO: single post pages are not built yet; until then the card opens the post's spot on /log.
export function postCard(p, i = 0) {
  const module = `${p.module} ${MODULES[p.module] || ""}`.trim();
  return `<li class="post-card" id="${esc(p.slug)}" data-module="${esc(p.module)}">
    <div class="post-card__cover">${cover(p, i)}</div>
    <p class="post-card__meta"><time datetime="${esc(p.date)}">${esc(formatDate(p.date))}</time> · ${p.minutes} min read · ${esc(module)}</p>
    <h3 class="post-card__title"><a href="/log#${esc(p.slug)}">${esc(p.title)}</a></h3>
    ${p.summary ? `<p class="post-card__summary">${esc(p.summary)}</p>` : ""}
    <span class="post-card__more" aria-hidden="true">Read the note →</span>
  </li>`;
}

// Shown while there are fewer than three posts. TODO(ting): first 3 field notes, each with a cover image.
function tbdCard(i) {
  return `<li class="post-card post-card--tbd">
    <div class="post-card__cover">${fallbackCover(i)}</div>
    <p class="post-card__meta">${tbd("[TBD date]")} · ${tbd("[TBD read time]")} · ${tbd("[TBD module]")}</p>
    <h3 class="post-card__title">${tbd(i === 0 ? "[TBD first field note]" : "[TBD field note]")}</h3>
    <p class="post-card__summary">${tbd("[TBD summary]")}</p>
  </li>`;
}

/** Home: the 3 latest posts, padded with TBD cards until three exist. */
export function renderHomePosts() {
  const row = document.querySelector('[data-posts="home"]');
  if (!row) return;
  const latest = posts.slice(0, 3);
  row.innerHTML =
    latest.map(postCard).join("") +
    Array.from({ length: 3 - latest.length }, (_, k) => tbdCard(latest.length + k)).join("");
}

/** /log: all posts with module filter chips. */
export function renderLog() {
  const grid = document.querySelector('[data-posts="log"]');
  const empty = document.querySelector("[data-posts-empty]");
  if (!grid) return;
  if (posts.length) {
    grid.innerHTML = posts.map(postCard).join("");
    empty.hidden = true;
  }
  const chips = [...document.querySelectorAll("[data-filter]")];
  chips.forEach((chip) =>
    chip.addEventListener("click", () => {
      const f = chip.dataset.filter;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      grid.querySelectorAll(".post-card").forEach((card) => {
        card.hidden = f !== "all" && card.dataset.module !== f;
      });
    }),
  );
}
