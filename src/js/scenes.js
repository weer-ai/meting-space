// Scroll scenes for the home page (BUILD-BRIEF §1 Motion, §2 sections 01, 02, 05).
// Desktop: scrubbed + pinned. Mobile: no pinning, short scenes play once. Reduced motion: static + plain fade.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const EASE_OUT = "expo.out"; // close to cubic-bezier(.22,1,.36,1)

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const hero = $(".hero");
const h1 = $(".hero h1");
const layer = $(".plane-layer");
const fly = $(".plane-layer__fly");
const bob = $(".plane-layer__bob");
const note = $(".note");
const sheet = $(".note__sheet");
const hands = $$(".note__hand");
const picks = [...$$(".note__pick"), $(".note__both")];
const method = $(".method");
const stage = $(".method__stage");
const flipWrap = $(".method__flip");
const flipCard = $(".method__flip-card");
const panorama = $(".panorama");
const track = $(".panorama__track");
const pins = $$(".pin");
const takeoffPlane = $(".takeoff__plane");
const takeoffLine = $(".takeoff__line");
// The yellow plane layer is hidden until paper-plane-yellow.png exists (BUILD-BRIEF 9.1): no idle plane, no fly-through.
const hasPlane = layer && !layer.hidden;

/* Hero: the yellow plane glides in from the left and bobs beside the headline. */
function planeEntrance(fromX) {
  gsap.from(fly, { x: fromX, y: 80, rotation: -14, duration: 1.8, ease: EASE_OUT, delay: 0.2 });
  gsap.to(bob, { y: -10, rotation: 2.5, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2 });
}

/* Handwriting: reveal each line left to right. */
const hidden = "inset(0 100% 0 0)";
const shown = "inset(0 0% 0 0)";

/* 02 without the plane art (and on mobile): no pinning. The note and the buttons are simply there;
   the two handwritten lines write themselves once when the sheet comes into view, then stay fully shown. */
function noteWriteOnce() {
  gsap.set(hands, { clipPath: hidden });
  const done = () => gsap.set(hands, { clearProps: "clipPath" }); // nothing can leave a line half-written
  const tl = gsap.timeline({ paused: true, onComplete: done });
  tl.to(hands[0], { clipPath: shown, duration: 0.7, ease: "none" }).to(hands[1], { clipPath: shown, duration: 0.9, ease: "none" });
  const st = ScrollTrigger.create({ trigger: sheet, start: "top 80%", once: true, onEnter: () => tl.play() });
  const onFocus = () => tl.progress(1);
  note.addEventListener("focusin", onFocus);
  return () => {
    st.kill();
    tl.kill();
    done();
    note.removeEventListener("focusin", onFocus);
  };
}

function desktop() {
  method.classList.add("is-scene");
  panorama.removeAttribute("tabindex"); // not a scroll box while the scene drives it
  if (hasPlane) layer.classList.add("is-fixed");

  /* ---------- 01 → 02: one plane layer crosses both sections ---------- */
  const vw = () => innerWidth;
  const vh = () => innerHeight;
  const start = () => {
    const r = h1.getBoundingClientRect();
    return { x: Math.min(r.right + 24, vw() - layer.offsetWidth - 32), y: r.top + scrollY - 40 };
  };
  const sheetBox = () => {
    // Where the sheet sits on screen while section 02 is pinned (its top at the viewport top).
    const n = note.getBoundingClientRect();
    const s = sheet.getBoundingClientRect();
    return { x: s.left, y: s.top - n.top, w: s.width, h: s.height };
  };

  if (hasPlane) {
    gsap.set(layer, { x: start().x, y: start().y, transformPerspective: 1200 });
    planeEntrance(-start().x - layer.offsetWidth - 40);
  }

  let undoNote;
  if (!hasPlane) {
    // No plane art yet: no pinned scroll space at all, the note sits in the page like any section.
    undoNote = noteWriteOnce();
  } else {
    note.classList.add("is-scene");
    const notePin = ScrollTrigger.create({ trigger: note, pin: true, start: "top top", end: "+=150%" });

    gsap.set(sheet, { rotationY: -90, opacity: 0, transformPerspective: 1600 });
    gsap.set(hands, { clipPath: hidden });
    gsap.set(picks, { opacity: 0, y: 12 });

    const heroUnits = () => hero.offsetHeight / vh();
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { start: 0, end: () => notePin.end, scrub: 0.6, invalidateOnRefresh: true },
    });
    tl.fromTo(layer, { x: () => start().x, y: () => start().y, rotation: 0 }, { x: () => vw() * 0.66, y: () => vh() * 0.62, rotation: 16, duration: heroUnits(), ease: "sine.in" }, 0)
      // drift down and rotate inside 02
      .to(layer, {
        x: () => sheetBox().x + sheetBox().w / 2 - layer.offsetWidth / 2,
        y: () => sheetBox().y + sheetBox().h / 2 - layer.offsetHeight / 2,
        rotation: -4,
        duration: 0.75,
        ease: "sine.inOut",
      })
      // scale up and flip into the note sheet
      .to(layer, { scale: () => (sheetBox().w / layer.offsetWidth) * 0.9, rotationY: 90, duration: 0.2, ease: "power1.in" })
      .set(layer, { autoAlpha: 0 })
      .to(sheet, { rotationY: 0, opacity: 1, duration: 0.15, ease: "power1.out" })
      .to(hands[0], { clipPath: shown, duration: 0.17 })
      .to(hands[1], { clipPath: shown, duration: 0.18 })
      .to(picks, { opacity: 1, y: 0, duration: 0.15, stagger: 0.02 })
      // Hold: the last part of the pin shows the finished note, so both lines are complete before 02 moves on.
      .to({}, { duration: 0.35 });

    // Keyboard users who tab into the note before it is written jump to the finished state.
    const onFocus = () => {
      if (tl.scrollTrigger.progress < 0.999) window.scrollTo({ top: notePin.end + 1, behavior: "instant" });
    };
    note.addEventListener("focusin", onFocus);
    undoNote = () => {
      note.classList.remove("is-scene");
      note.removeEventListener("focusin", onFocus);
    };
  }

  /* ---------- 05: note → blueprint → panorama pan → take-off ---------- */
  const panDist = () => Math.max(0, track.offsetWidth - stage.offsetWidth);
  const panUnits = () => panDist() / vh();

  gsap.set(panorama, { opacity: 0 });
  gsap.set(pins, { opacity: 0, x: 0, y: 10, xPercent: -50, yPercent: -50 });
  gsap.set(takeoffPlane, { autoAlpha: 0 });
  gsap.set(takeoffLine, { opacity: 0, y: 16 });

  const m = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: stage,
      pin: true,
      start: "top 72px",
      end: () => "+=" + (1.5 + panUnits() + 1.2) * vh(),
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });
  m.to(flipCard, { rotationY: 180, duration: 1, ease: "power1.inOut" })
    .to(panorama, { opacity: 1, duration: 0.5 })
    .to(flipWrap, { autoAlpha: 0, duration: 0.5 }, "<")
    .addLabel("pan")
    .to(track, { x: () => -panDist(), duration: () => Math.max(panUnits(), 0.01) }, "pan");
  const pinTimes = new Map();
  pins.forEach((pin) => {
    // Each pin appears as its spot on the panorama scrolls into view.
    const at = () => {
      const px = (parseFloat(pin.style.getPropertyValue("--x")) / 100) * track.offsetWidth;
      return Math.min(1, Math.max(0, (px - stage.offsetWidth * 0.75) / Math.max(panDist(), 1)));
    };
    pinTimes.set(pin, at);
    m.to(pin, { opacity: 1, y: 0, duration: 0.12 }, `pan+=${at() * panUnits()}`);
  });
  m.addLabel("takeoff", `pan+=${panUnits()}`)
    .to(takeoffLine, { opacity: 1, y: 0, duration: 0.3 }, "takeoff")
    .set(takeoffPlane, { autoAlpha: 1 }, "takeoff")
    .fromTo(
      takeoffPlane,
      { x: 0, y: 0, rotation: 0 },
      {
        keyframes: [
          { x: () => vw() * 0.3, y: () => -vh() * 0.08, rotation: -6, ease: "sine.in" },
          { x: () => vw() * 0.95, y: () => -vh() * 0.95, rotation: -14, ease: "power1.in" },
        ],
        duration: 1.2,
      },
      "takeoff",
    );

  // Keyboard: focusing a pin scrolls the scene to where that pin is on screen.
  const onPinFocus = (e) => {
    const pin = e.target.closest(".pin");
    if (!pin) return;
    const st = m.scrollTrigger;
    const time = m.labels.pan + pinTimes.get(pin)() * panUnits() + 0.15;
    const target = st.start + (time / m.duration()) * (st.end - st.start);
    if (Math.abs(scrollY - target) > 4) window.scrollTo({ top: target, behavior: "instant" });
  };
  stage.addEventListener("focusin", onPinFocus);

  return () => {
    undoNote();
    method.classList.remove("is-scene");
    layer.classList.remove("is-fixed");
    panorama.setAttribute("tabindex", "0");
    stage.removeEventListener("focusin", onPinFocus);
  };
}

function mobile() {
  /* ---------- 01: plane enters from the left, then flies off down-right as the hero leaves ---------- */
  if (hasPlane) planeEntrance(-innerWidth);
  if (hasPlane) gsap.to(layer, {
    x: () => innerWidth * 0.4,
    y: () => innerHeight * 0.5,
    rotation: 18,
    autoAlpha: 0,
    ease: "none",
    scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 },
  });

  /* ---------- 02: not pinned. With the plane art: the plane unfolds into the note; without: the note just writes itself ---------- */
  let undoNote;
  let plane = null;
  if (!hasPlane) {
    undoNote = noteWriteOnce();
  } else {
    plane = $(".plane-layer__img").cloneNode(true);
    plane.classList.add("note__plane");
    sheet.append(plane);
    const faces = $$(".note__sheet-art, .note__lines", sheet);
    gsap.set(sheet, { perspective: 1200 });
    gsap.set(faces, { rotationY: -90, opacity: 0 });
    gsap.set(hands, { clipPath: hidden });
    gsap.set(picks, { opacity: 0, y: 12 });
    gsap.set(plane, { x: "-30%", y: "-60%", rotation: 22, autoAlpha: 1 });
    const tl = gsap.timeline({ paused: true, onComplete: () => gsap.set(hands, { clearProps: "clipPath" }) });
    tl.to(plane, { x: "0%", y: "0%", rotation: -4, duration: 1.1, ease: "sine.inOut" })
      .to(plane, { scale: 2.2, rotationY: 90, duration: 0.35, ease: "power1.in" })
      .set(plane, { autoAlpha: 0 })
      .to(faces, { rotationY: 0, opacity: 1, duration: 0.35, ease: "power1.out" })
      .to(hands[0], { clipPath: shown, duration: 0.7, ease: "none" })
      .to(hands[1], { clipPath: shown, duration: 0.8, ease: "none" })
      .to(picks, { opacity: 1, y: 0, duration: 0.3, stagger: 0.08 });
    ScrollTrigger.create({ trigger: sheet, start: "top 70%", once: true, onEnter: () => tl.play() });
    const onFocus = () => tl.progress(1);
    note.addEventListener("focusin", onFocus);
    undoNote = () => note.removeEventListener("focusin", onFocus);
  }

  /* ---------- 05: take-off plays once when the section ends ---------- */
  gsap.set(takeoffLine, { opacity: 0, y: 16 });
  const take = gsap.timeline({ paused: true });
  take
    .fromTo(takeoffPlane, { x: "-30%", y: "40%", rotation: 0 }, {
      keyframes: [
        { x: "0%", y: "10%", rotation: -4, ease: "sine.in" },
        { x: "60%", y: "-120%", rotation: -14, ease: "power1.in" },
      ],
      duration: 1.6,
    })
    .to(takeoffLine, { opacity: 1, y: 0, duration: 0.5, ease: EASE_OUT }, 0.4);
  ScrollTrigger.create({ trigger: ".takeoff", start: "top 75%", once: true, onEnter: () => take.play() });

  return () => {
    plane?.remove();
    undoNote();
  };
}

function reduced() {
  // Static images, plain fade, nothing pinned.
  $$(".note__sheet, .panorama, .takeoff, .closing__art").forEach((el) => {
    gsap.from(el, {
      opacity: 0,
      duration: 0.6,
      ease: "power1.out",
      scrollTrigger: { trigger: el, start: "top 85%", once: true },
    });
  });
}

export function initScenes() {
  const mm = gsap.matchMedia();
  mm.add(
    {
      desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
      reduce: "(prefers-reduced-motion: reduce)",
    },
    (ctx) => {
      const { desktop: d, mobile: mo, reduce: r } = ctx.conditions;
      if (d) return desktop();
      if (mo) return mobile();
      if (r) return reduced();
    },
  );
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
