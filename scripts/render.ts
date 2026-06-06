// 用法: bun scripts/render.ts posts/<dir>/
// 读 <dir>/post.json，校验，渲染卡片到 <dir>/cards/NN-<type>.png（1242×1656）
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { validatePost, type Card, type PostContent } from "../src/types";
import { fillTemplate, escapeHtml } from "../src/template";

const WIDTH = 1242;
const HEIGHT = 1656;

async function loadTemplate(name: "cover" | "content"): Promise<string> {
  return Bun.file(join(import.meta.dir, "..", "templates", `${name}.html`)).text();
}

async function cardToHtml(card: Card): Promise<string> {
  if (card.type === "cover") {
    const tpl = await loadTemplate("cover");
    return fillTemplate(tpl, {
      HEADLINE: escapeHtml(card.headline),
      SUB: escapeHtml(card.sub),
    });
  }
  const tpl = await loadTemplate("content");
  const points = card.points.map((p) => `<li>${escapeHtml(p)}</li>`).join("");
  return fillTemplate(tpl, {
    HEADING: escapeHtml(card.heading),
    POINTS: points,
  });
}

async function main(): Promise<void> {
  const dirArg = process.argv[2];
  if (!dirArg) {
    console.error("用法: bun scripts/render.ts posts/<dir>/");
    process.exit(1);
  }
  const postDir = resolve(dirArg);

  // C2：包 try/catch，友好错误后 exit 1
  let post: PostContent;
  try {
    post = await Bun.file(join(postDir, "post.json")).json();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`读取/解析 post.json 失败: ${msg}`);
    process.exit(1);
  }

  const errors = validatePost(post);
  if (errors.length > 0) {
    console.error("post.json 校验失败:");
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const cardsDir = join(postDir, "cards");
  await mkdir(cardsDir, { recursive: true });

  // I1：try/finally 确保 browser 一定被关闭
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    const outputs: string[] = [];
    for (const [i, card] of post.cards.entries()) {
      await page.setContent(await cardToHtml(card), { waitUntil: "networkidle" });
      const file = join(cardsDir, `${String(i + 1).padStart(2, "0")}-${card.type}.png`);
      await page.screenshot({ path: file });
      outputs.push(file);
    }
    console.log(`渲染完成 ${outputs.length} 张卡片:`);
    for (const f of outputs) console.log(`  ${f}`);
  } finally {
    await browser.close();
  }
}

await main();
