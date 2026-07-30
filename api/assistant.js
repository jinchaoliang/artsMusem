const {
  MODEL,
  askDoubao,
  cleanPage,
  validateMessages,
} = require("../lib/museum-assistant");

module.exports = async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "仅支持 POST 请求。" });
  }

  try {
    const payload =
      typeof request.body === "string" ? JSON.parse(request.body) : request.body || {};
    const messages = validateMessages(payload.messages);
    const page = cleanPage(payload.page);
    const answer = await askDoubao(messages, page);
    return response.status(200).json({ answer, model: MODEL });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return response.status(400).json({ error: "请求内容不是有效的 JSON。" });
    }
    return response
      .status(error.statusCode || 400)
      .json({ error: error.message || "导览服务发生错误，请稍后再试。" });
  }
};
