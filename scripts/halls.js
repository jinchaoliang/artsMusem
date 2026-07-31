import { getLanguage, loadMuseum, mountChrome } from "./common.js";
import { HALL_ENGLISH } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const grid = document.querySelector("#hallGrid");
const english = getLanguage() === "en";
mountChrome("halls");

loadMuseum().then(({ halls, artworks }) => {
  grid.innerHTML = halls.map((hall) => {
    const count = artworks.filter((artwork) => artwork.hall === hall.id).length;
    const title = english ? hall.en : hall.title;
    const description = english ? HALL_ENGLISH[hall.id]?.description : hall.description;
    return `<a class="hall-card reveal" href="./gallery.html?hall=${hall.id}" data-media-frame>
      ${resilientImage({ src: hall.cover, alt: english ? `${title} gallery` : `${title}代表文物` })}
      <span class="hall-overlay"></span>
      <span class="hall-number">${hall.number}</span>
      <span class="hall-copy"><small>${english ? "DIGITAL COLLECTION" : hall.en}</small><strong>${title}</strong><em>${english ? `${count} objects` : `${count} 件展品`}</em><p>${description || ""}</p><b>${english ? "Enter gallery" : "进入展厅"} →</b></span>
    </a>`;
  }).join("");
  hydrateResilientImages(grid);
  observeReveals(grid);
}).catch((error) => {
  console.error(error);
  grid.innerHTML = `<p class="error-state">${english ? "The galleries could not be loaded." : "展厅暂时无法加载。"}</p>`;
});
