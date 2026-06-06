import { describe, expect, test } from "bun:test";
import { validatePost, type PostContent } from "./types";

const valid: PostContent = {
  title: "AI 时代护城河在哪",
  body: "正文内容",
  tags: ["AI", "创业"],
  cards: [
    { type: "cover", headline: "护城河在哪？", sub: "AI 时代的灵魂拷问" },
    { type: "content", heading: "数据壁垒", points: ["垂类数据", "平台数据"] },
  ],
};

describe("validatePost", () => {
  test("合法内容无错误", () => {
    expect(validatePost(valid)).toEqual([]);
  });
  test("标题超 20 字报错", () => {
    const errors = validatePost({ ...valid, title: "一".repeat(21) });
    expect(errors.some((e) => e.includes("标题"))).toBe(true);
  });
  test("正文超 1000 字报错", () => {
    const errors = validatePost({ ...valid, body: "字".repeat(1001) });
    expect(errors.some((e) => e.includes("正文"))).toBe(true);
  });
  test("无卡片报错", () => {
    const errors = validatePost({ ...valid, cards: [] });
    expect(errors.some((e) => e.includes("卡片"))).toBe(true);
  });
  test("首卡必须是 cover", () => {
    const errors = validatePost({
      ...valid,
      cards: [{ type: "content", heading: "h", points: ["p"] }],
    });
    expect(errors.some((e) => e.includes("cover"))).toBe(true);
  });
  test("tags 带 # 号报错", () => {
    const errors = validatePost({ ...valid, tags: ["#AI"] });
    expect(errors.some((e) => e.includes("#"))).toBe(true);
  });

  // T1：结构护卫测试
  test("空对象不抛异常，返回错误列表", () => {
    expect(() => validatePost({} as PostContent)).not.toThrow();
    const errors = validatePost({} as PostContent);
    expect(errors.length).toBeGreaterThan(0);
  });

  test("缺少 cards 字段返回含 'cards' 的错误", () => {
    const { cards: _cards, ...noCards } = valid;
    const errors = validatePost(noCards as PostContent);
    expect(errors.some((e) => e.includes("cards"))).toBe(true);
  });

  test("缺少 title 字段返回含 'title' 的错误", () => {
    const { title: _title, ...noTitle } = valid;
    const errors = validatePost(noTitle as PostContent);
    expect(errors.some((e) => e.includes("title"))).toBe(true);
  });

  test("缺少 body 字段返回含 'body' 的错误", () => {
    const { body: _body, ...noBody } = valid;
    const errors = validatePost(noBody as PostContent);
    expect(errors.some((e) => e.includes("body"))).toBe(true);
  });

  test("缺少 tags 字段返回含 'tags' 的错误", () => {
    const { tags: _tags, ...noTags } = valid;
    const errors = validatePost(noTags as PostContent);
    expect(errors.some((e) => e.includes("tags"))).toBe(true);
  });
});
