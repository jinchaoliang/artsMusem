import { loadMuseum, mountChrome } from "./common.js";
import { HALL_ENGLISH } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const grid = document.querySelector("#hallGrid");
mountChrome("halls");

loadMuseum().then(({ halls, artworks }) => {
  grid.innerHTML = halls.map((hall) => {
    const count = artworks.filter((artwork) => artwork.hall === hall.id).length;
    return `<a class="hall-card reveal" href="./gallery.html?hall=${hall.id}" data-media-frame>
      ${resilientImage({ src: hall.cover, alt: `${hall.title}代表文物` })}
      <span class="hall-overlay"></span>
      <span class="hall-number">${hall.number}</span>
      <span class="hall-copy"><small>${hall.en}</small><strong>${hall.title}</strong><em>${count} 件展品 / ${count} objects</em><p>${hall.description}<span class="hall-note-en" lang="en">${HALL_ENGLISH[hall.id]?.description || ""}</span></p><b>进入展厅 / Enter gallery →</b></span>
    </a>`;
  }).join("");
  hydrateResilientImages(grid);
  observeReveals(grid);
}).catch((error) => {
  console.error(error);
  grid.innerHTML = '<p class="error-state">展厅暂时无法加载。</p>';
});
