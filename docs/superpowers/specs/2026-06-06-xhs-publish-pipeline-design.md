# redpress — 小红书内容发布 pipeline 设计

日期：2026-06-06
状态：已确认
项目名：**redpress**（红 + press，"小红书的发布印刷机"），计划开源，GitHub topics: `xiaohongshu` `rednote` `xhs` `claude-code` `mcp`

## 目标

把「草稿 → 文案优化 → 图片素材 → 发布到小红书」做成可重复的自动化流程。首个用例：发布一篇"AI 时代护城河在哪"的观点讨论帖。

## 调研结论（决定形态的依据）

发布层已有成熟开源方案，不自建：

| 项目 | Stars | 结论 |
|---|---|---|
| [xpzouying/xiaohongshu-mcp](https://github.com/xpzouying/xiaohongshu-mcp) | 14k⭐，持续更新 | **采用**。MCP 服务：扫码登录、发图文（本地图片绝对路径）、发视频、搜索、互动 |
| [autoclaw-cc/xiaohongshu-mcp-skills](https://github.com/autoclaw-cc/xiaohongshu-mcp-skills) | 224⭐ | 参考其 skill 写法，不直接依赖 |
| [dreammis/social-auto-upload](https://github.com/dreammis/social-auto-upload) | 12.3k⭐ | 不采用：多平台偏视频，对纯小红书图文过重 |
| 自建 Playwright 发布 | - | 不采用：重复造轮子，登录态/上传/风控细节别人已踩完 |

自建部分只做差异化的两段：**文案优化（个人风格）+ 文字卡片渲染**。

## 架构（三层）

```
┌─ 编排层: xhs-post skill（自建）
│    文案优化 guidelines + 流程编排，Claude 在对话里执行
├─ 渲染层: scripts/render.ts（自建）
│    post.json → HTML 卡片模板 → Playwright 截图 3:4 PNG
└─ 发布层: xiaohongshu-mcp（外部依赖）
     本地部署 + 扫码登录，提供 publish_content MCP 工具
```

## 目录结构

```
xiaohongshu/
├── .claude/skills/xhs-post/SKILL.md   # 流程编排 + 小红书文案风格 guidelines
├── templates/
│   ├── cover.html                     # 封面金句卡（大字 hook）
│   └── content.html                   # 内页观点卡（结构化论点）
├── scripts/render.ts                  # 读 post.json → 渲染截图 → cards/*.png
├── posts/<date>-<slug>/               # 每篇一个目录
│   ├── draft.md                       # 原始想法
│   ├── post.json                      # 优化后的结构化内容
│   └── cards/                         # 渲染产物 PNG
└── docs/
```

## post.json 契约（创意与执行的解耦点）

```jsonc
{
  "title": "string，≤20 字，小红书标题",
  "body": "string，正文，含 emoji 和换行节奏",
  "tags": ["string"],                 // 不含 # 号
  "cards": [
    { "type": "cover", "headline": "大字 hook", "sub": "副标题" },
    { "type": "content", "heading": "卡片标题", "points": ["论点行"] }
  ]
}
```

LLM 只产出这个 JSON；渲染和发布是确定性脚本，不含 LLM 调用。

## 数据流（一次发帖）

1. 用户给 draft → Claude 按 SKILL.md 的风格 guidelines 优化：3 个标题候选、正文、tags、卡片拆分 → 对话迭代 → 写入 `post.json`
2. `bun scripts/render.ts posts/<dir>/` → 生成封面 + N 张内页卡（1242×1656，3:4）
3. **确认门**：Claude 展示最终文案 + 卡片图，用户确认后才发布（替代"存草稿箱"——MCP 无草稿工具）
4. 调 xiaohongshu-mcp `publish_content`（title、content、本地图片绝对路径数组）

## 错误处理

- MCP 未登录 / cookie 过期 → 提示扫码重登，不自动重试发布
- 渲染完成后 Claude Read 检查 PNG（文字溢出、截断）再交用户确认
- 发布失败 → 内容全在本地文件，修复后重发，无丢失
- 标题超 20 字 / 正文超 1000 字（小红书上限）→ render.ts 校验并报错

## 技术选型

- TypeScript + Bun 运行 render.ts（强类型，零编译配置）
- Playwright 仅用于截图渲染（发布交给 MCP）
- xiaohongshu-mcp 以本地 binary 或 Docker 方式部署，MCP 配置进项目 `.mcp.json`

## 测试策略

探索性项目，按"先实现后补"：render.ts 用一个 fixture post.json 跑通，人工目检 PNG；发布链路用首篇真实帖子验证。

## 实施顺序

1. 部署 xiaohongshu-mcp + 扫码登录 + 配置 .mcp.json
2. templates/ + scripts/render.ts，用 fixture 验证出图
3. .claude/skills/xhs-post/SKILL.md（流程 + 文案风格 guidelines）
4. 首个用例："AI 时代护城河"帖子全流程发出

## 非目标（YAGNI）

- 定时发布 / 多账号 / 数据分析回流（以后再说）
- AI 生图（HTML 文字卡足够，第一版不做）
- 视频笔记
