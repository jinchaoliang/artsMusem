import { mountChrome } from "./common.js";
import { escapeHtml, loadComparisons, localized, safeUrl } from "./comparisons.js";

const SESSION_KEY = "museum-admin-password";
const loginForm = document.querySelector("#loginForm");
const loginMessage = document.querySelector("#loginMessage");
const workspace = document.querySelector("#adminWorkspace");
const form = document.querySelector("#comparisonForm");
const list = document.querySelector("#adminComparisonList");
const formMessage = document.querySelector("#formMessage");
let password = sessionStorage.getItem(SESSION_KEY) || "";
let comparisons = [];
let editing = null;

mountChrome("");
bindImagePreview("itemAImage", "itemAPreview");
bindImagePreview("itemBImage", "itemBPreview");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  password = document.querySelector("#adminPassword").value;
  await authenticate();
});

document.querySelector("#newComparison").addEventListener("click", resetForm);
form.addEventListener("submit", saveComparison);

if (password) authenticate();

async function authenticate() {
  loginMessage.textContent = "正在验证...";
  try {
    const response = await fetch("/api/content?includeDrafts=1", { headers: adminHeaders() });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "管理密码不正确。");
    sessionStorage.setItem(SESSION_KEY, password);
    comparisons = payload.comparisons || [];
    document.querySelector("#adminLogin").hidden = true;
    workspace.hidden = false;
    loginMessage.textContent = "";
    renderList();
  } catch (error) {
    loginMessage.textContent = error.message || "暂时无法连接内容管理服务。";
    sessionStorage.removeItem(SESSION_KEY);
  }
}

async function saveComparison(event) {
  event.preventDefault();
  const saveButton = document.querySelector("#saveComparison");
  saveButton.disabled = true;
  formMessage.textContent = "正在处理图片并保存...";
  try {
    const itemAImage = document.querySelector("#itemAImage").files[0];
    const itemBImage = document.querySelector("#itemBImage").files[0];
    if (!editing && (!itemAImage || !itemBImage)) throw new Error("新专题需要上传两张作品图片。");
    const now = new Date().toISOString();
    const payload = {
      id: editing?.id || `comparison-${Date.now()}`,
      hall: value("comparisonHall"),
      status: value("comparisonStatus"),
      featured: document.querySelector("#comparisonFeatured").checked,
      createdAt: editing?.createdAt || now,
      updatedAt: now,
      title: pair("titleZh", "titleEn"),
      deck: pair("deckZh", "deckEn"),
      question: pair("questionZh", "questionEn"),
      items: [
        await itemPayload("A", "china", itemAImage, editing?.items?.[0]),
        await itemPayload("B", "west", itemBImage, editing?.items?.[1]),
      ],
      body: {
        zh: paragraphs(value("bodyZh")),
        en: paragraphs(value("bodyEn")),
      },
      conclusion: pair("conclusionZh", "conclusionEn"),
    };
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...adminHeaders() },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "保存失败。");
    formMessage.textContent = payload.status === "published" ? "已发布，展厅页面刷新后即可看到。" : "草稿已保存。";
    await refreshList();
    resetForm(false);
  } catch (error) {
    formMessage.textContent = error.message || "保存失败，请稍后重试。";
  } finally {
    saveButton.disabled = false;
  }
}

async function itemPayload(letter, culture, file, existing) {
  return {
    culture,
    title: pair(`item${letter}TitleZh`, `item${letter}TitleEn`),
    date: pair(`item${letter}DateZh`, `item${letter}DateEn`),
    note: pair(`item${letter}NoteZh`, `item${letter}NoteEn`),
    sourceUrl: value(`item${letter}SourceUrl`),
    sourceLabel: value(`item${letter}SourceLabel`),
    image: existing?.image || "",
    imageData: file ? await compressImage(file) : "",
  };
}

async function compressImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("只能上传图片文件。");
  const bitmap = await createImageBitmap(file);
  const max = 1800;
  let scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  let quality = 0.86;
  let encoded = "";
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    encoded = canvas.toDataURL("image/jpeg", quality);
    if (encoded.length <= 1_350_000) break;
    scale *= 0.82;
    quality = Math.max(0.68, quality - 0.04);
  }
  bitmap.close();
  if (encoded.length > 1_350_000) throw new Error("图片内容过于复杂，请先适当缩小后再上传。");
  return encoded;
}

function renderList() {
  if (!comparisons.length) {
    list.innerHTML = "<p class=\"empty-state\">还没有通过后台上传的专题。</p>";
    return;
  }
  list.innerHTML = comparisons.map((item) => `<article class="admin-comparison-row">
    <div><span class="culture-pill">${escapeHtml(item.hall)}</span><strong>${escapeHtml(localized(item.title, "zh"))}</strong><small>${item.status === "published" ? "已发布" : "草稿"} · ${escapeHtml(new Date(item.updatedAt).toLocaleString("zh-CN"))}</small></div>
    <div><button type="button" data-edit="${escapeHtml(item.id)}">编辑</button><button type="button" data-delete="${escapeHtml(item.id)}">删除</button></div>
  </article>`).join("");
  list.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", () => editComparison(button.dataset.edit)));
  list.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => deleteComparison(button.dataset.delete)));
}

function editComparison(id) {
  editing = comparisons.find((item) => item.id === id);
  if (!editing) return;
  setValue("comparisonId", editing.id);
  setValue("comparisonHall", editing.hall);
  setValue("comparisonStatus", editing.status);
  document.querySelector("#comparisonFeatured").checked = Boolean(editing.featured);
  setPair("title", editing.title); setPair("deck", editing.deck); setPair("question", editing.question);
  fillItem("A", editing.items[0]); fillItem("B", editing.items[1]);
  setValue("bodyZh", (editing.body?.zh || []).join("\n\n"));
  setValue("bodyEn", (editing.body?.en || []).join("\n\n"));
  setPair("conclusion", editing.conclusion);
  document.querySelector("#editorHeading").textContent = "编辑对比专题";
  formMessage.textContent = "";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function fillItem(letter, item = {}) {
  setValue(`item${letter}TitleZh`, item.title?.zh); setValue(`item${letter}TitleEn`, item.title?.en);
  setValue(`item${letter}DateZh`, item.date?.zh); setValue(`item${letter}DateEn`, item.date?.en);
  setValue(`item${letter}NoteZh`, item.note?.zh); setValue(`item${letter}NoteEn`, item.note?.en);
  setValue(`item${letter}SourceUrl`, item.sourceUrl); setValue(`item${letter}SourceLabel`, item.sourceLabel);
  const preview = document.querySelector(`#item${letter}Preview`);
  preview.src = safeUrl(item.image);
  preview.hidden = !preview.src;
}

async function deleteComparison(id) {
  const item = comparisons.find((entry) => entry.id === id);
  if (!item || !confirm(`确定删除“${localized(item.title, "zh")}”吗？此操作不可撤销。`)) return;
  const response = await fetch("/api/content", {
    method: "DELETE",
    headers: { "Content-Type": "application/json", ...adminHeaders() },
    body: JSON.stringify({ id }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return alert(payload.error || "删除失败。");
  await refreshList();
  if (editing?.id === id) resetForm();
}

async function refreshList() {
  const response = await fetch("/api/content?includeDrafts=1", { headers: adminHeaders(), cache: "no-store" });
  const payload = await response.json();
  comparisons = payload.comparisons || [];
  renderList();
}

function resetForm(clearMessage = true) {
  editing = null;
  form.reset();
  document.querySelector("#comparisonId").value = "";
  document.querySelector("#editorHeading").textContent = "新增对比专题";
  ["itemAPreview", "itemBPreview"].forEach((id) => { const image = document.querySelector(`#${id}`); image.hidden = true; image.removeAttribute("src"); });
  if (clearMessage) formMessage.textContent = "";
}

function bindImagePreview(inputId, previewId) {
  document.querySelector(`#${inputId}`).addEventListener("change", (event) => {
    const image = document.querySelector(`#${previewId}`);
    const file = event.target.files[0];
    if (!file) return;
    image.src = URL.createObjectURL(file);
    image.hidden = false;
  });
}

function adminHeaders() { return { "X-Museum-Admin": password }; }
function value(id) { return document.querySelector(`#${id}`).value.trim(); }
function setValue(id, value = "") { document.querySelector(`#${id}`).value = value || ""; }
function pair(zhId, enId) { return { zh: value(zhId), en: value(enId) }; }
function paragraphs(text) { return text.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean); }
function setPair(prefix, pairValue = {}) { setValue(`${prefix}Zh`, pairValue.zh); setValue(`${prefix}En`, pairValue.en); }
