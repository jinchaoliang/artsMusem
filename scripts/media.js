const PLACEHOLDER = "./assets/song-medieval/pending.svg";

function escapeAttribute(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function resilientImage({ src, fallback = PLACEHOLDER, alt, className = "", loading = "lazy" }) {
  const primary = src || fallback || PLACEHOLDER;
  return `<img
    ${className ? `class="${escapeAttribute(className)}"` : ""}
    data-resilient-image
    data-primary="${escapeAttribute(primary)}"
    data-fallback="${escapeAttribute(fallback || PLACEHOLDER)}"
    alt="${escapeAttribute(alt)}"
    loading="${escapeAttribute(loading)}"
  />`;
}

export function hydrateResilientImages(root = document) {
  root.querySelectorAll("img[data-resilient-image]:not([data-hydrated])").forEach((image) => {
    image.dataset.hydrated = "true";
    image.addEventListener("load", () => image.closest("[data-media-frame]")?.classList.add("is-loaded"));
    image.addEventListener("error", () => {
      if (image.src.endsWith("pending.svg")) return;
      image.src = image.dataset.fallback || PLACEHOLDER;
      image.dataset.mediaStatus = "fallback";
    });
    image.src = image.dataset.primary || PLACEHOLDER;
  });
}

export function observeReveals(root = document) {
  const elements = root.querySelectorAll(".reveal:not([data-reveal-ready])");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8%", threshold: 0.08 });
  elements.forEach((element, index) => {
    element.dataset.revealReady = "true";
    element.style.setProperty("--delay", `${Math.min(index % 6, 5) * 60}ms`);
    observer.observe(element);
  });
}
