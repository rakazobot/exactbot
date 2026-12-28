// The native client uses the English source text. Only the product draft templates use this tag.
export function t(parts: TemplateStringsArray, ...values: string[]) {
  return parts.reduce((text, part, i) => text + (i ? values[i - 1] : "") + part, "");
}
