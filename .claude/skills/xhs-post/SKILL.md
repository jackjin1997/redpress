---
name: xhs-post
description: 发布小红书图文帖全流程：草稿 → 文案优化 → 卡片渲染 → 确认 → 发布。当用户说"发小红书"、"发个帖"、"xhs post"或给出想发布的内容草稿时触发。
---

# xhs-post：小红书图文发布流程

## 前置条件

- xiaohongshu-mcp 服务运行中（`curl -s http://localhost:18060/mcp` 可达；
  没跑则提示：`./vendor/xiaohongshu-mcp-darwin-arm64` 后台启动）
- 用 MCP 工具 `check_login_status` 确认已登录；未登录提示用户跑
  `./vendor/xiaohongshu-login-darwin-arm64` 扫码

## 流程

1. **建帖子目录**：`lab/posts/YYYY-MM-DD-<slug>/`（lab/ 是嵌套的私有 repo，
   真实帖子不进公开仓库；lab/ 不存在时提示 clone jackjin1997/redpress-lab），
   把用户草稿存为 `draft.md`
2. **问改写力度（必须，AskUserQuestion）**——不要自作主张选力度：
   - **L0 原样**：一字不动，只做卡片拆分和排版
   - **L1 微调**：只修错别字、语病、标点，不动表达
   - **L2 润色**：保留语义和关键原句（用户的金句不许改没），调整结构和
     小红书体节奏 ← 推荐默认
   - **L3 重写**：保留核心观点，大刀阔斧重组表达
   - **L4 发散**：以草稿为种子，扩展新角度新内容
3. **文案优化**（按选定力度 + 下方 guidelines）：**先读 `lab/notes/` 里的
   经验笔记（账号基线覆盖通用默认）**，然后给用户 3 个标题候选 + 优化后正文
   + tags + 卡片拆分方案，对话迭代到用户满意
4. **写 post.json**（契约见 `src/types.ts`，标题 ≤20 字、正文 ≤1000 字、
   tags 不带 #、首卡必须 cover）
5. **渲染**：`bun scripts/render.ts lab/posts/<dir>/`，然后 Read 每张 PNG 检查
   文字溢出/截断，有问题改 post.json 重渲染
6. **确认门（必须）**：向用户展示最终标题、正文、tags 和所有卡片图，
   明确询问"确认发布？"——用户未明确同意前绝不调发布工具
7. **发布**：调 MCP 工具 `publish_content`，参数 title、content（纯正文，
   **不要**拼接 # 标签）、tags（字符串数组，不带 # 号，MCP 自动处理）、
   images（cards/*.png 的绝对路径数组，cover 在第一位）
8. **收尾**：把发布结果（成功/失败、时间）追加到该帖目录 `draft.md` 末尾；
   迭代中的文风反馈沉淀到 `lab/notes/`；在 lab/ 内 commit + push

## 数据追踪（用户说"追踪一下数据"时）

```bash
bun lab/scripts/track.ts lab/posts/<dir>/
```

按标题搜索精确匹配 → 互动快照（赞/藏/评/转）append 到
`lab/metrics/<slug>.jsonl`。展示本次数据和与上次快照的增量；
明显的规律（某类标题涨得快等）提议写进 `lab/notes/`。

## 文案风格 guidelines

- **标题**：≤20 字，有钩子——疑问句/反差/数字皆可，避免标题党到失真
- **正文结构**：开头 1-2 句抛问题或亮观点 → 中间分点展开（每段 2-3 行，
  段间空行）→ 结尾抛互动问题引导评论
- **emoji**：节制使用，段首或关键词后，全文 5-10 个，不要每句都加
- **语气**：第一人称、聊天感、有真实观点和立场；观点讨论帖要"留口子"——
  自己的判断 + 承认不确定性，引导大家来辩
- **tags**：3-6 个，混合大流量词（如 AI、创业）和精准垂类词
- **卡片拆分**：cover 放最有张力的一句话（≤12 字最佳）；每张 content 卡
  一个主题，points 3-6 条、每条 ≤40 字

## 风控注意

- 同一账号别在其他网页端登录（会踢掉 MCP 登录态）
- 发布失败先 `check_login_status`，cookie 过期就重新扫码，不要盲目重试
- 内容避免违禁词、引流信息（微信号等）
