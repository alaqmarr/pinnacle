const DIRTY_ARTIFACT_REGEX =
  /class=|#html-body|data-pb-|\{[a-z-]+:|<\/?[a-z][^>]*>?|&nbsp;/i;

/**
 * Strips scraped PageBuilder CSS rules, truncated HTML attributes/tags,
 * and common HTML entities from imported product/variant strings.
 */
export function sanitizeCatalogText(raw?: string | null): string {
  if (!raw || typeof raw !== "string") return "";

  let s = raw;

  // 1. Remove leaked attribute prefix e.g. `class="category-description">`
  s = s.replace(/^\s*class="[^"]*">\s*/i, "");

  // 2. Remove complete `#html-body ... { ... }` rules
  s = s.replace(/#html-body[^{}]*\{[^}]*\}/gi, " ");

  // 3. Remove truncated trailing `#html-body ...` blocks
  s = s.replace(/#html-body[\s\S]*$/gi, " ");

  // 4. Remove complete HTML tags and truncated trailing `<tag...` or `</s...` fragments
  s = s.replace(/<[^>]+>/g, " ");
  s = s.replace(/<\/?[a-z][^\n]*$/gi, " ");

  // 5. Decode common HTML entities
  s = s
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

  // 6. Normalize whitespace and stray unmatched braces from truncated rules
  s = s.replace(/\{\s*\}/g, " ").replace(/\s+/g, " ").trim();

  return s;
}

export function hasScrapedArtifacts(raw?: string | null): boolean {
  if (!raw || typeof raw !== "string") return false;
  return DIRTY_ARTIFACT_REGEX.test(raw);
}
