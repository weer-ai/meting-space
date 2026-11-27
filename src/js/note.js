// The note choice (02) → problem copy (03) → waitlist pre-fill.
import { track } from "@vercel/analytics";

const KEY = "meting.note";
const state = { note: "none" };

function load() {
  try {
    const v = localStorage.getItem(KEY);
    return v === "A" || v === "B" ? v : "none";
  } catch {
    return "none";
  }
}

function save(note) {
  try {
    localStorage.setItem(KEY, note);
  } catch {
    /* storage blocked: page state still works */
  }
}

function showProblem(note, animate) {
  const blocks = document.querySelectorAll(".problem__head [data-version]");
  const next = [...blocks].find((b) => b.dataset.version === note);
  const current = [...blocks].find((b) => !b.hidden);
  if (!next || next === current) return;

  // Only the visible version keeps the heading id the section label points at.
  const swap = () => {
    blocks.forEach((b) => {
      b.hidden = b !== next;
      b.querySelector("h2").removeAttribute("id");
    });
    next.querySelector("h2").id = "problem-title";
  };

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!animate || reduce) {
    swap();
    return;
  }
  current.classList.add("is-fading");
  setTimeout(() => {
    swap();
    current.classList.remove("is-fading");
    next.classList.add("is-fading");
    requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove("is-fading")));
  }, 300);
}

function prefill(note) {
  document.querySelectorAll('form[data-form="waitlist"]').forEach((form) => {
    form.elements.note.value = note;
    const radios = form.querySelectorAll('input[name="who"]');
    radios.forEach((r) => (r.checked = note !== "none" && r.value === note));
  });
}

function apply(note, animate) {
  state.note = note;
  document.querySelectorAll("[data-note-pick]").forEach((btn) => {
    if (btn.dataset.notePick !== "none") btn.setAttribute("aria-pressed", String(btn.dataset.notePick === note));
  });
  showProblem(note, animate);
  prefill(note);
}

export function initNote() {
  apply(load(), false);
  document.querySelectorAll("[data-note-pick]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const note = btn.dataset.notePick;
      save(note);
      apply(note, true);
      track("note_pick", { note });
    }),
  );
}

export { state as noteState };
