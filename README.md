# redpress

**[中文](#中文) | [English](#english)**

---

## 中文

小红书的发布印刷机——草稿进，成品图文帖出。

在 Claude Code 里说一句「发小红书：<草稿>」，自动完成：文案优化（改写力度你说了算）→ 文字卡片渲染 → 人工确认 → 发布。

### 架构

```
┌─ 编排层: xhs-post skill（自建）
│    改写力度选择 + 文案优化 guidelines + 流程编排，Claude 在对话里执行
├─ 渲染层: scripts/render.ts（自建）
│    post.json → HTML 卡片模板 → Playwright 截图 3:4 PNG
└─ 发布层（两个并列产出末端）
     ├─ 自动: xiaohongshu-mcp（外部）本地部署 + 扫码登录，publish_content
     └─ 人工: scripts/handoff.ts（自建）拼一张交付页，文字一键复制、图片下载，手动发
```

LLM 只产出结构化的 post.json；渲染和发布是确定性脚本——创意环节和执行环节解耦。

发布有两条腿：**自动**（MCP 驱动浏览器发，省事）和**人工交付页**（生成一张本地 HTML，文字一键复制、卡片图下载/复制，你自己贴进小红书发）。自动发布是唯一有风控敞口的环节；想稳就走人工交付页，redpress 照样干完文案 + 渲染的重活，只有最后"点发送"交给你。

### Quick Start

**① 部署 xiaohongshu-mcp + 扫码登录**

从 [xiaohongshu-mcp Releases](https://github.com/xpzouying/xiaohongshu-mcp/releases) 下载对应平台的 tar.gz，解压到 `vendor/`，然后：

```bash
./vendor/xiaohongshu-login-darwin-arm64   # 扫码登录
./vendor/xiaohongshu-mcp-darwin-arm64 &   # 后台启动 MCP 服务（:18060）
```

**② 安装依赖**

```bash
bun install && bunx playwright install chromium
```

**③ 注册 MCP 工具到 Claude Code**

```bash
claude mcp add --transport http xiaohongshu-mcp http://localhost:18060/mcp
```

**④ 发帖**

在 Claude Code 对话中说：

```
发小红书：<你的草稿>
```

Claude 会先问你**改写力度**（L0 原样 → L4 发散），然后：文案优化 → 卡片渲染 → 确认 → 发布。

### 人工交付页（避开自动发布的风控）

不想让脚本驱动浏览器发帖？渲染出卡片后，生成一张本地交付页：

```bash
bun scripts/render.ts posts/<dir>/    # 先出卡片图
bun scripts/handoff.ts posts/<dir>/   # 再拼交付页
```

产物是 `posts/<dir>/cards/handoff.html`——单文件自包含（图片 base64 内联），浏览器打开即用：

- **重新生成**：可一键复制的重渲染命令 / 改文案提示词（改文案会回到 Claude）
- **文字**：标题 / 正文 / 标签（`#标签` 形态）/ 正文+标签组合，逐个一键复制
- **图片**：每张卡片可下载 PNG 或复制到剪贴板（网页版拖进上传框）；顶部给出 `cards/` 绝对路径（手机版 AirDrop 整个文件夹）
- **校验**：标题/正文字数、卡片数实时显示，超限标红

文字和渲染 redpress 全包了，唯一的手动动作是你自己贴进小红书点发送——零风控敞口。

### post.json 契约

渲染脚本消费 `posts/<dir>/post.json`，结构对应 `src/types.ts` 的 `PostContent`：

```json
{
  "title": "用 AI 工具发小红书，效率提升 3 倍",
  "body": "最近用 redpress 发帖，整个流程顺多了 🚀\n\n从草稿到成品不超过 10 分钟...",
  "tags": ["AI工具", "效率提升", "小红书运营", "内容创作"],
  "cards": [
    {
      "type": "cover",
      "headline": "AI 帮你发小红书",
      "sub": "草稿进，成品帖出"
    },
    {
      "type": "content",
      "heading": "为什么要用 AI 辅助发帖",
      "points": [
        "文案优化：标题钩子 + 正文结构自动生成",
        "卡片渲染：统一视觉风格，无需 Canva",
        "一键发布：不用开浏览器手动上传"
      ]
    }
  ]
}
```

| 字段 | 类型 | 约束 |
|------|------|------|
| `title` | string | ≤ 20 字 |
| `body` | string | ≤ 1000 字 |
| `tags` | string[] | 不含 `#` 号，建议 3-6 个 |
| `cards[0]` | CoverCard | 必须是 `cover` 类型 |
| `cards[n]` | ContentCard | `points` 每条 ≤ 40 字 |

### 平台限制

| 项目 | 限制 |
|------|------|
| 标题 | ≤ 20 字 |
| 正文 | ≤ 1000 字 |
| 卡片图片比例 | 3:4（竖版） |

### 致谢与声明

- 发布能力由 [xiaohongshu-mcp](https://github.com/xpzouying/xiaohongshu-mcp) 提供，感谢 @xpzouying 的开源工作。
- 本项目仅供学习和个人使用，请遵守小红书平台服务协议和相关规则，不得用于违规操作。

---

## English

A publishing press for Xiaohongshu (RedNote) — draft in, polished image-text post out.

Say "post to xiaohongshu: \<your draft\>" in Claude Code, and it handles everything: copy refinement (you control the rewrite intensity) → text-card rendering → human confirmation → publishing.

### Architecture

```
┌─ Orchestration: xhs-post skill (this repo)
│    Rewrite-intensity dial + copywriting guidelines + workflow, executed by Claude in conversation
├─ Rendering: scripts/render.ts (this repo)
│    post.json → HTML card templates → Playwright screenshots, 3:4 PNG
└─ Publishing (two parallel output ends)
     ├─ Automatic: xiaohongshu-mcp (external) — local deploy + QR login, publish_content
     └─ Manual: scripts/handoff.ts (this repo) — a handoff page; copy text, save images, post by hand
```

The LLM only produces structured post.json; rendering and publishing are deterministic scripts — creative work and execution are decoupled.

Publishing has two legs: **automatic** (MCP drives the browser — hands-off) and a **manual handoff page** (a local HTML with one-click text copy and card-image download, which you paste into Xiaohongshu yourself). Automatic publishing is the only step with anti-bot exposure; for safety use the handoff page — redpress still does all the copy + rendering work, only the final "send" is yours.

### Quick Start

**① Deploy xiaohongshu-mcp and log in**

Download the tar.gz for your platform from [xiaohongshu-mcp Releases](https://github.com/xpzouying/xiaohongshu-mcp/releases), extract into `vendor/`, then:

```bash
./vendor/xiaohongshu-login-darwin-arm64   # log in by scanning the QR code
./vendor/xiaohongshu-mcp-darwin-arm64 &   # start the MCP service in background (:18060)
```

**② Install dependencies**

```bash
bun install && bunx playwright install chromium
```

**③ Register the MCP server with Claude Code**

```bash
claude mcp add --transport http xiaohongshu-mcp http://localhost:18060/mcp
```

**④ Publish**

In a Claude Code conversation, say:

```
发小红书：<your draft>
```

Claude first asks for the **rewrite intensity** (L0 verbatim → L4 expansive), then runs: copy refinement → card rendering → confirmation → publish.

### Manual handoff page (skip the auto-publish anti-bot exposure)

Don't want a script driving the browser? After rendering cards, build a local handoff page:

```bash
bun scripts/render.ts posts/<dir>/    # render the cards first
bun scripts/handoff.ts posts/<dir>/   # then assemble the handoff page
```

The output is `posts/<dir>/cards/handoff.html` — a single self-contained file (images inlined as base64), ready in the browser:

- **Regenerate**: one-click-copy re-render command / copy-rewrite prompt (rewriting copy goes back to Claude)
- **Text**: title / body / tags (as `#tag`) / body+tags combo, each one-click copy
- **Images**: download each card PNG or copy it to the clipboard (drag into the web uploader); the `cards/` absolute path is shown up top (AirDrop the folder for mobile)
- **Validation**: live title/body char counts and card count, over-limit shown in red

redpress handles all the text and rendering; the only manual action is you pasting into Xiaohongshu and hitting send — zero anti-bot exposure.

### The post.json contract

The renderer consumes `posts/<dir>/post.json`, matching `PostContent` in `src/types.ts` (see the Chinese section above for a full example):

| Field | Type | Constraint |
|------|------|------|
| `title` | string | ≤ 20 chars |
| `body` | string | ≤ 1000 chars |
| `tags` | string[] | no `#` prefix, 3-6 recommended |
| `cards[0]` | CoverCard | must be of type `cover` |
| `cards[n]` | ContentCard | each point ≤ 40 chars |

### Platform limits

| Item | Limit |
|------|------|
| Title | ≤ 20 characters |
| Body | ≤ 1000 characters |
| Card aspect ratio | 3:4 (portrait) |

### Credits & Disclaimer

- Publishing is powered by [xiaohongshu-mcp](https://github.com/xpzouying/xiaohongshu-mcp) — thanks to @xpzouying for the open-source work.
- For learning and personal use only. Please comply with Xiaohongshu's terms of service; do not use for policy-violating operations.

---

## License

MIT
