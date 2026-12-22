const TRAILING_ARROW_RE = /\s*[→↗][\uFE0E\uFE0F]*\s*$/;

export interface ParsedButtonLabel {
  text: string;
  hasArrow: boolean;
}

/**
 * Strips a trailing decorative arrow (→ or ↗, plus optional variation selectors
 * and surrounding trailing whitespace) from a text button label.
 * Interior arrows are preserved. Arrow-only labels are not converted.
 */
export function parseButtonLabel(label: string, forceArrow = false): ParsedButtonLabel {
  const trimmed = label.trim();
  if (!trimmed) return { text: "", hasArrow: false };

  const match = trimmed.match(TRAILING_ARROW_RE);
  if (match) {
    const stripped = trimmed.slice(0, match.index).trimEnd();
    if (!stripped) {
      // Arrow-only label: leave untouched and do not convert.
      return { text: trimmed, hasArrow: false };
    }
    return { text: stripped, hasArrow: true };
  }

  return { text: trimmed, hasArrow: forceArrow };
}
