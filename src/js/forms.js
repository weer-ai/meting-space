// Waitlist, starter-kit and subscribe forms.
// TODO(ting): connect email tool (Buttondown, Kit or Tally). Until then submit() only logs the payload.

const params = new URLSearchParams(location.search);
const UTM = (params.get("utm_source") || "").toLowerCase();
const UTM_ALLOWED = ["linkedin", "ns", "nomad", "log", "instagram"];

function submit(form) {
  const data = Object.fromEntries(new FormData(form));
  const tags = (form.dataset.tags || "").split(",").filter(Boolean);
  if (data.field_notes === "log") tags.push("log");
  if (data.lang === "zh") tags.push("lang=zh");
  // TODO(ting): send { ...data, tags } to the email tool here.
  console.info("[form] not sent yet (no email tool):", { ...data, tags });
}

export function initForms() {
  document.querySelectorAll("form[data-form]").forEach((form) => {
    const utm = form.elements.utm_source;
    if (utm && UTM_ALLOWED.includes(UTM)) utm.value = UTM;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      // Native constraint validation: the browser shows its own messages and focuses the first problem.
      form.querySelectorAll("[required]").forEach((el) => {
        if (el.type !== "radio") el.setAttribute("aria-invalid", String(!el.checkValidity()));
      });
      if (!form.reportValidity()) return;
      submit(form);
      form.classList.add("is-done");
      const done = form.querySelector(".form__done");
      done.hidden = false;
      done.setAttribute("tabindex", "-1");
      done.focus();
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
