# 两宋与中世纪：跨时代文物数字博物馆

以公元 960-1279 年为统一时间标尺的数字博物馆，包含跨时代馆藏、时间轴和豆包 AI 导览。

当前公开馆藏共 32 件，书画、器具、建筑与造像、武备与市井四个展厅各
8 件。页面右上角可在中文与 English 两个完整界面之间切换，语言选择会在
后续页面中保持。

## 参观路径

- `index.html`：以《清明上河图》局部为封面的开始参观页。
- `timeline.html`：两宋与欧洲中世纪同步时间轴，点击时期展开对称解读。
- `halls.html`：书画、器具、建筑与造像、武备与市井四个展厅入口。
- `gallery.html?hall=painting`：展厅文物列表，支持两宋/西方筛选。
- `artwork.html?id=qingming`：文物档案、工艺解读、对比说明和高清查看器。
- `comparison.html?id=language-of-power`：跨文化策展专题阅读页。
- `admin.html`：密码保护的策展内容上传与管理页。
- `end.html`：结束参观页。

## 补充和更换素材

所有内容位于 `data/artworks.json`。每件文物包含：

- `image`：展厅主图。
- `images`：详情页可浏览的多角度图像数组。
- `description`、`craft`、`comparison`：介绍、工艺和跨文化比较。
- `sourceUrl`、`sourceLabel`：可靠资料来源。
- `status`：设为 `ready` 表示可以公开展示，设为 `pending` 会显示“资料待补录”。

公开展厅目前只保留资料与图片完整的 `ready` 藏品。英文题名、英文导览摘要和四个展厅的英文说明集中维护在 `scripts/artwork-i18n.js`。

图片统一放在 `assets/song-medieval/`。没有可靠图片时保持 `image` 为空，系统会自动显示正式占位图；不要用相似文物图片替代。

## 本地运行

```bash
cd /Users/liang/artsMusem
ARK_API_KEY=你的火山方舟API_Key \
MUSEUM_ADMIN_PASSWORD=你的管理密码 \
python3 museum_server.py
```

打开 `http://127.0.0.1:5174/index.html`。

也可以指定已经开通的豆包模型：

```bash
ARK_API_KEY=你的API_Key \
DOUBAO_MODEL=doubao-seed-2-0-lite-260215 \
python3 museum_server.py
```

在 VS Code 中打开项目文件夹后，直接在“终端 → 新建终端”执行同样的命令即可。停止服务时按 `Control + C`。

## 自主上传策展专题

访问 `/admin.html`，输入启动服务时设置的 `MUSEUM_ADMIN_PASSWORD`，即可自行：

- 选择专题所属展厅，保存草稿或立即发布。
- 填写中英文标题、导语、问题、正文与结论。
- 上传两件作品图片；浏览器会在上传前自动压缩大图。
- 填写作品年代、短评和馆藏来源，后续可编辑或删除。

本地上传的内容保存在 `data/custom-comparisons.json`，图片保存在
`res/uploads/`。项目内置专题保存在 `data/comparisons.json`，两类内容会在
展厅中自动合并显示。上传专题不会改变每馆 8 件、全馆 32 件的藏品数量。

## 豆包 AI 导览

- 所有页面右下角都会显示“问问 AI”，可以查询馆藏、历史时间线、中西比较和参观路线。
- 服务端会先从 `data/artworks.json` 检索相关馆藏，再将资料交给豆包生成回答。
- `ARK_API_KEY` 只由 `museum_server.py` 读取，不会发送到网页或写入前端文件。
- 未设置密钥时，网页和站内资料仍可正常浏览，助手会显示“豆包待配置”。

线上部署时需要运行 `museum_server.py`，或将 `/api/assistant` 迁移到同域的服务端函数。只部署静态 HTML 无法安全调用豆包，因为不能把 API Key 写进浏览器代码。

### Vercel 部署

仓库中的 `api/assistant.js` 和 `api/assistant/status.js` 是 Vercel Serverless
Functions。部署后，前端会通过同域 `/api/assistant` 调用豆包，API Key 不会进入浏览器。

1. 在火山方舟控制台创建新的 API Key，并确认目标豆包模型已经开通。
2. 打开 Vercel 项目的 `Settings` → `Environment Variables`。
3. 新增 `ARK_API_KEY`，并勾选 Production、Preview、Development。
4. 新增 `DOUBAO_MODEL`，值为已开通的模型 ID；默认值见 `.env.example`。
5. 回到 `Deployments`，对最新部署执行 `Redeploy`。
6. 访问 `/api/assistant/status`，看到 `"configured": true` 后即可在网页右下角提问。

要在 Vercel 上使用内容管理，还需要：

1. 在项目 `Storage` 中创建一个 **Public Blob** 存储并连接到当前项目。新项目默认使用 Vercel OIDC；旧版连接可能显示 `BLOB_READ_WRITE_TOKEN`，两种方式均受支持。
2. 在 `Settings` → `Environment Variables` 添加 `MUSEUM_ADMIN_PASSWORD`，使用单独的强密码，并勾选 Production 与 Preview。
3. 重新部署后访问 `/admin.html`。图片和专题数据会写入 Blob，发布后所有访客都能看到。

管理密码以及旧版连接可能提供的 `BLOB_READ_WRITE_TOKEN` 都不要写入网页、Git 或聊天记录。

本地使用 Vercel 开发环境时，可将新密钥放进不会提交的 `.env.local`，然后运行
`vercel dev`。不要把真实密钥写进 `.env.example`、JavaScript 前端文件或 Git。
