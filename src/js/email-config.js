// Email tool settings. Fill in ONE provider and set `provider` to its name; leave `provider` empty to keep
// the forms in test mode (they validate, show the success message and log the payload in the console).
//
// TODO(ting): choose the email tool (Buttondown, Kit or Tally) and fill in its block below.
// Nothing here is secret: these are the public form endpoints the tools give you for embedding a form.

export const EMAIL = {
  provider: "", // "buttondown" | "kit" | "tally" | "webhook" | "" (test mode)

  // Buttondown → Settings → Embedding. Uses the public embed-subscribe endpoint; tags travel as `tag`,
  // the other answers as metadata on the subscriber.
  buttondown: {
    username: "", // the name in https://buttondown.com/<username>
  },

  // Kit (ConvertKit) → Grow → Landing pages & forms → your form → Publish → HTML: the number in
  // action="https://app.kit.com/forms/<formId>/subscriptions". Tags are numeric IDs in Kit (Grow → Subscribers → Tags).
  // Extra answers go into custom fields with the same names (create them in Kit first: who, stuck, price, …).
  kit: {
    formId: "",
    tagIds: { waitlist: "", kit: "", log: "", "lang=zh": "" },
  },

  // Tally has no API for sending answers from another page, so the site opens your Tally form with the
  // answers pre-filled as hidden fields (add hidden fields with these names in Tally: email, first_name,
  // who, stuck, price, anything_else, note, utm_source, lang, tags).
  tally: {
    formId: "", // the id in https://tally.so/r/<formId>
  },

  // Any endpoint that accepts JSON (Zapier, Make, a Vercel function …): receives { form, tags, ...answers }.
  webhook: {
    url: "",
  },
};
