export interface CoverCard {
  type: "cover";
  headline: string; // 大字 hook，建议 ≤ 12 字
  sub: string; // 副标题
}

export interface ContentCard {
  type: "content";
  heading: string; // 卡片标题
  points: string[]; // 论点行
}

export type Card = CoverCard | ContentCard;

export interface PostContent {
  title: string; // 小红书标题，≤ 20 字
  body: string; // 正文，≤ 1000 字，含 emoji 和换行
  tags: string[]; // 不含 # 号
  cards: Card[]; // 首张必须是 cover
}

/** 小红书平台硬限制 + 本项目契约校验，返回错误列表（空数组 = 合法） */
export function validatePost(post: PostContent): string[] {
  const errors: string[] = [];

  // 结构护卫：字段缺失或类型错误时提前报错，避免内部 TypeError
  if (typeof post.title !== "string") {
    errors.push("缺少必填字段: title");
  }
  if (typeof post.body !== "string") {
    errors.push("缺少必填字段: body");
  }
  if (!Array.isArray(post.tags)) {
    errors.push("缺少必填字段: tags");
  }
  if (!Array.isArray(post.cards)) {
    errors.push("缺少必填字段: cards");
  }
  if (errors.length > 0) return errors;

  const titleLen = [...post.title].length;
  const bodyLen = [...post.body].length;

  if (titleLen === 0 || titleLen > 20) {
    errors.push(`标题需 1-20 字，当前 ${titleLen} 字`);
  }
  if (bodyLen === 0 || bodyLen > 1000) {
    errors.push(`正文需 1-1000 字，当前 ${bodyLen} 字`);
  }
  if (post.cards.length === 0) {
    errors.push("至少需要 1 张卡片");
  } else if (post.cards[0]?.type !== "cover") {
    errors.push("第一张卡片必须是 cover 类型");
  }
  for (const tag of post.tags) {
    if (tag.startsWith("#")) {
      errors.push(`tag 不要带 # 号: ${tag}`);
    }
  }
  return errors;
}
