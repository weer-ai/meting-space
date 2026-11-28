// Waitlist, starter-kit and subscribe forms. Sending lives in email.js; the tool is chosen in email-config.js.
import { send } from "./email.js";

const params = new URLSearchParams(location.search);
const UTM = (params.get("utm_source") || "").toLowerCase();
const UTM_ALLOWED = ["linkedin", "ns", "nomad", "log", "instagram"];

function payload(form) {
  const data = Object.fromEntries(new FormData(form));
  const tags = (form.dataset.tags || "").split(",").filter(Boolean);
  if (data.field_notes === "log" && !tags.includes("log")) tags.push("log");
  if (data.lang === "zh") tags.push("lang=zh");
  return { form: form.dataset.form, data, tags };
}

function showDone(form) {
  form.classList.add("is-done");
  const done = form.querySelector(".form__done");
  done.hidden = false;
  done.setAttribute("tabindex", "-1");
  done.focus();
}

export function initForms() {
  document.querySelectorAll("form[data-form]").forEach((form) => {
    const utm = form.elements.utm_source;
    if (utm && UTM_ALLOWED.includes(UTM)) utm.value = UTM;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      // Native constraint validation: the browser shows its own messages and focuses the first problem.
      form.querySelectorAll("[required]").forEach((el) => {
        if (el.type !== "radio") el.setAttribute("aria-invalid", String(!el.checkValidity()));
      });
      if (!form.reportValidity()) return;
      const button = form.querySelector("[type=submit]");
      button.disabled = true;
      form.setAttribute("aria-busy", "true");
      try {
        await send(payload(form));
        showDone(form);
      } catch (err) {
        // TODO(ting): CONTENT.md has no error message yet. Until it does, the form stays open with its answers
        // so the person can try again, and the error goes to the console.
        console.error("[form] not sent:", err);
      } finally {
        button.disabled = false;
        form.removeAttribute("aria-busy");
      }
    });

    form.addEventListener("input", (event) => {
      if (event.target.getAttribute("aria-invalid") === "true" && event.target.checkValidity()) {
        event.target.setAttribute("aria-invalid", "false");
      }
    });
  });

  // Starter kit dialog
  const dialog = document.getElementById("kit-dialog");
  document.querySelectorAll("[data-kit-open]").forEach((btn) =>
    btn.addEventListener("click", () => {
      dialog.showModal();
      dialog.querySelector("input[type=email]")?.focus();
    }),
  );
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close(); // backdrop click
  });
}
