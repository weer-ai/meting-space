// The receipts: auto-advancing flip-card carousel (BUILD-BRIEF 9.2).
// Native horizontal scroll with snap (so touch swipe is free), plus mouse drag, arrows, dots and auto-advance.

const STEP_MS = 4000; // one card every 4s
const RESUME_MS = 2000; // resume 2s after the reason for pausing ends

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const hoverFine = matchMedia("(hover: hover) and (pointer: fine)");

function setupCarousel(root) {
  const viewport = root.querySelector(".carousel__viewport");
  const track = root.querySelector(".carousel__track");
  const cards = [...root.querySelectorAll(".receipt")];
  const dotsWrap = root.querySelector(".carousel__dots");
  const prevBtn = root.querySelector("[data-carousel-prev]");
  const nextBtn = root.querySelector("[data-carousel-next]");
  const toggleBtn = root.querySelector("[data-carousel-toggle]");

  /* ---------- positions and dots ---------- */

  // One stop per distinct scroll position (the last few cards share the end position on wide screens).
  let stops = [];
  let dots = [];

  function measure() {
    const max = viewport.scrollWidth - viewport.clientWidth;
    const pad = parseFloat(getComputedStyle(viewport).scrollPaddingLeft) || 0;
    const raw = cards.map((c) => Math.round(Math.min(max, Math.max(0, c.offsetLeft - pad))));
    stops = raw.filter((x, i) => i === 0 || x - raw[i - 1] > 2);
    if (dots.length !== stops.length) {
      dotsWrap.innerHTML = stops
        .map((_, i) => `<button class="carousel__dot" type="button" tabindex="-1" data-i="${i}"></button>`)
        .join("");
      dots = [...dotsWrap.children];
    }
    paint();
  }

  const current = () => {
    const x = viewport.scrollLeft;
    let best = 0;
    stops.forEach((s, i) => {
      if (Math.abs(s - x) < Math.abs(stops[best] - x)) best = i;
    });
    return best;
  };

  function paint() {
    const i = current();
    dots.forEach((d, j) => d.classList.toggle("is-active", j === i));
  }

  function go(i) {
    const n = stops.length;
    if (!n) return;
    const target = stops[((i % n) + n) % n]; // loops in both directions
    viewport.scrollTo({ left: target, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }

  let raf = 0;
  viewport.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    },
    { passive: true },
  );
  dotsWrap.addEventListener("click", (e) => {
    const d = e.target.closest(".carousel__dot");
    if (!d) return;
    go(Number(d.dataset.i));
    restart();
  });
  prevBtn.addEventListener("click", () => {
    go(current() - 1);
    restart();
  });
  nextBtn.addEventListener("click", () => {
    go(current() + 1);
    restart();
  });

  /* ---------- auto-advance and its pauses ---------- */

  let userPaused = false;
  let visible = false;
  let timer = 0;
  const holds = new Set(); // reasons to pause right now: pointer, focus, touch, drag
  const releaseTimers = new Map();

  const autoAllowed = () => !reduceMotion.matches;
  const running = () => autoAllowed() && !userPaused && visible && holds.size === 0 && !document.hidden;

  function restart() {
    clearTimeout(timer);
    if (running()) {
      timer = setTimeout(() => {
        go(current() + 1);
        restart();
      }, STEP_MS);
    }
    // Screen readers hear slide changes only when the carousel is not moving on its own.
    track.setAttribute("aria-live", running() ? "off" : "polite");
  }

  function hold(reason) {
    clearTimeout(releaseTimers.get(reason));
    holds.add(reason);
    restart();
  }

  function release(reason) {
    clearTimeout(releaseTimers.get(reason));
    releaseTimers.set(
      reason,
      setTimeout(() => {
        holds.delete(reason);
        restart();
      }, RESUME_MS),
    );
  }

  function syncToggle() {
    toggleBtn.hidden = !autoAllowed(); // reduced motion: manual only, nothing to pause
    toggleBtn.setAttribute("aria-pressed", String(userPaused));
    toggleBtn.setAttribute("aria-label", userPaused ? "Play" : "Pause");
    toggleBtn.classList.toggle("is-paused", userPaused);
  }

  toggleBtn.addEventListener("click", () => {
    userPaused = !userPaused;
    syncToggle();
    restart();
  });

  viewport.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && hold("pointer"));
  viewport.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && release("pointer"));
  viewport.addEventListener("touchstart", () => hold("touch"), { passive: true });
  viewport.addEventListener("touchend", () => release("touch"), { passive: true });
  viewport.addEventListener("touchcancel", () => release("touch"), { passive: true });
  root.addEventListener("focusin", () => hold("focus"));
  root.addEventListener("focusout", (e) => {
    if (!root.contains(e.relatedTarget)) release("focus");
  });

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      restart();
    },
    { threshold: 0.35 },
  ).observe(viewport);
  document.addEventListener("visibilitychange", restart);
  reduceMotion.addEventListener("change", () => {
    syncToggle();
    restart();
  });

  /* ---------- mouse drag (touch uses native scrolling) ---------- */

  let drag = null;
  let suppressClick = false;

  viewport.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, left: viewport.scrollLeft, from: current(), moved: false };
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      hold("drag");
      viewport.classList.add("is-dragging"); // turns snapping off while the pointer moves the row
    }
    if (drag.moved) viewport.scrollLeft = drag.left - dx;
  });
  window.addEventListener("pointerup", (e) => {
    if (!drag) return;
    const { moved, x, from } = drag;
    drag = null;
    if (!moved) return;
    suppressClick = true;
    viewport.classList.remove("is-dragging");
    const dx = e.clientX - x;
    go(dx < -40 ? from + 1 : dx > 40 ? from - 1 : from);
    release("drag");
  });
  viewport.addEventListener(
    "click",
    (e) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  viewport.addEventListener("dragstart", (e) => e.preventDefault());

  /* ---------- flip cards ---------- */

  let lastPointer = "";
  root.addEventListener("pointerdown", (e) => (lastPointer = e.pointerType), true);

  root.querySelectorAll(".receipt:not(.receipt--video) .receipt__card").forEach((btn) => {
    const card = btn.closest(".receipt");
    btn.addEventListener("click", (e) => {
      // A mouse on a hover device already flips the card by hovering; clicks there change nothing.
      // Touch: tap to flip, tap again to flip back. Keyboard (detail 0): Enter or Space flips.
      if (e.detail !== 0 && lastPointer === "mouse" && hoverFine.matches) return;
      const flipped = !card.classList.contains("is-flipped");
      card.classList.toggle("is-flipped", flipped);
      btn.setAttribute("aria-pressed", String(flipped));
    });
  });

  /* ---------- video card ---------- */

  const videoBtn = root.querySelector(".receipt--video .receipt__card");
  const dialog = document.getElementById("video-dialog");
  if (videoBtn && dialog) setupVideo(videoBtn, dialog);

  /* ---------- start ---------- */

  syncToggle();
  measure();
  new ResizeObserver(measure).observe(viewport);
  restart();
}

function setupVideo(btn, dialog) {
  const src = btn.dataset.video;
  const frame = dialog.querySelector("[data-video-frame]");
  const cover = btn.querySelector(".receipt__cover");

  // Hover: a muted preview plays inside the cover (only once a video exists, and not with reduced motion).
  if (src) {
    let preview = null;
    btn.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || reduceMotion.matches) return;
      preview ??= Object.assign(document.createElement("video"), {
        src,
        muted: true,
        loop: true,
        playsInline: true,
        className: "receipt__preview",
      });
      preview.setAttribute("aria-hidden", "true");
      cover.append(preview);
      preview.play().catch(() => {});
    });
    btn.addEventListener("pointerleave", () => preview?.pause());
  }

  // Click: full-screen dialog with sound and controls. Esc or Close exits and focus returns to the card.
  btn.addEventListener("click", () => {
    if (src) {
      frame.innerHTML = "";
      const video = Object.assign(document.createElement("video"), {
        src,
        controls: true,
        autoplay: true,
        playsInline: true,
        className: "video-dialog__video",
      });
      frame.append(video);
    }
    dialog.showModal();
  });
  dialog.addEventListener("close", () => {
    frame.querySelector("video")?.pause();
    btn.focus();
  });
}

export function initCarousels() {
  document.querySelectorAll("[data-carousel]").forEach(setupCarousel);
}
