import { cultureLabel, getLanguage, loadMuseum, mountChrome, pendingLabel } from "./common.js";
import { chineseArtworkTitle, englishArtwork, englishArtworkMeta, HALL_ENGLISH } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const params = new URLSearchParams(location.search);
const hallId = params.get("hall") || "painting";
const grid = document.querySelector("#artifactGrid");
let hallArtworks = [];
let activeCulture = "all";
const isEnglish = getLanguage() === "en";

mountChrome("halls");

loadMuseum().then(({ halls, artworks }) => {
  const hall = halls.find((item) => item.id === hallId) || halls[0];
  hallArtworks = artworks.filter((artwork) => artwork.hall === hall.id);
  document.title = `${isEnglish ? hall.en : hall.title} | ${isEnglish ? "Song & Medieval Digital Museum" : "宋 · 中世纪数字博物馆"}`;
  document.querySelector("#hallEnglish").textContent = isEnglish ? "COLLECTION GALLERY" : hall.en;
  document.querySelector("#hallTitle").textContent = isEnglish ? hall.en : hall.title;
  document.querySelector("#hallDescription").textContent = isEnglish ? HALL_ENGLISH[hall.id]?.description || "" : hall.description;
  document.querySelector("#hallDescriptionEn").hidden = true;
  document.querySelector("#hallComparison").textContent = isEnglish ? HALL_ENGLISH[hall.id]?.comparison || "" : hall.comparison;
  document.querySelector("#hallComparisonEn").hidden = true;
  renderArtifacts();
}).catch(showError);

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeCulture = button.dataset.culture;
    document.querySelectorAll(".filter-button").forEach((item) => item.classList.toggle("is-active", item === button));
    renderArtifacts();
  });
});

function renderArtifacts() {
  const visible = activeCulture === "all" ? hallArtworks : hallArtworks.filter((artwork) => artwork.culture === activeCulture);
  grid.innerHTML = visible.map((artwork) => {
    const englishCopy = englishArtwork(artwork.id);
    const title = isEnglish ? englishCopy.title : chineseArtworkTitle(artwork);
    return `<a class="artifact-card reveal" href="./artwork.html?id=${encodeURIComponent(artwork.id)}">
    <div class="artifact-image" data-media-frame>${resilientImage({ src: artwork.image, alt: `${title} / ${englishCopy.title}` })}<span class="artifact-status">${pendingLabel(artwork)}</span></div>
    <div class="artifact-copy"><div><span class="culture-pill culture-pill--${artwork.culture}">${cultureLabel(artwork.culture)}</span><time>${isEnglish ? englishArtworkMeta(artwork.id).date || artwork.date : artwork.date}</time></div><h2>${title}</h2><p>${isEnglish ? englishArtworkMeta(artwork.id).maker || artwork.artist : artwork.artist}</p><b>${isEnglish ? "View object" : "查看文物"} →</b></div>
  </a>`;
  }).join("");
  hydrateResilientImages(grid);
  observeReveals(grid);
}

function showError(error) {
  console.error(error);
  grid.innerHTML = `<p class="error-state">${isEnglish ? "The collection could not be loaded." : "文物数据暂时无法加载。"}</p>`;
}
