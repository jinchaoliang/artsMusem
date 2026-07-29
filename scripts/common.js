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
        <span><strong>宋 · 中世纪</strong><small>数字博物馆</small></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="siteNav">菜单</button>
      <nav id="siteNav" class="site-nav" aria-label="主要导航">
        ${navLink("index.html", "首页", active === "home")}
        ${navLink("timeline.html", "时间轴", active === "timeline")}
        ${navLink("halls.html", "文物展厅", active === "halls")}
        ${navLink("end.html", "结束参观", active === "end")}
      </nav>`;
    const toggle = header.querySelector(".nav-toggle");
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
  if (footer) {
    footer.innerHTML = `
      <div><strong>两宋与中世纪：跨时代文物数字博物馆</strong><p>公元 960-1279，同一时间标尺下的艺术与生活。</p></div>
      <div><strong>资料说明</strong><p>已核实条目链接至博物馆或公共馆藏；待核资料保留规范展位，不作臆测填充。</p></div>
      <a href="./halls.html">继续浏览展厅 <span aria-hidden="true">→</span></a>`;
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
  return culture === "china" ? "两宋" : "西方中世纪";
}

export function pendingLabel(artwork) {
  return artwork.status === "ready" ? "数字展品" : "资料待补录";
}
