import { cultureLabel, loadMuseum, mountChrome, pendingLabel } from "./common.js";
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
  document.querySelector("#hallComparison").textContent = hall.comparison;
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
  grid.innerHTML = visible.map((artwork) => `<a class="artifact-card reveal ${artwork.status === "pending" ? "is-pending" : ""}" href="./artwork.html?id=${encodeURIComponent(artwork.id)}">
    <div class="artifact-image" data-media-frame>${resilientImage({ src: artwork.image, alt: artwork.title })}<span class="artifact-status">${pendingLabel(artwork)}</span></div>
    <div class="artifact-copy"><div><span class="culture-pill culture-pill--${artwork.culture}">${cultureLabel(artwork.culture)}</span><time>${artwork.date}</time></div><h2>${artwork.title}</h2><p>${artwork.artist}</p><b>查看文物 →</b></div>
  </a>`).join("");
  hydrateResilientImages(grid);
  observeReveals(grid);
}

function showError(error) {
  console.error(error);
  grid.innerHTML = '<p class="error-state">文物数据暂时无法加载。</p>';
}
