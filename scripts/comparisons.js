import { getLanguage } from "./language.js";

const BUILT_IN_URL = "./data/comparisons.json";

export async function loadComparisons({ includeDrafts = false, password = "" } = {}) {
  const [builtIn, custom] = await Promise.all([
    readJson(BUILT_IN_URL),
    readJson(`/api/content${includeDrafts ? "?includeDrafts=1" : ""}`, password),
  ]);
  const combined = new Map();
  [...(builtIn.comparisons || []), ...(custom.comparisons || [])].forEach((item) => {
    if (item?.id) combined.set(item.id, item);
  });
  return [...combined.values()]
    .filter((item) => includeDrafts || item.status === "published")
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

async function readJson(url, password = "") {
  try {
    const response = await fetch(url, {
      headers: password ? { "X-Museum-Admin": password } : {},
      cache: "no-store",
    });
    if (!response.ok) return { comparisons: [] };
    return await response.json();
  } catch {
    return { comparisons: [] };
  }
}

export function localized(value, language = getLanguage()) {
  if (typeof value === "string") return value;
  return value?.[language] || value?.zh || value?.en || "";
}

export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function safeUrl(value = "") {
  const text = String(value).trim();
  if (!text) return "";
  if (text.startsWith("./") || text.startsWith("/")) return text;
  try {
    const url = new URL(text, location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}
