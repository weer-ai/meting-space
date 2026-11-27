// Field notes: one Markdown file per post in content/log/ (see content/log/README.md).
// Front matter: title, date, module (01–06), summary, optional cover.

const MODULES = {
  "01": "Discover",
  "02": "Define",
  "03": "Prototype",
  "04": "Fund",
  "05": "Environment",
  "06": "Resilience",
};

const files = import.meta.glob(["/content/log/*.md", "!/content/log/README.md"], {
  query: "?raw",
  import: "default",
  eager: true,
});

function parse(raw, path) {
  const m = raw.match(/^---\s*\n([\s\S]*?)\n---/);
  const meta = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  meta.module = String(meta.module || "").padStart(2, "0");
  meta.slug = path.split("/").pop().replace(/\.md$/, "");
  return meta;
}

export const posts = Object.entries(files)
  .map(([path, raw]) => parse(raw, path))
  .filter((p) => p.title && p.date)
  .sort((a, b) => (a.date < b.date ? 1 : -1));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function formatDate(d) {
  const date = new Date(d + "T00:00:00");
  return Number.isNaN(date.getTime())
    ? d
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function postCard(p) {
  // TODO(ting): single post pages are not built yet; cards don't link anywhere.
  return `<li class="card post" data-module="${esc(p.module)}">
    ${p.cover ? `<img class="post__cover" src="${esc(p.cover)}" alt="" loading="lazy" />` : ""}
    <p class="label">${esc(p.module)} ${esc(MODULES[p.module] || "")} · <time datetime="${esc(p.date)}">${esc(formatDate(p.date))}</time></p>
    <h3 class="display-m">${esc(p.title)}</h3>
    ${p.summary ? `<p class="small">${esc(p.summary)}</p>` : ""}
  </li>`;
}

/** Home: latest posts replace the TBD post cards; the Instagram card stays. */
export function renderHomePosts() {
  const row = document.querySelector('[data-posts="home"]');
  if (!row || !posts.length) return;
  row.querySelectorAll(".post--tbd:not(:last-child)").forEach((el) => el.remove());
  row.insertAdjacentHTML("afterbegin", posts.slice(0, 6).map(postCard).join(""));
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
      grid.querySelectorAll(".post").forEach((card) => {
        card.hidden = f !== "all" && card.dataset.module !== f;
      });
    }),
  );
}
