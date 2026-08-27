import { getLanguage, mountChrome } from "./common.js";
import { escapeHtml, loadComparisons, localized, safeUrl } from "./comparisons.js";
import { hydrateResilientImages, observeReveals, resilientImage } from "./media.js";

const root = document.querySelector("#comparisonDetail");
const language = getLanguage();
const english = language === "en";

mountChrome("halls");

loadComparisons().then((comparisons) => {
  const id = new URLSearchParams(location.search).get("id");
  const comparison = comparisons.find((item) => item.id === id);
  if (!comparison) throw new Error("Comparison not found");
  renderComparison(comparison);
}).catch(() => {
  root.innerHTML = `<section class="not-found section"><p class="eyebrow">CURATORIAL ESSAY</p><h1>${english ? "Essay not found" : "未找到这篇策展专题"}</h1><a class="button button--dark" href="./halls.html">${english ? "Return to galleries" : "返回展厅"}</a></section>`;
});

function renderComparison(comparison) {
  const title = localized(comparison.title, language);
  const deck = localized(comparison.deck, language);
  const question = localized(comparison.question, language);
  const paragraphs = comparison.body?.[language] || comparison.body?.zh || [];
  document.title = `${title} | ${english ? "Song & Medieval Digital Museum" : "宋 · 中世纪数字博物馆"}`;
  root.innerHTML = `
    <section class="comparison-hero section">
      <a class="back-link" href="./gallery.html?hall=${encodeURIComponent(comparison.hall || "objects")}">← ${english ? "Back to gallery" : "返回展厅"}</a>
      <p class="eyebrow">CURATORIAL ESSAY</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(deck)}</p>
    </section>
    <section class="comparison-object-pair section section--flush-top">
      ${comparison.items.slice(0, 2).map((item, index) => objectPanel(item, index)).join("")}
    </section>
    <section class="comparison-essay section">
      <div class="comparison-question reveal"><p class="eyebrow">CROSS-CULTURAL QUESTION</p><h2>${escapeHtml(question)}</h2></div>
      <article class="comparison-prose reveal">${paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</article>
      <blockquote class="comparison-conclusion reveal">${escapeHtml(localized(comparison.conclusion, language))}</blockquote>
    </section>`;
  hydrateResilientImages(root);
  observeReveals(root);
}

function objectPanel(item, index) {
  const image = safeUrl(item.image);
  const source = safeUrl(item.sourceUrl);
  const title = localized(item.title, language);
  return `<article class="comparison-object comparison-object--${escapeHtml(item.culture || (index ? "west" : "china"))} reveal">
    <div class="comparison-object-image" data-media-frame>${resilientImage({ src: image, alt: title, loading: "eager" })}</div>
    <div class="comparison-object-copy"><span>${index === 0 ? "A" : "B"} · ${item.culture === "west" ? (english ? "Medieval West" : "西方中世纪") : (english ? "Song China" : "宋代中国")}</span><h2>${escapeHtml(title)}</h2><time>${escapeHtml(localized(item.date, language))}</time><p>${escapeHtml(localized(item.note, language))}</p>${source ? `<a href="${escapeHtml(source)}" target="_blank" rel="noreferrer">${english ? "Collection record" : "馆藏来源"} ↗</a>` : ""}</div>
  </article>`;
}
