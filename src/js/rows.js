// Card rows with arrow buttons, and the station pins on the panorama.

/** Card rows that scroll sideways get a tab stop so keyboard users can scroll them with arrow keys. */
function keyboardRows() {
  document.querySelectorAll(".row").forEach((row) => {
    const scrolls = row.scrollWidth > row.clientWidth + 2;
    const heading = row.closest("section")?.querySelector("h2");
    if (scrolls) {
      row.setAttribute("tabindex", "0");
      if (heading) row.setAttribute("aria-label", heading.textContent.trim());
    } else if (row.getAttribute("tabindex") === "0") {
      row.removeAttribute("tabindex");
      row.removeAttribute("aria-label");
    }
  });
}

export function initRows() {
  keyboardRows();
  window.addEventListener("resize", keyboardRows);

  document.querySelectorAll("[data-row-arrows]").forEach((group) => {
    const row = document.getElementById(group.dataset.rowArrows);
    if (!row) return;
    const [prev, next] = group.querySelectorAll("button");
    const step = () => (row.firstElementChild?.getBoundingClientRect().width || 320) + 16;
    const update = () => {
      prev.disabled = row.scrollLeft <= 2;
      next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
    };
    prev.addEventListener("click", () => row.scrollBy({ left: -step(), behavior: "smooth" }));
    next.addEventListener("click", () => row.scrollBy({ left: step(), behavior: "smooth" }));
    row.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });
}

export function initPins() {
  const pins = [...document.querySelectorAll(".pin__btn")];
  const close = (except) =>
    pins.forEach((b) => {
      if (b === except) return;
      b.setAttribute("aria-expanded", "false");
      document.getElementById(b.getAttribute("aria-controls")).hidden = true;
    });

  pins.forEach((btn) =>
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      close(btn);
      btn.setAttribute("aria-expanded", String(open));
      document.getElementById(btn.getAttribute("aria-controls")).hidden = !open;
    }),
  );

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".pin")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openBtn = pins.find((b) => b.getAttribute("aria-expanded") === "true");
    if (openBtn) {
      close();
      openBtn.focus();
    }
  });
}
