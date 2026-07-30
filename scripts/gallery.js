import { cultureLabel, loadMuseum, mountChrome, pendingLabel } from "./common.js";
import { chineseArtworkTitle, englishArtwork, HALL_ENGLISH } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const params = new URLSearchParams(location.search);
const hallId = params.get("hall") || "painting";
const grid = document.querySelector("#artifactGrid");
let hallArtworks = [];
let activeCulture = "all";

mountChrome("halls");

loadMuseum().then(({ halls, artworks }) => {
  const hall = halls.find((item) => item.id === hallId) || halls[0];
  hallArtworks = artworks.filter((artwork) => artwork.hall === hall.id);
  document.title = `${hall.title} | 宋 · 中世纪数字博物馆`;
  document.querySelector("#hallEnglish").textContent = hall.en;
  document.querySelector("#hallTitle").textContent = hall.title;
  document.querySelector("#hallDescription").textContent = hall.description;
  document.querySelector("#hallDescriptionEn").textContent = HALL_ENGLISH[hall.id]?.description || "";
  document.querySelector("#hallComparison").textContent = hall.comparison;
  document.querySelector("#hallComparisonEn").textContent = HALL_ENGLISH[hall.id]?.comparison || "";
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
    const english = englishArtwork(artwork.id);
    const title = chineseArtworkTitle(artwork);
    return `<a class="artifact-card reveal" href="./artwork.html?id=${encodeURIComponent(artwork.id)}">
    <div class="artifact-image" data-media-frame>${resilientImage({ src: artwork.image, alt: `${title} / ${english.title}` })}<span class="artifact-status">${pendingLabel(artwork)}</span></div>
    <div class="artifact-copy"><div><span class="culture-pill culture-pill--${artwork.culture}">${cultureLabel(artwork.culture)}</span><time>${artwork.date}</time></div><h2>${title}</h2><p class="artifact-title-en" lang="en">${english.title}</p><p>${artwork.artist}</p><b>查看文物 / View object →</b></div>
  </a>`;
  }).join("");
  hydrateResilientImages(grid);
  observeReveals(grid);
}

function showError(error) {
  console.error(error);
  grid.innerHTML = '<p class="error-state">文物数据暂时无法加载。</p>';
}
