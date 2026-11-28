// Provider-agnostic form sending. Forms call send(); which tool receives the answers is set in email-config.js.
import { EMAIL } from "./email-config.js";

const toForm = (entries) => {
  const body = new FormData();
  for (const [k, v] of entries) if (v !== undefined && v !== "") body.append(k, v);
  return body;
};

// Fields that are not the email address travel as extra answers.
const extras = (data) => Object.entries(data).filter(([k]) => k !== "email");

const adapters = {
  async buttondown({ data, tags }, cfg) {
    if (!cfg.username) throw new Error("buttondown.username is empty");
    const body = toForm([
      ["email", data.email],
      ["embed", "1"],
      ...tags.map((t) => ["tag", t]),
      ...extras(data).map(([k, v]) => [`metadata__${k}`, v]),
    ]);
    // The embed endpoint answers with a redirect page and no CORS headers, so the response is opaque:
    // a network failure still throws, anything else counts as sent.
    await fetch(`https://buttondown.com/api/emails/embed-subscribe/${encodeURIComponent(cfg.username)}`, {
      method: "POST",
      mode: "no-cors",
      body,
    });
  },

  async kit({ data, tags }, cfg) {
    if (!cfg.formId) throw new Error("kit.formId is empty");
    const tagIds = tags.map((t) => cfg.tagIds?.[t]).filter(Boolean);
    const body = toForm([
      ["email_address", data.email],
      ...extras(data).map(([k, v]) => [`fields[${k}]`, v]),
      ...tagIds.map((id) => ["tags[]", id]),
    ]);
    await fetch(`https://app.kit.com/forms/${encodeURIComponent(cfg.formId)}/subscriptions`, {
      method: "POST",
      mode: "no-cors",
      body,
    });
  },

  async tally({ data, tags }, cfg) {
    if (!cfg.formId) throw new Error("tally.formId is empty");
    const q = new URLSearchParams({ ...data, tags: tags.join(",") });
    window.open(`https://tally.so/r/${encodeURIComponent(cfg.formId)}?${q}`, "_blank", "noopener");
  },

  async webhook({ form, data, tags }, cfg) {
    if (!cfg.url) throw new Error("webhook.url is empty");
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ form, tags, ...data }),
    });
    if (!res.ok) throw new Error(`webhook answered ${res.status}`);
  },
};

/** Send one form. Resolves when sent (or logged in test mode); rejects when the configured tool fails. */
export async function send(payload) {
  const name = EMAIL.provider;
  if (!name) {
    console.info("[form] test mode, nothing sent (set EMAIL.provider in src/js/email-config.js):", payload);
    return;
  }
  const adapter = adapters[name];
  if (!adapter) throw new Error(`unknown email provider "${name}"`);
  await adapter(payload, EMAIL[name] || {});
}
