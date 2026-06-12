// 用法: bun scripts/handoff.ts posts/<dir>/
// 读 <dir>/post.json + <dir>/cards/*.png，拼一个自包含的人工交付页 <dir>/cards/handoff.html
import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { validatePost, type PostContent } from "../src/types";
import { buildHandoffHtml, type CardImage } from "../src/handoff";

async function loadCardImages(cardsDir: string): Promise<CardImage[]> {
  let files: string[];
  try {
    files = await readdir(cardsDir);
  } catch {
    return [];
  }
  const pngs = files.filter((f) => f.endsWith(".png")).sort();
  const images: CardImage[] = [];
  for (const name of pngs) {
    const buf = await Bun.file(join(cardsDir, name)).arrayBuffer();
    const b64 = Buffer.from(buf).toString("base64");
    images.push({ name, dataUrl: `data:image/png;base64,${b64}` });
  }
  return images;
}

async function main(): Promise<void> {
  const dirArg = process.argv[2];
  if (!dirArg) {
    console.error("用法: bun scripts/handoff.ts posts/<dir>/");
    process.exit(1);
  }
  const postDir = resolve(dirArg);

  let post: PostContent;
  try {
    post = await Bun.file(join(postDir, "post.json")).json();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`读取/解析 post.json 失败: ${msg}`);
    process.exit(1);
  }

  // 不阻塞出页：校验失败也生成页面，让校验状态条把问题显示出来，便于一眼看到再回去改
  const errors = validatePost(post);
  if (errors.length > 0) {
    console.warn("⚠ post.json 校验有问题（页面会标红显示）:");
    for (const e of errors) console.warn(`  - ${e}`);
  }

  const cardsDir = join(postDir, "cards");
  const images = await loadCardImages(cardsDir);
  if (images.length === 0) {
    console.warn(`⚠ ${cardsDir} 下没有 PNG，先跑 bun scripts/render.ts ${dirArg} 出图`);
  }

  // 命令里用用户传入的相对目录，复制到终端能直接跑
  const postDirForCmd = dirArg.endsWith("/") ? dirArg : `${dirArg}/`;
  const html = buildHandoffHtml({ post, images, cardsDirAbs: cardsDir, postDirForCmd });

  const outFile = join(cardsDir, "handoff.html");
  await Bun.write(outFile, html);
  console.log(`交付页已生成: ${outFile}`);
  console.log(`  在浏览器打开: file://${outFile}`);
}

await main();
