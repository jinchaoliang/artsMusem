import { cultureLabel, getLanguage, loadMuseum, mountChrome, pendingLabel } from "./common.js";
import { chineseArtworkTitle, englishArtwork, englishArtworkMeta, HALL_ENGLISH } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const detail = document.querySelector("#artworkDetail");
const viewer = document.querySelector("#imageViewer");
const viewerImage = document.querySelector("#viewerImage");
const zoomOutput = viewer.querySelector("[data-zoom-output]");
let zoom = 1;
const isEnglish = getLanguage() === "en";

mountChrome("halls");

loadMuseum().then(({ artworks, halls }) => {
  const id = new URLSearchParams(location.search).get("id");
  const artwork = artworks.find((item) => item.id === id);
  if (!artwork) throw new Error("未找到该文物档案");
  const hall = halls.find((item) => item.id === artwork.hall);
  renderDetail(artwork, hall, artworks);
}).catch((error) => {
  console.error(error);
  detail.innerHTML = `<section class="not-found section"><p class="eyebrow">ARCHIVE NOT FOUND</p><h1>${isEnglish ? "Object not found" : "未找到这件文物"}</h1><a class="button button--dark" href="./halls.html">${isEnglish ? "Return to galleries" : "返回展厅"}</a></section>`;
});

function renderDetail(artwork, hall, artworks) {
  const english = englishArtwork(artwork.id);
  const meta = englishArtworkMeta(artwork.id);
  const title = isEnglish ? english.title : chineseArtworkTitle(artwork);
  document.title = `${title} | ${isEnglish ? "Song & Medieval Digital Museum" : "宋 · 中世纪数字博物馆"}`;
  const images = artwork.images.length ? artwork.images : [""];
  const related = artworks.filter((item) => item.hall === artwork.hall && item.id !== artwork.id).slice(0, 3);
  detail.innerHTML = `
    <section class="detail-head section">
      <button class="back-link" type="button" data-back>← ${isEnglish ? "Back to gallery" : "返回展厅"}</button>
      <div class="detail-head-grid">
        <div><p class="eyebrow">${hall.en} · ${pendingLabel(artwork)}</p><span class="culture-pill culture-pill--${artwork.culture}">${cultureLabel(artwork.culture)}</span><h1>${title}</h1><p class="detail-byline">${isEnglish ? meta.maker || artwork.artist : artwork.artist} · ${isEnglish ? meta.date || artwork.date : artwork.date}</p></div>
        <dl><div><dt>${isEnglish ? "Period" : "时期"}</dt><dd>${isEnglish ? meta.period || artwork.period : artwork.period}</dd></div><div><dt>${isEnglish ? "Medium" : "材质"}</dt><dd>${isEnglish ? meta.medium || artwork.medium : artwork.medium}</dd></div><div><dt>${isEnglish ? "Collection" : "馆藏"}</dt><dd>${isEnglish ? meta.collection || artwork.collection : artwork.collection}</dd></div><div><dt>${isEnglish ? "Maker" : "作者"}</dt><dd>${isEnglish ? meta.maker || artwork.artist : artwork.artist}</dd></div></dl>
      </div>
    </section>
    <section class="detail-media section section--flush-top">
      <div class="detail-primary" data-media-frame>${resilientImage({ src: images[0], alt: title, loading: "eager" })}<button type="button" class="view-image-button" data-view-image="${images[0] || "./assets/song-medieval/pending.svg"}">${isEnglish ? "Enlarge" : "查看大图"}</button></div>
      ${images.length > 1 ? `<div class="detail-thumbs">${images.map((image, index) => `<button type="button" data-view-image="${image}">${resilientImage({ src: image, alt: isEnglish ? `${title}, image ${index + 1}` : `${title}图像${index + 1}` })}</button>`).join("")}</div>` : ""}
    </section>
    ${isEnglish ? englishStory(artwork, hall, english, meta) : chineseStory(artwork)}
    <section class="related-section section"><div class="section-title-row"><div><p class="eyebrow">CONTINUE</p><h2>${isEnglish ? "Related objects" : "同展厅文物"}</h2></div><a href="./gallery.html?hall=${hall.id}">${isEnglish ? "View all" : "查看全部"}</a></div><div class="related-grid">${related.map((item) => { const itemEn = englishArtwork(item.id); const itemMeta = englishArtworkMeta(item.id); const itemTitle = isEnglish ? itemEn.title : chineseArtworkTitle(item); return `<a href="./artwork.html?id=${item.id}" data-media-frame>${resilientImage({ src: item.image, alt: itemTitle })}<span><strong>${itemTitle}</strong><small>${cultureLabel(item.culture)} · ${isEnglish ? itemMeta.date || item.date : item.date}</small></span></a>`; }).join("")}</div></section>`;
  detail.querySelector("[data-back]").addEventListener("click", () => history.length > 1 ? history.back() : location.href = `./gallery.html?hall=${hall.id}`);
  detail.querySelectorAll("[data-view-image]").forEach((button) => button.addEventListener("click", () => openViewer(button.dataset.viewImage, title)));
  hydrateResilientImages(detail);
  observeReveals(detail);
}

function chineseStory(artwork) {
  return `<section class="detail-story section">
    <article class="reveal"><p class="eyebrow">OBJECT STORY</p><h2>文物介绍</h2><p>${artwork.description}</p></article>
    <article class="reveal"><p class="eyebrow">MAKING</p><h2>工艺解读</h2><p>${artwork.craft}</p></article>
    <article class="detail-compare reveal"><p class="eyebrow">CROSS-CULTURAL VIEW</p><h2>中西方对比</h2><p>${artwork.comparison}</p></article>
    ${archiveNote(artwork, false)}
  </section>`;
}

function englishStory(artwork, hall, english, meta) {
  return `<section class="detail-story section">
    <article class="reveal"><p class="eyebrow">OBJECT STORY</p><h2>About this object</h2><p>${english.note}</p></article>
    <article class="reveal"><p class="eyebrow">MATERIAL RECORD</p><h2>Materials & making</h2><p>${meta.medium}. The material, surface, and method of construction connect the object's appearance with how it was handled, viewed, or used.</p></article>
    <article class="detail-compare reveal"><p class="eyebrow">CROSS-CULTURAL VIEW</p><h2>Across cultures</h2><p>${HALL_ENGLISH[hall.id]?.comparison || ""}</p></article>
    ${archiveNote(artwork, true)}
  </section>`;
}

function archiveNote(artwork, english) {
  return `<aside class="archive-note"><strong>${english ? "Record" : "档案"}</strong><p>${english ? "The image and core object information are available for study." : "图像与基本资料已核实，可供浏览与研究。"}</p>${artwork.sourceUrl ? `<a href="${artwork.sourceUrl}" target="_blank" rel="noreferrer">${english ? "Source" : "来源"}: ${artwork.sourceLabel} ↗</a>` : ""}</aside>`;
}

function openViewer(src, title) {
  zoom = 1;
  viewerImage.src = src;
  viewerImage.alt = title;
  document.querySelector("#viewerTitle").textContent = title;
  updateZoom();
  viewer.showModal();
}

function updateZoom() {
  viewerImage.style.transform = `scale(${zoom})`;
  zoomOutput.value = `${Math.round(zoom * 100)}%`;
}

viewer.querySelector("[data-zoom-in]").addEventListener("click", () => { zoom = Math.min(zoom + 0.25, 3); updateZoom(); });
viewer.querySelector("[data-zoom-out]").addEventListener("click", () => { zoom = Math.max(zoom - 0.25, 0.5); updateZoom(); });
viewer.querySelector("[data-viewer-close]").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });
