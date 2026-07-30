import { mountAssistant } from "./assistant.js";

export async function loadMuseum() {
  const response = await fetch("./data/artworks.json");
  if (!response.ok) throw new Error(`博物馆数据加载失败：${response.status}`);
  return response.json();
}

export function mountChrome(active = "") {
  const header = document.querySelector("[data-site-header]");
  const footer = document.querySelector("[data-site-footer]");
  if (header) {
    header.innerHTML = `
      <a class="site-brand" href="./index.html" aria-label="返回博物馆首页">
        <span class="brand-seal" aria-hidden="true">宋</span>
        <span><strong>宋 · 中世纪</strong><small>数字博物馆 / DIGITAL MUSEUM</small></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="siteNav">菜单 / Menu</button>
      <nav id="siteNav" class="site-nav" aria-label="主要导航">
        ${navLink("index.html", "首页 Home", active === "home")}
        ${navLink("timeline.html", "时间轴 Timeline", active === "timeline")}
        ${navLink("halls.html", "文物展厅 Galleries", active === "halls")}
        ${navLink("end.html", "结束参观 Exit", active === "end")}
      </nav>`;
    const toggle = header.querySelector(".nav-toggle");
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  if (footer) {
    footer.innerHTML = `
      <div><strong>两宋与中世纪：跨时代文物数字博物馆</strong><p>Art and life, 960-1279, viewed across one shared timeline.</p></div>
      <div><strong>资料说明 / About the records</strong><p>Exhibited records include verified images and collection references for continued study.</p></div>
      <a href="./halls.html">继续浏览 / Continue <span aria-hidden="true">→</span></a>`;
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
  return culture === "china" ? "两宋 / Song China" : "西方中世纪 / Medieval West";
}

export function pendingLabel() {
  return "数字展品 / Digital Object";
}
