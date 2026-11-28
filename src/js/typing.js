// Headings that type themselves in the first time they scroll into view (BUILD-BRIEF 9.3).
// The full text is laid out first; each character is a span at opacity 0, so the layout never shifts.

const CHAR_MS = 35;

function split(el, chars) {
  for (const node of [...el.childNodes]) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      split(node, chars);
      continue;
    }
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const frag = document.createDocumentFragment();
    for (const part of node.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.append(document.createTextNode(part));
        continue;
      }
      // Words stay whole so the heading wraps exactly as it would without the effect.
      const word = document.createElement("span");
      word.className = "tw-word";
      word.setAttribute("aria-hidden", "true");
      for (const ch of part) {
        const c = document.createElement("span");
        c.className = "tw-char";
        c.textContent = ch;
        word.append(c);
        chars.push(c);
      }
      frag.append(word);
    }
    node.replaceWith(frag);
  }
}

export function initTyping() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-typing]").forEach((el) => {
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    if (reduce) return; // the full heading, at once
    const chars = [];
    split(el, chars);
    chars.forEach((c, i) => c.style.setProperty("--d", `${i * CHAR_MS}ms`));
    el.classList.add("is-typing");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("is-typed");
        io.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
  });
}
