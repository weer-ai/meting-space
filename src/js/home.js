import "./common.js";
import "../styles/home.css";
import { initNote } from "./note.js";
import { initRows, initPins } from "./rows.js";
import { initScenes } from "./scenes.js";
import { renderHomePosts } from "./posts.js";
import { initCarousels } from "./carousel.js";
import { initTyping } from "./typing.js";

renderHomePosts();
initNote();
initRows();
initPins();
initCarousels();
initTyping();
initScenes();
