import { test, expect, describe } from "bun:test";
import {
  formatTags,
  bodyWithTags,
  statusLine,
  embedJson,
  buildHandoffHtml,
  type CardImage,
} from "./handoff";
import type { PostContent } from "./types";

describe("formatTags", () => {
  test("加 # 前缀、空格分隔", () => {
    expect(formatTags(["AI", "Claude", "开源"])).toBe("#AI #Claude #开源");
  });

  test("空数组返回空串", () => {
    expect(formatTags([])).toBe("");
  });

  test("已带 # 不重复加", () => {
    expect(formatTags(["#AI", "Claude"])).toBe("#AI #Claude");
  });
});

describe("bodyWithTags", () => {
  test("正文末尾接两个换行 + 标签", () => {
    expect(bodyWithTags("正文内容", ["AI", "开源"])).toBe("正文内容\n\n#AI #开源");
  });

  test("无标签时只返回正文", () => {
    expect(bodyWithTags("正文内容", [])).toBe("正文内容");
  });
});

describe("statusLine", () => {
  test("合法 post 显示字数与卡片数、标 ok", () => {
    const post: PostContent = {
      title: "标题",
      body: "正文",
      tags: ["AI"],
      cards: [{ type: "cover", headline: "h", sub: "s" }],
    };
    const s = statusLine(post);
    expect(s.ok).toBe(true);
    expect(s.text).toContain("标题 2/20");
    expect(s.text).toContain("正文 2/1000");
    expect(s.text).toContain("卡片 1");
  });

  test("超限时 ok=false 且带错误", () => {
    const post: PostContent = {
      title: "x".repeat(30),
      body: "正文",
      tags: [],
      cards: [{ type: "cover", headline: "h", sub: "s" }],
    };
    const s = statusLine(post);
    expect(s.ok).toBe(false);
    expect(s.errors.length).toBeGreaterThan(0);
  });
});

describe("embedJson", () => {
  test("转义 < 防止 </script> 脚本逃逸", () => {
    const out = embedJson({ a: "x</script>y" });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c");
  });

  test("仍是合法 JSON（\\u003c 可被 JSON.parse 还原）", () => {
    const out = embedJson({ a: "x</script>y" });
    expect(JSON.parse(out)).toEqual({ a: "x</script>y" });
  });
});

describe("buildHandoffHtml", () => {
  const post: PostContent = {
    title: "护城河这事",
    body: "正文带 <符号> 和\n换行",
    tags: ["AI", "Claude"],
    cards: [
      { type: "cover", headline: "封面", sub: "副标题" },
      { type: "content", heading: "卡2", points: ["论点一"] },
    ],
  };
  const images: CardImage[] = [
    { name: "01-cover.png", dataUrl: "data:image/png;base64,AAA" },
    { name: "02-content.png", dataUrl: "data:image/png;base64,BBB" },
  ];
  const html = buildHandoffHtml({
    post,
    images,
    cardsDirAbs: "/abs/posts/x/cards",
    postDirForCmd: "posts/x/",
  });

  test("是完整 HTML 文档", () => {
    expect(html).toStartWith("<!DOCTYPE html>");
    expect(html).toContain("</html>");
  });

  test("展示标题（转义）", () => {
    expect(html).toContain("护城河这事");
  });

  test("正文经数据岛安全注入，不出现裸 <符号 标签", () => {
    // 正文由 JS textContent 填充；数据岛里 < 已转义为 \\u003c，无脚本逃逸
    expect(html).not.toContain("<符号");
    expect(html).toContain("\\u003c符号");
  });

  test("内联服务端预算好的可复制文本（JSON 数据岛）", () => {
    const expected = {
      title: post.title,
      body: post.body,
      tags: formatTags(post.tags),
      combo: bodyWithTags(post.body, post.tags),
    };
    expect(html).toContain(embedJson(expected));
  });

  test("含重渲染命令与 post 目录", () => {
    expect(html).toContain("bun scripts/render.ts posts/x/");
  });

  test("内联每张图的 data URL", () => {
    expect(html).toContain("data:image/png;base64,AAA");
    expect(html).toContain("data:image/png;base64,BBB");
  });

  test("显示 cards 绝对路径", () => {
    expect(html).toContain("/abs/posts/x/cards");
  });

  test("含标签字符串", () => {
    expect(html).toContain("#AI #Claude");
  });
});
