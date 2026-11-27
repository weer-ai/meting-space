// Inner pages: /cohort, /minutes, /zh/cohort.
import "./common.js";
import "../styles/pages.css";
import { initNote } from "./note.js";

// Pre-fill the waitlist form from the note picked on the home page (if any).
initNote();

// Chinese page: same list, tagged lang=zh.
document.querySelectorAll("[data-lang-zh] input[name=lang]").forEach((input) => (input.value = "zh"));
