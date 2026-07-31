import { getLanguage, loadMuseum, mountChrome } from "./common.js";
import { observeReveals } from "./media.js";
import { localizedMilestone, localizedPeriod } from "./timeline-i18n.js";

const RANGE_START = 960;
const RANGE_END = 1279;
const timeline = document.querySelector("#parallelTimeline");
const comparison = document.querySelector("#periodComparison");
const selectedYear = document.querySelector("#selectedYear");
const english = getLanguage() === "en";

mountChrome("timeline");

loadMuseum().then(({ periods, milestones }) => {
  periods = periods.map((period) => localizedPeriod(period, english));
  milestones = milestones.map((milestone) => localizedMilestone(milestone, english));
  renderTimeline(periods, milestones);
  renderComparison(periods, milestones, 1127);
  observeReveals();
}).catch(showError);

function renderTimeline(periods, milestones) {
  timeline.innerHTML = `
    <div class="timeline-culture-label timeline-culture-label--song">${english ? "CHINA · SONG" : "中国 · 两宋"}</div>
    <div class="timeline-culture-label timeline-culture-label--west">${english ? "EUROPE · MEDIEVAL" : "欧洲 · 中世纪"}</div>
    <div class="timeline-axis" aria-hidden="true"></div>
    ${[960, 1000, 1050, 1100, 1127, 1150, 1200, 1250, 1279].map((year) => {
      const left = ((year - RANGE_START) / (RANGE_END - RANGE_START)) * 100;
      return `<span class="year-mark" style="--left:${left}%"><i></i>${year}</span>`;
    }).join("")}
    ${periods.map(periodTemplate).join("")}
    ${milestones.map(milestoneTemplate).join("")}`;

  timeline.querySelectorAll(".timeline-focus").forEach((block) => {
    const year = Number(block.dataset.focusYear);
    block.addEventListener("click", () => {
      renderComparison(periods, milestones, year);
      document.querySelector("#period-detail").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function periodTemplate(period) {
  const left = ((period.start - RANGE_START) / (RANGE_END - RANGE_START)) * 100;
  const width = ((period.end - period.start) / (RANGE_END - RANGE_START)) * 100;
  const focusYear = Math.round((period.start + period.end) / 2);
  return `<button class="period-block period-block--${period.culture} period-block--${period.id} timeline-focus" style="--left:${left}%;--width:${Math.max(width, 4)}%" data-focus-year="${focusYear}" type="button">
    <strong>${period.title}</strong><span>${period.start}-${period.end}</span>
    <em>${period.summary}</em>
  </button>`;
}

function milestoneTemplate(milestone, index) {
  const left = ((milestone.year - RANGE_START) / (RANGE_END - RANGE_START)) * 100;
  return `<button class="timeline-milestone timeline-milestone--${milestone.culture} timeline-focus" style="--left:${left}%;--lane:${index % 2}" data-focus-year="${milestone.year}" type="button" aria-label="${milestone.year} ${milestone.title}">
    <i aria-hidden="true"></i><span>${milestone.year}</span><em><strong>${milestone.title}</strong>${milestone.description}</em>
  </button>`;
}

function renderComparison(periods, milestones, year) {
  const song = findPeriod(periods, "china", year);
  const west = findPeriod(periods, "west", year);
  selectedYear.textContent = String(year);
  comparison.innerHTML = `
    ${periodDetail(west, "west", english ? "Medieval West" : "西方", milestones)}
    <div class="period-year-pin" aria-hidden="true"><span>${year}</span></div>
    ${periodDetail(song, "china", english ? "Song China" : "两宋", milestones)}`;
  observeReveals(comparison);
}

function findPeriod(periods, culture, year) {
  const matches = periods
    .filter((period) => period.culture === culture && year >= period.start && year <= period.end)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));
  return matches[0] || periods.filter((period) => period.culture === culture).sort((a, b) => Math.abs(a.start - year) - Math.abs(b.start - year))[0];
}

function periodDetail(period, culture, label, milestones) {
  const events = milestones.filter((item) => item.culture === culture && item.year >= period.start && item.year <= period.end);
  return `<article class="period-detail period-detail--${culture} reveal">
    <span>${label} · ${period.start}-${period.end}</span>
    <h3>${period.title}</h3>
    <p class="period-subtitle">${period.subtitle}</p>
    <p>${period.summary}</p>
    <dl class="period-facts">${Object.entries(period.facts).map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join("")}</dl>
    <div class="period-events"><strong>${english ? "Key dates" : "关键年份"}</strong><ul>${events.map((event) => `<li><time>${event.year}</time><span><b>${event.title}</b>${event.description}</span></li>`).join("")}</ul></div>
  </article>`;
}

function showError(error) {
  console.error(error);
  timeline.innerHTML = `<p class="error-state">${english ? "The timeline could not be loaded. Please refresh the page." : "时间轴暂时无法加载，请刷新页面重试。"}</p>`;
}
