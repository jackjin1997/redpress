/**
 * 将模板字符串中的 {{KEY}} 占位符替换为对应值。
 * 使用函数形式的替换，避免 $& / $1 / $$ 等特殊序列被 JS 解释。
 */
export function fillTemplate(tpl: string, vars: Record<string, string>): string {
  let result = tpl;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(`{{${key}}}`, () => value);
  }
  return result;
}

export function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
