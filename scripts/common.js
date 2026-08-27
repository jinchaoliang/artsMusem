import { mountAssistant } from "./assistant.js";
import { applyStaticLanguage, getLanguage, setLanguage } from "./language.js";

export async function loadMuseum() {
  const response = await fetch("./data/artworks.json");
  if (!response.ok) throw new Error(`博物馆数据加载失败：${response.status}`);
  return response.json();
}

export function mountChrome(active = "") {
  const language = getLanguage();
  const english = language === "en";
  applyStaticLanguage();
  const header = document.querySelector("[data-site-header]");
  const footer = document.querySelector("[data-site-footer]");
  if (header) {
    header.innerHTML = `
      <a class="site-brand" href="./index.html" aria-label="${english ? "Museum home" : "返回博物馆首页"}">
        <span class="brand-seal" aria-hidden="true">宋</span>
        <span><strong>${english ? "Song & Medieval" : "宋 · 中世纪"}</strong><small>${english ? "CROSS-ERA DIGITAL MUSEUM" : "跨时代数字博物馆"}</small></span>
      </a>
      <div class="header-tools">
        <nav id="siteNav" class="site-nav" aria-label="${english ? "Main navigation" : "主要导航"}">
          ${navLink("index.html", english ? "Home" : "首页", active === "home")}
          ${navLink("timeline.html", english ? "Timeline" : "时间轴", active === "timeline")}
          ${navLink("halls.html", english ? "Galleries" : "文物展厅", active === "halls")}
          ${navLink("end.html", english ? "Exit" : "结束参观", active === "end")}
        </nav>
        <button class="language-switch" type="button" aria-label="${english ? "切换为中文" : "Switch to English"}">${english ? "中文" : "EN"}</button>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="siteNav">${english ? "Menu" : "菜单"}</button>
      </div>`;
    const toggle = header.querySelector(".nav-toggle");
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    header.querySelector(".language-switch").addEventListener("click", () => {
      setLanguage(english ? "zh" : "en");
    });
  }
  if (footer) {
    footer.innerHTML = `
      <div><strong>${english ? "Song China & Medieval Europe" : "两宋与中世纪：跨时代文物数字博物馆"}</strong><p>${english ? "Art and life, 960-1279, viewed across one shared timeline." : "以公元 960-1279 年为共同坐标，观察艺术、技术与日常生活。"}</p></div>
      <div><strong>${english ? "About the records" : "资料说明"}</strong><p>${english ? "The museum presents 32 digital objects with images, collection records, and cross-cultural interpretation." : "本馆呈现 32 件数字藏品，并提供图像、馆藏资料与跨文化解读。"}</p></div>
      <div class="footer-actions"><a href="./halls.html">${english ? "Continue" : "继续浏览"} <span aria-hidden="true">→</span></a><a class="footer-admin" href="./admin.html">${english ? "Manage content" : "内容管理"}</a></div>`;
  }
  document.querySelectorAll("[data-back]").forEach((button) => {
    button.addEventListener("click", () => {
      if (history.length > 1) history.back();
      else location.href = "./halls.html";
    });
  });
  mountAssistant();
}

function navLink(href, label, current) {
  return `<a href="./${href}" ${current ? 'aria-current="page"' : ""}>${label}</a>`;
}

export function cultureLabel(culture) {
  const english = getLanguage() === "en";
  if (culture === "china") return english ? "Song China" : "两宋";
  return english ? "Medieval West" : "西方中世纪";
}

export function pendingLabel() {
  return getLanguage() === "en" ? "Digital Object" : "数字展品";
}

export { getLanguage };
