const QUICK_QUESTIONS = [
  "1127 年前后，中西方分别发生了什么？",
  "汝窑青釉洗和中世纪圣杯有什么不同？",
  "第一次参观，推荐一条路线。",
];

export function mountAssistant() {
  if (document.querySelector("[data-museum-assistant]")) return;

  const shell = document.createElement("aside");
  shell.className = "ai-assistant";
  shell.dataset.museumAssistant = "";
  shell.innerHTML = `
    <button class="ai-launcher" type="button" aria-label="打开豆包 AI 导览助手" aria-expanded="false">
      <span class="ai-launcher-mark" aria-hidden="true">✦</span>
      <span class="ai-launcher-label">问问 AI</span>
    </button>
    <section class="ai-panel" aria-label="豆包 AI 博物馆导览" aria-hidden="true">
      <header class="ai-panel-head">
        <div class="ai-identity">
          <span class="ai-avatar" aria-hidden="true">宋</span>
          <span><strong>宋问</strong><small><i data-ai-status-dot></i><span data-ai-status>正在连接豆包</span></small></span>
        </div>
        <button class="ai-close" type="button" aria-label="关闭 AI 助手">×</button>
      </header>
      <div class="ai-messages" role="log" aria-live="polite" aria-relevant="additions">
        <article class="ai-message ai-message--assistant">
          <span class="ai-message-avatar" aria-hidden="true">宋</span>
          <div><p>你好，我是本馆的豆包 AI 导览助手。可以问我文物、时间线、中西比较，也可以让我规划参观路线。</p></div>
        </article>
        <div class="ai-quick-questions">
          ${QUICK_QUESTIONS.map((question) => `<button type="button">${question}</button>`).join("")}
        </div>
      </div>
      <form class="ai-form">
        <label for="museumAiQuestion">向豆包提问</label>
        <div>
          <textarea id="museumAiQuestion" rows="1" maxlength="1200" placeholder="问一件文物或一段历史..." required></textarea>
          <button type="submit" aria-label="发送问题">↑</button>
        </div>
        <p>回答由豆包生成，重要信息请以馆藏来源为准。</p>
      </form>
    </section>`;

  document.body.append(shell);

  const launcher = shell.querySelector(".ai-launcher");
  const panel = shell.querySelector(".ai-panel");
  const close = shell.querySelector(".ai-close");
  const form = shell.querySelector(".ai-form");
  const input = shell.querySelector("textarea");
  const messages = shell.querySelector(".ai-messages");
  const submit = form.querySelector('button[type="submit"]');
  const history = [];

  launcher.addEventListener("click", () => setOpen(true));
  close.addEventListener("click", () => setOpen(false));
  shell.querySelectorAll(".ai-quick-questions button").forEach((button) => {
    button.addEventListener("click", () => {
      input.value = button.textContent;
      form.requestSubmit();
    });
  });
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 112)}px`;
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || submit.disabled) return;

    appendMessage("user", question);
    history.push({ role: "user", content: question });
    input.value = "";
    input.style.height = "auto";
    submit.disabled = true;
    const pending = appendPending();

    try {
      const response = await fetch("./api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.slice(-8),
          page: getPageContext(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "豆包暂时没有回应，请稍后再试。");
      pending.remove();
      appendMessage("assistant", data.answer);
      history.push({ role: "assistant", content: data.answer });
    } catch (error) {
      pending.remove();
      appendMessage("system", error.message);
    } finally {
      submit.disabled = false;
      input.focus();
    }
  });

  checkStatus();

  function setOpen(open) {
    shell.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    panel.setAttribute("aria-hidden", String(!open));
    if (open) window.setTimeout(() => input.focus(), 180);
  }

  function appendMessage(role, content) {
    const article = document.createElement("article");
    article.className = `ai-message ai-message--${role}`;
    const avatar = role === "assistant" ? '<span class="ai-message-avatar" aria-hidden="true">宋</span>' : "";
    article.innerHTML = `${avatar}<div><p></p></div>`;
    article.querySelector("p").textContent = content;
    messages.append(article);
    messages.scrollTop = messages.scrollHeight;
    return article;
  }

  function appendPending() {
    const article = document.createElement("article");
    article.className = "ai-message ai-message--assistant ai-message--pending";
    article.innerHTML = '<span class="ai-message-avatar" aria-hidden="true">宋</span><div><span></span><span></span><span></span></div>';
    messages.append(article);
    messages.scrollTop = messages.scrollHeight;
    return article;
  }

  async function checkStatus() {
    const status = shell.querySelector("[data-ai-status]");
    const dot = shell.querySelector("[data-ai-status-dot]");
    try {
      const response = await fetch("./api/assistant/status");
      const data = await response.json();
      status.textContent = data.configured ? `豆包 · ${data.model}` : "豆包待配置";
      dot.classList.toggle("is-ready", data.configured);
    } catch {
      status.textContent = "导览服务未启动";
    }
  }
}

function getPageContext() {
  const main = document.querySelector("main");
  return {
    title: document.title,
    path: `${location.pathname}${location.search}`,
    heading: main?.querySelector("h1")?.textContent.trim() || "",
    section: main?.querySelector(".eyebrow")?.textContent.trim() || "",
  };
}
