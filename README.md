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
└─ 发布层: xiaohongshu-mcp（外部）
     本地部署 + 扫码登录，提供 publish_content MCP 工具
```

LLM 只产出结构化的 post.json；渲染和发布是确定性脚本——创意环节和执行环节解耦。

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
└─ Publishing: xiaohongshu-mcp (external)
     Local deployment + QR-code login, provides the publish_content MCP tool
```

The LLM only produces structured post.json; rendering and publishing are deterministic scripts — creative work and execution are decoupled.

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
