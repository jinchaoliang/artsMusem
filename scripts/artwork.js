import { cultureLabel, loadMuseum, mountChrome, pendingLabel } from "./common.js";
import { chineseArtworkTitle, englishArtwork } from "./artwork-i18n.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const detail = document.querySelector("#artworkDetail");
const viewer = document.querySelector("#imageViewer");
const viewerImage = document.querySelector("#viewerImage");
const zoomOutput = viewer.querySelector("[data-zoom-output]");
let zoom = 1;

mountChrome("halls");

loadMuseum().then(({ artworks, halls }) => {
  const id = new URLSearchParams(location.search).get("id");
  const artwork = artworks.find((item) => item.id === id);
  if (!artwork) throw new Error("未找到该文物档案");
  const hall = halls.find((item) => item.id === artwork.hall);
  renderDetail(artwork, hall, artworks);
}).catch((error) => {
  console.error(error);
  detail.innerHTML = `<section class="not-found section"><p class="eyebrow">ARCHIVE NOT FOUND</p><h1>未找到这件文物</h1><a class="button button--dark" href="./halls.html">返回展厅</a></section>`;
});

function renderDetail(artwork, hall, artworks) {
  const english = englishArtwork(artwork.id);
  const title = chineseArtworkTitle(artwork);
  document.title = `${title} / ${english.title} | 宋 · 中世纪数字博物馆`;
  const images = artwork.images.length ? artwork.images : [""];
  const related = artworks.filter((item) => item.hall === artwork.hall && item.id !== artwork.id).slice(0, 3);
  detail.innerHTML = `
    <section class="detail-head section">
      <button class="back-link" type="button" data-back>← 返回展厅 / Back to gallery</button>
      <div class="detail-head-grid">
        <div><p class="eyebrow">${hall.en} · ${pendingLabel(artwork)}</p><span class="culture-pill culture-pill--${artwork.culture}">${cultureLabel(artwork.culture)}</span><h1>${title}</h1><p class="detail-title-en" lang="en">${english.title}</p><p class="detail-byline">${artwork.artist} · ${artwork.date}</p></div>
        <dl><div><dt>时期 / Period</dt><dd>${artwork.period}</dd></div><div><dt>材质 / Medium</dt><dd>${artwork.medium}</dd></div><div><dt>馆藏 / Collection</dt><dd>${artwork.collection}</dd></div><div><dt>作者 / Maker</dt><dd>${artwork.artist}</dd></div></dl>
      </div>
    </section>
    <section class="detail-media section section--flush-top">
      <div class="detail-primary" data-media-frame>${resilientImage({ src: images[0], alt: `${title} / ${english.title}`, loading: "eager" })}<button type="button" class="view-image-button" data-view-image="${images[0] || "./assets/song-medieval/pending.svg"}">查看大图 / Enlarge</button></div>
      ${images.length > 1 ? `<div class="detail-thumbs">${images.map((image, index) => `<button type="button" data-view-image="${image}">${resilientImage({ src: image, alt: `${title}图像${index + 1}` })}</button>`).join("")}</div>` : ""}
    </section>
    <section class="detail-story section">
      <article class="reveal"><p class="eyebrow">OBJECT STORY</p><h2>文物介绍 / Story</h2><p>${artwork.description}</p></article>
      <article class="reveal"><p class="eyebrow">MAKING</p><h2>工艺解读 / Making</h2><p>${artwork.craft}</p></article>
      <article class="detail-compare reveal"><p class="eyebrow">CROSS-CULTURAL VIEW</p><h2>中西方对比 / Comparison</h2><p>${artwork.comparison}</p></article>
      <article class="detail-english reveal" lang="en"><p class="eyebrow">ENGLISH NOTES</p><h2>About this object</h2><p>${english.note}</p></article>
      <aside class="archive-note"><strong>档案 / Record</strong><p>图像与基本资料已核实。 Image and core object information are available for study.</p>${artwork.sourceUrl ? `<a href="${artwork.sourceUrl}" target="_blank" rel="noreferrer">来源 / Source: ${artwork.sourceLabel} ↗</a>` : ""}</aside>
    </section>
    <section class="related-section section"><div class="section-title-row"><div><p class="eyebrow">CONTINUE</p><h2>同展厅文物 / Related objects</h2></div><a href="./gallery.html?hall=${hall.id}">查看全部 / View all</a></div><div class="related-grid">${related.map((item) => { const itemEn = englishArtwork(item.id); const itemTitle = chineseArtworkTitle(item); return `<a href="./artwork.html?id=${item.id}" data-media-frame>${resilientImage({ src: item.image, alt: `${itemTitle} / ${itemEn.title}` })}<span><strong>${itemTitle}</strong><small lang="en">${itemEn.title}</small><small>${cultureLabel(item.culture)} · ${item.date}</small></span></a>`; }).join("")}</div></section>`;
  detail.querySelector("[data-back]").addEventListener("click", () => history.length > 1 ? history.back() : location.href = `./gallery.html?hall=${hall.id}`);
  detail.querySelectorAll("[data-view-image]").forEach((button) => button.addEventListener("click", () => openViewer(button.dataset.viewImage, `${title} / ${english.title}`)));
  hydrateResilientImages(detail);
  observeReveals(detail);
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
