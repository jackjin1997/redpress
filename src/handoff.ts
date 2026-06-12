// 人工交付页（handoff page）拼装逻辑。
// 纯函数：不碰文件系统，输入 post + 已编码图片，输出自包含 HTML 字符串。
// IO（读图、base64、写文件）在 scripts/handoff.ts。
import { validatePost, type PostContent } from "./types";
import { escapeHtml } from "./template";

export interface CardImage {
  name: string; // 文件名，如 01-cover.png
  dataUrl: string; // data:image/png;base64,...
}

/** 标签格式化为小红书正文里的形态：#AI #Claude #开源（带 #、空格分隔）。 */
export function formatTags(tags: string[]): string {
  return tags
    .map((t) => (t.startsWith("#") ? t : `#${t}`))
    .join(" ");
}

/** 正文 + 标签的组合粘贴形态：正文末尾接两个换行 + 标签。无标签时只返回正文。 */
export function bodyWithTags(body: string, tags: string[]): string {
  const tagStr = formatTags(tags);
  return tagStr ? `${body}\n\n${tagStr}` : body;
}

export interface Status {
  ok: boolean;
  text: string;
  errors: string[];
}

/** 校验状态条：复用 validatePost，给出字数/卡片数概览与错误列表。 */
export function statusLine(post: PostContent): Status {
  const errors = validatePost(post);
  const titleLen = [...(post.title ?? "")].length;
  const bodyLen = [...(post.body ?? "")].length;
  const cardCount = Array.isArray(post.cards) ? post.cards.length : 0;
  const mark = errors.length === 0 ? "✓" : "✗";
  const text = `标题 ${titleLen}/20 · 正文 ${bodyLen}/1000 · 卡片 ${cardCount} 张 ${mark}`;
  return { ok: errors.length === 0, text, errors };
}

/**
 * 把对象序列化为可安全内嵌进 <script> 的 JSON。
 * 将 < 转义成 <，避免正文含 </script> 时脚本逃逸；仍是合法 JSON，可被 JSON.parse 还原。
 */
export function embedJson(obj: unknown): string {
  return JSON.stringify(obj).replaceAll("<", "\\u003c");
}

export interface HandoffInput {
  post: PostContent;
  images: CardImage[];
  cardsDirAbs: string; // cards 目录绝对路径（手机 AirDrop 用）
  postDirForCmd: string; // 重渲染命令里的相对目录，如 posts/x/
}

/** 拼装自包含 handoff.html。所有交互内联，零外部依赖。 */
export function buildHandoffHtml(input: HandoffInput): string {
  const { post, images, cardsDirAbs, postDirForCmd } = input;
  const status = statusLine(post);
  const tagStr = formatTags(post.tags ?? []);

  const renderCmd = `bun scripts/render.ts ${postDirForCmd}`;
  const rewriteHint = "@redpress 把第N张卡片论点改得更口语（说清要改哪张、改成什么调性）";

  const cardsHtml = images
    .map(
      (img, i) => `
      <figure class="card">
        <img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" />
        <figcaption>
          <span class="card-name">${escapeHtml(img.name)}</span>
          <span class="card-actions">
            <a class="btn" href="${img.dataUrl}" download="${escapeHtml(img.name)}">下载 PNG</a>
            <button class="btn copy-img" data-idx="${i}">复制图片</button>
          </span>
        </figcaption>
      </figure>`
    )
    .join("");

  const errorsHtml = status.ok
    ? ""
    : `<ul class="errs">${status.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>交付页 · ${escapeHtml(post.title ?? "")}</title>
<style>
  :root {
    --bg: #faf9f7; --card: #ffffff; --ink: #2b2b2b; --muted: #8a857d;
    --line: #e8e4dd; --accent: #c0392b; --ok: #3a7d44; --err: #c0392b;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; background: var(--bg); color: var(--ink);
    font: 15px/1.7 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    padding: 32px 16px 80px;
  }
  main { max-width: 720px; margin: 0 auto; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: var(--muted); margin: 0 0 24px; font-size: 13px; }
  section { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 18px 20px; margin-bottom: 18px; }
  section > h2 { font-size: 13px; letter-spacing: .04em; color: var(--muted); margin: 0 0 14px; font-weight: 600; text-transform: uppercase; }
  .row { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 12px; }
  .row:last-child { margin-bottom: 0; }
  .label { flex: 0 0 64px; color: var(--muted); font-size: 13px; padding-top: 6px; }
  .val { flex: 1; min-width: 0; }
  .preview { white-space: pre-wrap; word-break: break-word; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; margin: 0; font-size: 14px; }
  .preview.oneline { padding: 6px 12px; }
  .cmd { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 13px; background: #2b2b2b; color: #f5f3ef; border-radius: 8px; padding: 10px 12px; word-break: break-all; }
  .btn { cursor: pointer; border: 1px solid var(--line); background: #fff; color: var(--ink); border-radius: 7px; padding: 5px 12px; font-size: 13px; text-decoration: none; display: inline-block; line-height: 1.5; }
  .btn:hover { border-color: var(--muted); }
  .btn.copied { background: var(--ok); color: #fff; border-color: var(--ok); }
  .stack { display: flex; flex-direction: column; gap: 6px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
  figure.card { margin: 0; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: var(--bg); }
  figure.card img { width: 100%; display: block; }
  figcaption { padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; }
  .card-name { font-size: 12px; color: var(--muted); word-break: break-all; }
  .card-actions { display: flex; gap: 6px; }
  .card-actions .btn { padding: 3px 8px; font-size: 12px; }
  .status { font-size: 13px; }
  .status.ok { color: var(--ok); }
  .status.bad { color: var(--err); }
  .errs { margin: 8px 0 0; padding-left: 20px; color: var(--err); font-size: 13px; }
  .path { font-family: ui-monospace, Menlo, monospace; font-size: 12px; color: var(--muted); word-break: break-all; }
  .hint { font-size: 12px; color: var(--muted); margin: 8px 0 0; }
</style>
</head>
<body>
<main>
  <h1>${escapeHtml(post.title ?? "")}</h1>
  <p class="sub">人工交付页 · 复制文字、保存图片，手动发到小红书</p>

  <section>
    <h2>① 重新生成</h2>
    <div class="row">
      <div class="label">重渲染</div>
      <div class="val stack">
        <div class="cmd">${escapeHtml(renderCmd)}</div>
        <div><button class="btn" data-copy-text="${escapeHtml(renderCmd)}">复制命令</button></div>
      </div>
    </div>
    <div class="row">
      <div class="label">改文案</div>
      <div class="val stack">
        <div class="cmd">${escapeHtml(rewriteHint)}</div>
        <div><button class="btn" data-copy-text="${escapeHtml(rewriteHint)}">复制提示词</button></div>
        <p class="hint">文案重写要回到 Claude（静态页变不出新文案）。复制后丢回对话，我改完重跑 handoff，刷新本页。</p>
      </div>
    </div>
  </section>

  <section>
    <h2>② 文字</h2>
    <div class="row">
      <div class="label">标题</div>
      <div class="val stack">
        <div class="preview oneline" id="v-title"></div>
        <div><button class="btn" data-copy="title">复制标题</button></div>
      </div>
    </div>
    <div class="row">
      <div class="label">正文</div>
      <div class="val stack">
        <pre class="preview" id="v-body"></pre>
        <div><button class="btn" data-copy="body">复制正文</button></div>
      </div>
    </div>
    <div class="row">
      <div class="label">标签</div>
      <div class="val stack">
        <div class="preview oneline">${escapeHtml(tagStr || "（无标签）")}</div>
        <div><button class="btn" data-copy="tags">复制标签</button></div>
      </div>
    </div>
    <div class="row">
      <div class="label">正文+标签</div>
      <div class="val stack">
        <pre class="preview" id="v-combo"></pre>
        <div><button class="btn" data-copy="combo">复制正文+标签</button></div>
      </div>
    </div>
  </section>

  <section>
    <h2>③ 图片</h2>
    <div class="row">
      <div class="label">目录</div>
      <div class="val stack">
        <div class="path">${escapeHtml(cardsDirAbs)}</div>
        <div><button class="btn" data-copy-text="${escapeHtml(cardsDirAbs)}">复制路径</button></div>
        <p class="hint">手机发：AirDrop 这个文件夹到手机。网页发：用每张图的「下载 / 复制图片」拖进上传框。</p>
      </div>
    </div>
    <div class="cards">${cardsHtml}</div>
  </section>

  <section>
    <h2>④ 校验</h2>
    <div class="status ${status.ok ? "ok" : "bad"}">${escapeHtml(status.text)}</div>
    ${errorsHtml}
  </section>
</main>

<script id="post-data" type="application/json">${embedJson(post)}</script>
<script>
(function () {
  var post = JSON.parse(document.getElementById("post-data").textContent);
  function formatTags(tags) {
    return (tags || []).map(function (t) { return t.charAt(0) === "#" ? t : "#" + t; }).join(" ");
  }
  var tagStr = formatTags(post.tags);
  var combo = tagStr ? post.body + "\\n\\n" + tagStr : post.body;
  var texts = { title: post.title || "", body: post.body || "", tags: tagStr, combo: combo };

  // 展示区填充（textContent 天然安全，无需手动转义）
  document.getElementById("v-title").textContent = texts.title;
  document.getElementById("v-body").textContent = texts.body;
  document.getElementById("v-combo").textContent = texts.combo;

  function flash(btn, label) {
    var old = btn.textContent;
    btn.textContent = label || "已复制 ✓";
    btn.classList.add("copied");
    setTimeout(function () { btn.textContent = old; btn.classList.remove("copied"); }, 1200);
  }
  function copyText(text, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { flash(btn); }, function () { fallback(text, btn); });
    } else { fallback(text, btn); }
  }
  function fallback(text, btn) {
    var ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); flash(btn); } catch (e) { flash(btn, "复制失败"); }
    document.body.removeChild(ta);
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () { copyText(texts[btn.dataset.copy], btn); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    btn.addEventListener("click", function () { copyText(btn.dataset.copyText, btn); });
  });

  // 复制图片到剪贴板：ClipboardItem 不支持则降级（隐藏按钮，留下载）
  var canCopyImg = !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
  document.querySelectorAll(".copy-img").forEach(function (btn) {
    if (!canCopyImg) { btn.style.display = "none"; return; }
    btn.addEventListener("click", function () {
      var img = btn.closest("figure.card").querySelector("img");
      fetch(img.src).then(function (r) { return r.blob(); }).then(function (blob) {
        return navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      }).then(function () { flash(btn); }, function () { flash(btn, "复制失败"); });
    });
  });
})();
</script>
</body>
</html>`;
}
