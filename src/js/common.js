// Shared by every page: styles, nav, analytics.
import "../styles/fonts.css";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/components.css";
import { inject } from "@vercel/analytics";
import { initForms } from "./forms.js";

// Vercel Web Analytics only exists on Vercel deployments.
if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) inject();

document.documentElement.classList.add("js");

/* ---------------- Nav ---------------- */

const nav = document.querySelector("[data-nav-root]");
const toggle = nav?.querySelector(".nav__toggle");
const links = nav?.querySelector(".nav__links");

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  links.classList.toggle("is-open", open);
  nav.classList.toggle("is-open", open);
}

toggle?.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
links?.addEventListener("click", (e) => {
  if (e.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});

// Pages with their own waitlist form point the nav button at it.
if (document.getElementById("waitlist")) {
  document.querySelectorAll("[data-waitlist-link]").forEach((a) => a.setAttribute("href", "#waitlist"));
}

// Home: the nav turns solid once the hero has scrolled away.
if (document.body.classList.contains("page-home") && nav) {
  const hero = document.querySelector(".hero");
  const io = new IntersectionObserver(([entry]) => nav.classList.toggle("is-solid", !entry.isIntersecting), {
    rootMargin: "-72px 0px 0px 0px",
  });
  io.observe(hero);
}

initForms();
