import { describe, expect, test } from "bun:test";
import { fillTemplate, escapeHtml } from "./template";

describe("fillTemplate", () => {
  test("基础替换", () => {
    expect(fillTemplate("Hello {{NAME}}", { NAME: "World" })).toBe("Hello World");
  });

  test("值含 $& 不被特殊解释", () => {
    expect(fillTemplate("价格: {{PRICE}}", { PRICE: "$&100" })).toBe("价格: $&100");
  });

  test("值含 $1 不被特殊解释", () => {
    expect(fillTemplate("ref: {{VAL}}", { VAL: "$1match" })).toBe("ref: $1match");
  });

  test("值含 $$ 不被特殊解释", () => {
    expect(fillTemplate("cost: {{VAL}}", { VAL: "$$50" })).toBe("cost: $$50");
  });

  test("多个占位符", () => {
    expect(fillTemplate("{{A}} + {{B}}", { A: "foo", B: "bar" })).toBe("foo + bar");
  });

  test("值含 HTML 特殊字符（已转义后原样插入）", () => {
    const escaped = "&lt;b&gt;";
    expect(fillTemplate("{{CONTENT}}", { CONTENT: escaped })).toBe("&lt;b&gt;");
  });
});

describe("escapeHtml", () => {
  test("转义 &、<、>、\"", () => {
    expect(escapeHtml('a & <b> "c"')).toBe("a &amp; &lt;b&gt; &quot;c&quot;");
  });

  test("无特殊字符原样返回", () => {
    expect(escapeHtml("hello")).toBe("hello");
  });
});
