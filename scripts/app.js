import { mountChrome } from "./common.js";
import { hydrateResilientImages, observeReveals } from "./media.js";

mountChrome("home");
hydrateResilientImages();
observeReveals();
