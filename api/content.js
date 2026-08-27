const crypto = require("crypto");
const { del, list, put } = require("@vercel/blob");

const RECORD_PREFIX = "museum-content/comparisons/";
const IMAGE_PREFIX = "museum-content/images/";
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");

  try {
    if (request.method === "GET") return await getComparisons(request, response);
    if (request.method === "POST") return await saveComparison(request, response);
    if (request.method === "DELETE") return await deleteComparison(request, response);
    response.setHeader("Allow", "GET, POST, DELETE");
    return response.status(405).json({ error: "不支持此请求方式。" });
  } catch (error) {
    console.error("Content API error", error);
    return response.status(error.statusCode || 500).json({ error: error.message || "内容服务暂时不可用。" });
  }
};

async function getComparisons(request, response) {
  const configured = isConfigured();
  const includeDrafts = String(request.query?.includeDrafts || "") === "1";
  if (includeDrafts) requireAdmin(request);
  if (!configured) {
    if (includeDrafts) throw serviceError("内容管理尚未配置。请在 Vercel 设置 MUSEUM_ADMIN_PASSWORD 并创建 Blob 存储。", 503);
    return response.status(200).json({ comparisons: [], configured: false });
  }
  const comparisons = await readLatestRecords();
  return response.status(200).json({
    comparisons: includeDrafts ? comparisons : comparisons.filter((item) => item.status === "published"),
    configured: true,
  });
}

async function saveComparison(request, response) {
  requireAdmin(request);
  requireStorage();
  const payload = parseBody(request.body);
  const comparison = normalizeComparison(payload);
  const previous = (await readLatestRecords()).find((item) => item.id === comparison.id);
  comparison.items[0].image = await persistImage(comparison.items[0], comparison.id, "a", previous?.items?.[0]?.image);
  comparison.items[1].image = await persistImage(comparison.items[1], comparison.id, "b", previous?.items?.[1]?.image);
  comparison.items.forEach((item) => delete item.imageData);
  const stamp = Date.now();
  await put(`${RECORD_PREFIX}${comparison.id}-${stamp}.json`, JSON.stringify(comparison), {
    access: "public",
    addRandomSuffix: false,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 60,
  });
  await removeOldRecordVersions(comparison.id, `${comparison.id}-${stamp}.json`);
  return response.status(200).json({ comparison });
}

async function deleteComparison(request, response) {
  requireAdmin(request);
  requireStorage();
  const id = cleanId(parseBody(request.body).id);
  if (!id) throw serviceError("缺少专题编号。", 400);
  const records = await readRecordBlobs();
  const matching = [];
  const images = [];
  for (const blob of records) {
    const item = await fetchRecord(blob.url);
    if (item?.id !== id) continue;
    matching.push(blob.url);
    item.items?.forEach((entry) => {
      if (entry.image?.includes("blob.vercel-storage.com")) images.push(entry.image);
    });
  }
  if (matching.length) await del([...matching, ...images]);
  return response.status(200).json({ deleted: id });
}

async function persistImage(item, id, side, previousImage = "") {
  if (!item.imageData) return cleanImageUrl(item.image || previousImage);
  const match = /^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(item.imageData);
  if (!match) throw serviceError("图片格式不受支持。", 400);
  const bytes = Buffer.from(match[1], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw serviceError("压缩后的单张图片不能超过 3MB。", 413);
  const blob = await put(`${IMAGE_PREFIX}${id}-${side}-${Date.now()}.jpg`, bytes, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/jpeg",
    cacheControlMaxAge: 31536000,
  });
  if (previousImage?.includes("blob.vercel-storage.com")) await del(previousImage).catch(() => {});
  return blob.url;
}

async function readLatestRecords() {
  const blobs = await readRecordBlobs();
  const records = (await Promise.all(blobs.map((blob) => fetchRecord(blob.url)))).filter(Boolean);
  const latest = new Map();
  records.sort((a, b) => String(a.updatedAt).localeCompare(String(b.updatedAt)));
  records.forEach((record) => latest.set(record.id, record));
  return [...latest.values()].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

async function readRecordBlobs() {
  const result = await list({ prefix: RECORD_PREFIX, limit: 100 });
  return result.blobs || [];
}

async function fetchRecord(url) {
  try {
    const result = await fetch(url, { cache: "no-store" });
    return result.ok ? await result.json() : null;
  } catch {
    return null;
  }
}

async function removeOldRecordVersions(id, keepName) {
  const result = await readRecordBlobs();
  const old = result.filter((blob) => blob.pathname.includes(`${RECORD_PREFIX}${id}-`) && !blob.pathname.endsWith(keepName));
  if (old.length) await del(old.map((blob) => blob.url));
}

function normalizeComparison(input) {
  const id = cleanId(input.id) || `comparison-${Date.now()}`;
  const items = Array.isArray(input.items) ? input.items.slice(0, 2) : [];
  if (items.length !== 2) throw serviceError("每篇专题需要两件对比作品。", 400);
  const normalized = {
    id,
    hall: ["painting", "objects", "architecture", "daily"].includes(input.hall) ? input.hall : "objects",
    status: input.status === "draft" ? "draft" : "published",
    featured: Boolean(input.featured),
    createdAt: cleanText(input.createdAt, 40) || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    title: cleanPair(input.title, 160),
    deck: cleanPair(input.deck, 600),
    question: cleanPair(input.question, 240),
    items: items.map((item, index) => ({
      culture: index === 0 ? "china" : "west",
      title: cleanPair(item.title, 180),
      date: cleanPair(item.date, 120),
      note: cleanPair(item.note, 700),
      image: cleanImageUrl(item.image),
      imageData: cleanText(item.imageData, 4_300_000),
      sourceUrl: cleanHttpUrl(item.sourceUrl),
      sourceLabel: cleanText(item.sourceLabel, 160),
    })),
    body: {
      zh: cleanParagraphs(input.body?.zh),
      en: cleanParagraphs(input.body?.en),
    },
    conclusion: cleanPair(input.conclusion, 1000),
  };
  if (!normalized.title.zh || !normalized.title.en || !normalized.body.zh.length || !normalized.body.en.length) {
    throw serviceError("请完整填写中英文标题和正文。", 400);
  }
  return normalized;
}

function requireAdmin(request) {
  const expected = String(process.env.MUSEUM_ADMIN_PASSWORD || "");
  const received = String(request.headers["x-museum-admin"] || "");
  if (!expected) throw serviceError("内容管理密码尚未配置。", 503);
  const a = Buffer.from(expected); const b = Buffer.from(received);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw serviceError("管理密码不正确。", 401);
}

function requireStorage() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw serviceError("Vercel Blob 尚未连接到此项目。", 503);
}

function isConfigured() { return Boolean(process.env.MUSEUM_ADMIN_PASSWORD && process.env.BLOB_READ_WRITE_TOKEN); }
function parseBody(body) { return typeof body === "string" ? JSON.parse(body) : body || {}; }
function cleanId(value) { return String(value || "").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 80); }
function cleanText(value, max) { return String(value || "").trim().slice(0, max); }
function cleanPair(value, max) { return { zh: cleanText(value?.zh, max), en: cleanText(value?.en, max) }; }
function cleanParagraphs(value) { return (Array.isArray(value) ? value : []).slice(0, 20).map((item) => cleanText(item, 3000)).filter(Boolean); }
function cleanHttpUrl(value) { try { const url = new URL(String(value || "")); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch { return ""; } }
function cleanImageUrl(value) { const text = cleanText(value, 1000); return text.startsWith("./") || text.startsWith("/") || /^https:\/\//.test(text) ? text : ""; }
function serviceError(message, statusCode) { const error = new Error(message); error.statusCode = statusCode; return error; }
