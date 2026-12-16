/**
 * Presentation-layer typographic helpers.
 *
 * The character-level refinements (curly quotes, apostrophes, en/em dashes,
 * prime marks, non-breaking spaces) are baked directly into the source copy so
 * that titles, meta descriptions, and JSON-LD all carry correct punctuation.
 *
 * Small caps, by contrast, must NOT live in the data — a `<span>` would leak
 * into `<title>`, schema, and aria-labels. So acronym small-capping happens
 * here, at render time, and is only applied to visible text nodes via <Caps>.
 */

export const NBSP = " "; // non-breaking space
export const THINSP = " "; // thin space
export const NNBSP = " "; // narrow no-break space

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"]/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

/**
 * Acronyms we deliberately leave at full height even though they are 2+ caps:
 * roman numerals, single-letter grades, and directions read fine as caps and
 * small-capping them would look fussy. Extend as needed.
 */
// Keep in sync with SKIP in rehype-smallcaps.ts (the markdown-side twin).
const SMALLCAPS_SKIP = new Set<string>(["OK", "TV", "ID", "A", "I"]);

/**
 * Wrap runs of two-or-more capital letters (an acronym such as LTL, FTL, RGN,
 * HVAC, POD) in <span class="sc"> so the font renders them as small caps.
 *
 * - A trailing lowercase plural "s" (GMs, DCs) is kept OUTSIDE the small-cap
 *   span so only the acronym is affected.
 * - Input is treated as PLAIN TEXT and HTML-escaped first; the only markup in
 *   the result is the wrapping spans. Safe for use with set:html.
 */
export function smallCapsAcronyms(input: string): string {
  const escaped = escapeHtml(input);
  return escaped.replace(/\b([A-Z][A-Z0-9]*[A-Z])(s\b)?/g, (match, acro: string, plural: string | undefined) => {
    if (SMALLCAPS_SKIP.has(acro)) return match;
    return `<span class="sc">${acro}</span>${plural ?? ""}`;
  });
}

/**
 * Render a short inline-Markdown string (bold, italic, links — the toolbar the
 * CloudCannon editor offers on those inputs) to HTML for use inside an
 * existing block element, with acronyms small-capped. Line breaks collapse
 * to spaces; there is no paragraph or block syntax. Safe for set:html: text is
 * escaped first, link URLs are escaped and never small-capped, and a link
 * whose URL isn't http(s), mailto, tel or site-relative keeps only its text.
 */
export function inlineMarkdown(input: string): string {
  const source = input.replace(/\s*\n\s*/g, " ").trim();
  const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let html = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = LINK.exec(source)) !== null) {
    html += inlineEmphasis(source.slice(last, m.index));
    const href = m[2] ?? "";
    html += isSafeHref(href)
      ? `<a href="${escapeHtml(href)}">${inlineEmphasis(m[1] ?? "")}</a>`
      : inlineEmphasis(m[1] ?? "");
    last = m.index + m[0].length;
  }
  return html + inlineEmphasis(source.slice(last));
}

/**
 * Link targets an editor may set: http(s), mailto, tel, and site-relative
 * (`/path`, `#anchor`) URLs. Anything else — `javascript:`, `data:`,
 * `vbscript:`, protocol-relative `//host` or `/\host` — renders as plain text instead.
 */
function isSafeHref(href: string): boolean {
  if (/^(https?:|mailto:|tel:)/i.test(href)) return true;
  return (href.startsWith("/") && !/^\/[\/\\]/.test(href)) || href.startsWith("#");
}

function inlineEmphasis(text: string): string {
  return smallCapsAcronyms(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

const ENTITY: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: NBSP,
  "#39": "'",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, name: string) => {
    const key = name.toLowerCase();
    if (key in ENTITY) return ENTITY[key]!;
    if (key.startsWith("#x")) return String.fromCodePoint(parseInt(key.slice(2), 16));
    if (key.startsWith("#")) return String.fromCodePoint(parseInt(key.slice(1), 10));
    return match;
  });
}

/**
 * Render a short rich-text headline from a CloudCannon `html` input (the
 * accent-style toolbar) for use inside an existing heading or paragraph.
 *
 * Only two pieces of markup survive: line breaks (`<br>`) and accent spans
 * (`<span class="accent">`), which are re-classed to the component's own
 * accent class. Every other tag (`<p>` wrappers, stray formatting) is dropped
 * and its text kept. Text is decoded, then escaped and small-capped, so the
 * result is safe for set:html.
 */
export function accentHtml(input: string | null | undefined, accentClass: string): string {
  if (!input) return "";
  let out = "";
  const open: boolean[] = [];
  let first = true;
  for (const part of input.split(/(<[^>]*>)/)) {
    if (!part) continue;
    if (!part.startsWith("<")) {
      out += smallCapsAcronyms(decodeEntities(part));
      continue;
    }
    const tag = part.toLowerCase();
    if (/^<br\s*\/?>$/.test(tag)) {
      out += "<br/>";
    } else if (/^<span\b/.test(tag)) {
      const accent = /class\s*=\s*["'][^"']*\baccent\b/.test(tag);
      open.push(accent);
      if (accent) out += `<span class="${escapeHtml(accentClass)}">`;
    } else if (tag === "</span>") {
      if (open.pop()) out += "</span>";
    } else if (/^<p\b/.test(tag)) {
      // Paragraph wrappers from the rich-text input: a second paragraph
      // becomes a line break so its words don't run together.
      if (!first) out += "<br/>";
      first = false;
    }
  }
  while (open.length) if (open.pop()) out += "</span>";
  return out.replace(/^\s+|\s+$/g, "");
}

/** Strip an `accentHtml` value to plain text (line breaks become spaces) — for titles, OG cards and aria. */
export function plainText(input: string | null | undefined): string {
  if (!input) return "";
  return decodeEntities(input.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A plain-text heading whose line breaks (Enter in a textarea input) are
 * deliberate: each line is small-capped and escaped, joined with `<br/>`.
 * Pass `caps: false` to escape without small caps. Safe for set:html.
 */
export function lineBreaks(input: string | null | undefined, caps = true): string {
  if (!input) return "";
  return input
    .trim()
    .split(/\s*\n\s*/)
    .map((line) => (caps ? smallCapsAcronyms(line) : escapeHtml(line)))
    .join("<br/>");
}

/**
 * Render Markdown from a CloudCannon `markdown` input (the toolbar those
 * inputs offer: paragraphs, ### headings, bulleted and numbered lists, block
 * quotes, plus inlineMarkdown's bold/italic/links) to HTML. Each block is
 * escaped and small-capped through inlineMarkdown, so the result is safe for
 * set:html. `paragraphClass` is set on every <p>.
 */
export function blockMarkdown(input: string | null | undefined, paragraphClass?: string): string {
  if (!input) return "";
  const pAttr = paragraphClass ? ` class="${escapeHtml(paragraphClass)}"` : "";
  const blocks = input.replace(/\r\n?/g, "\n").trim().split(/\n\s*\n/);
  return blocks
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return "";
      const heading = lines[0]!.match(/^#{1,6}\s+(.*)$/);
      if (heading && lines.length === 1) return `<h3>${inlineMarkdown(heading[1] ?? "")}</h3>`;
      if (lines.every((l) => /^[-*+]\s+/.test(l))) {
        return `<ul>${lines.map((l) => `<li>${inlineMarkdown(l.replace(/^[-*+]\s+/, ""))}</li>`).join("")}</ul>`;
      }
      if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
        return `<ol>${lines.map((l) => `<li>${inlineMarkdown(l.replace(/^\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      }
      if (lines.every((l) => l.startsWith(">"))) {
        return `<blockquote>${blockMarkdown(lines.map((l) => l.replace(/^>\s?/, "")).join("\n"))}</blockquote>`;
      }
      return `<p${pAttr}>${inlineMarkdown(lines.join(" "))}</p>`;
    })
    .join("");
}
