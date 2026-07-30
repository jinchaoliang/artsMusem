const { MODEL } = require("../../lib/museum-assistant");

module.exports = function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");

  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "仅支持 GET 请求。" });
  }

  return response.status(200).json({
    configured: Boolean(String(process.env.ARK_API_KEY || "").trim()),
    model: MODEL,
  });
};
