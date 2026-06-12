# redpress — 人工交付页（handoff page）设计

日期：2026-06-12
状态：已确认

## 背景与动机

redpress 当前链路：`post.json → render.ts → cards/*.png → MCP 自动发布`。其中真正"像机器人"、有风控敞口的动作是 MCP 用 go-rod 驱动浏览器点击发布；文案与渲染都是离线的、零风险。

本特性新增一个**并列的产出末端**——人工交付页：redpress 照样干完文案 + 渲染的重活，但最后"贴进去点发送"交给真人，把唯一的高危动作从自动换成人工，风控敞口归零。它不替代 MCP 自动发布，二者并列。

## 架构

```
post.json ──→ render.ts ──→ cards/*.png
                                 │
                                 ├─→ [现有] MCP 自动发布
                                 └─→ [新增] handoff.ts ──→ cards/handoff.html
```

- **独立脚本** `bun scripts/handoff.ts posts/<dir>/`：读 `post.json` + `cards/*.png`，吐 `handoff.html` 到同目录。
  - 独立而非塞进 render.ts：职责单一。render 只管出图，handoff 只管拼页。想一步到位 `render && handoff` 串起来。
- **产物**：单文件自包含 HTML，图片 base64 内联。好处：可整文件 AirDrop、移动位置不图裂；代价是文件略大（3-9 张图可接受）。
- **复用**：`validatePost`（`src/types.ts`）做校验状态条；可复用 `escapeHtml`（`src/template.ts`）。

## 使用场景

发布既可能在**手机小红书 App**，也可能在**网页版创作平台**，页面两条腿都照顾：
- 文字：一键复制（两端通用）。
- 图片：网页版走"下载 PNG / 复制图片到剪贴板"直接拖进上传框；手机走"显眼处给出 `cards/` 绝对路径"，用户自行 AirDrop 整个文件夹。页面不替用户传手机（那是 OS 的活）。

## 页面结构

单列、浅色 editorial 风格，纯前端零依赖（交互内联 `<script>`），从上到下四区：

### ① 重生成区
两个可一键复制的指令块，承接"重新生成"诉求。约束：文案重写必须回 Claude（静态页变不出新文案），所以这里给的是**指令**，复制后丢回终端/Claude，跑完刷新页面。
- ⟳ 重渲染卡片：`bun scripts/render.ts posts/<dir>/`
- ✎ 改文案（丢回 Claude）：示例提示词，如 `@redpress 把第N张卡片论点改得更口语`

### ② 文字区
- 标题：单复制
- 正文：多行预览 + 单复制
- 标签：输出成 `#AI #Claude #开源`（带 #、空格分隔）单复制
- 正文+标签 组合块：正文末尾接两个换行 + 标签，发布最常用的粘贴形态

### ③ 图片区
- 顶部显示 `cards/` 目录绝对路径 + 复制路径按钮（手机 AirDrop 用）
- 每张卡片：缩略图 + 下载 PNG + 复制图片

### ④ 校验状态条
复用 `validatePost`，显示标题/正文字数、卡片数，超限标红。

## 交互细节

- 复制文字：`navigator.clipboard.writeText`，复制后按钮短暂变"已复制 ✓"。
- 复制图片：Clipboard API 写 `image/png` blob；不支持的浏览器降级为只保留"下载 PNG"。
- 下载 PNG：data URL + `download` 属性。
- 所有图片以 base64 data URL 内联，页面自包含。

## 非目标（YAGNI）

- 不做本地服务 / 实时按钮触发重渲染（方案 B 已否，体验割裂、增常驻服务）。
- 不做"页面内直接改文案"（LLM 在 Claude 侧）。
- 不动 MCP 自动发布链路。

## 测试

- `handoff.ts` 的纯逻辑部分（HTML 拼装、标签格式化 `#x #y`、正文+标签组合、校验条文案）抽成可单测函数，`bun test` 覆盖。
- 端到端：`bun scripts/handoff.ts posts/fixture/` 生成 `handoff.html`，浏览器目检复制/下载/校验条。

## 文档

实现后更新 README（新增 handoff 产出说明）、CLAUDE.md 架构图（产出末端分叉）。
