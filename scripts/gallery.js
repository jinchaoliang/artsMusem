import { cultureLabel, getLanguage, loadMuseum, mountChrome, pendingLabel } from "./common.js";
import { chineseArtworkTitle, englishArtwork, englishArtworkMeta, HALL_ENGLISH } from "./artwork-i18n.js";
import { escapeHtml, loadComparisons, localized, safeUrl } from "./comparisons.js";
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
  renderComparisons();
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

async function renderComparisons() {
  const section = document.querySelector("#curatorialStories");
  const comparisonGrid = document.querySelector("#comparisonGrid");
  const comparisons = (await loadComparisons()).filter((item) => item.hall === hallId);
  if (!comparisons.length) return;
  section.hidden = false;
  comparisonGrid.innerHTML = comparisons.map((comparison) => {
    const title = localized(comparison.title);
    const images = comparison.items.slice(0, 2);
    return `<a class="comparison-feature reveal" href="./comparison.html?id=${encodeURIComponent(comparison.id)}">
      <div class="comparison-feature-images">${images.map((item) => `<div data-media-frame>${resilientImage({ src: safeUrl(item.image), alt: localized(item.title) })}<span class="culture-pill culture-pill--${escapeHtml(item.culture)}">${item.culture === "west" ? (isEnglish ? "Medieval West" : "西方中世纪") : (isEnglish ? "Song China" : "宋代中国")}</span></div>`).join("")}</div>
      <div class="comparison-feature-copy"><p class="eyebrow">${comparison.featured ? (isEnglish ? "FEATURED ESSAY" : "精选专题") : "CURATORIAL ESSAY"}</p><h3>${escapeHtml(title)}</h3><p>${escapeHtml(localized(comparison.deck))}</p><b>${isEnglish ? "Read the comparison" : "阅读完整对比"} →</b></div>
    </a>`;
  }).join("");
  hydrateResilientImages(comparisonGrid);
  observeReveals(comparisonGrid);
}

function showError(error) {
  console.error(error);
  grid.innerHTML = `<p class="error-state">${isEnglish ? "The collection could not be loaded." : "文物数据暂时无法加载。"}</p>`;
}
