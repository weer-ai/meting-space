// Hero idle: small paper planes (plane-small-1…4.png) thrown from the lower half every 2–5s.
// Each one arcs up and outward, away from the centred headline, shrinking and fading as it goes.
// Runs only when at least one plane-small file exists; never with reduced motion (scenes.js decides).
import { gsap } from "gsap";

const rand = (a, b) => a + Math.random() * (b - a);

export function startIdlePlanes(max) {
  const box = document.querySelector("[data-idle]");
  const sources = box ? [...box.querySelectorAll("img")] : [];
  if (!sources.length) return () => {};

  // The templates are display:none, so lazy loading would never fetch them.
  sources.forEach((img) => (img.loading = "eager"));
  const hero = box.closest(".hero");
  const copy = hero.querySelector(".hero__copy");
  let alive = 0;
  let timer = 0;
  let visible = true;
  const tweens = new Set();

  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(hero);

  function launch() {
    const W = box.clientWidth;
    const H = box.clientHeight;
    const left = Math.random() < 0.5;
    const wrap = document.createElement("span");
    wrap.className = "hero-idle__plane" + (left ? " is-left" : "");
    wrap.append(sources[Math.floor(Math.random() * sources.length)].cloneNode());
    box.append(wrap);
    alive++;

    // Start low on one side, outside the headline column; travel up and further out.
    const x0 = left ? W * rand(0.03, 0.2) : W * rand(0.8, 0.97);
    const y0 = H * rand(0.62, 0.9);
    const x1 = x0 + (left ? -1 : 1) * W * rand(0.06, 0.16);
    let y1 = y0 - H * rand(0.45, 0.7);
    // Never behind the headline or body: if the path shares columns with the copy (phones), it fades out below it.
    const c = copy.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const overlapsCopy = Math.max(x0, x1) > c.left - b.left && Math.min(x0, x1) < c.right - b.left;
    if (overlapsCopy) y1 = Math.max(y1, c.bottom - b.top + 24);
    const dur = rand(4.5, 6.5);

    gsap.set(wrap, { x: x0, y: y0, xPercent: -50, yPercent: -50, rotation: left ? -18 : 18, scale: 1, opacity: 0 });
    const tl = gsap.timeline({
      onComplete: () => {
        wrap.remove();
        alive--;
        tweens.delete(tl);
      },
    });
    tl.to(wrap, { opacity: 1, duration: 0.4, ease: "power1.out" }, 0)
      .to(wrap, { x: x1, duration: dur, ease: "sine.in" }, 0) // outward drift grows late…
      .to(wrap, { y: y1, duration: dur, ease: "power2.out" }, 0) // …while the climb is fast early: an arc
      .to(wrap, { scale: 0.28, rotation: left ? -32 : 32, duration: dur, ease: "power1.in" }, 0)
      .to(wrap, { opacity: 0, duration: dur * 0.4, ease: "power1.in" }, dur * 0.6);
    tweens.add(tl);
  }

  function tick() {
    if (visible && !document.hidden && alive < max) launch();
    timer = setTimeout(tick, rand(2000, 5000));
  }
  timer = setTimeout(tick, rand(600, 1500));

  return () => {
    clearTimeout(timer);
    io.disconnect();
    tweens.forEach((t) => t.kill());
    box.querySelectorAll(".hero-idle__plane").forEach((el) => el.remove());
  };
}
