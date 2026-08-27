const STORAGE_KEY = "museum-language";
const PAGE_TITLES = {
  "index.html": ["两宋与中世纪 | 跨时代文物数字博物馆", "Song China & Medieval Europe | Digital Museum"],
  "timeline.html": ["同期时间轴 | 宋 · 中世纪数字博物馆", "Parallel Timeline | Song & Medieval Digital Museum"],
  "halls.html": ["文物展厅 | 宋 · 中世纪数字博物馆", "Collection Galleries | Song & Medieval Digital Museum"],
  "gallery.html": ["主题展厅 | 宋 · 中世纪数字博物馆", "Gallery | Song & Medieval Digital Museum"],
  "artwork.html": ["文物详情 | 宋 · 中世纪数字博物馆", "Object Record | Song & Medieval Digital Museum"],
  "comparison.html": ["策展专题 | 宋 · 中世纪数字博物馆", "Curatorial Essay | Song & Medieval Digital Museum"],
  "admin.html": ["内容管理 | 宋 · 中世纪数字博物馆", "Content Studio | Song & Medieval Digital Museum"],
  "end.html": ["结束参观 | 宋 · 中世纪数字博物馆", "End of Visit | Song & Medieval Digital Museum"],
};

export function getLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

export function languageText(zh, en) {
  return getLanguage() === "en" ? en : zh;
}

export function setLanguage(language) {
  try {
    localStorage.setItem(STORAGE_KEY, language === "en" ? "en" : "zh");
  } catch {
    // The page still switches for the current navigation when storage is unavailable.
  }
  location.reload();
}

export function applyStaticLanguage(root = document) {
  const language = getLanguage();
  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  document.body?.classList.toggle("language-en", language === "en");
  const page = location.pathname.split("/").pop() || "index.html";
  const titles = PAGE_TITLES[page];
  if (titles) document.title = titles[language === "en" ? 1 : 0];

  root.querySelectorAll("[data-zh][data-en]").forEach((element) => {
    element.textContent = element.dataset[language];
  });
  root.querySelectorAll("[data-zh-html][data-en-html]").forEach((element) => {
    element.innerHTML = element.dataset[`${language}Html`];
  });
  root.querySelectorAll("[data-zh-aria][data-en-aria]").forEach((element) => {
    element.setAttribute("aria-label", element.dataset[`${language}Aria`]);
  });
  root.querySelectorAll("[data-zh-placeholder][data-en-placeholder]").forEach((element) => {
    element.setAttribute("placeholder", element.dataset[`${language}Placeholder`]);
  });
}
