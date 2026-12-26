/** Product descriptions stay verbatim. Generate only the short public excerpt. */
const MAX = 160;
const MIN = 40;

export function descriptionSummary(description: string): string {
  const text = description.replace(/\s+/gu, ' ').trim();
  if (text.length <= MAX) return text;

  // Prefer the first complete, sufficiently descriptive sentence. Keep URLs,
  // initials, decimals and an immediately following closing quote together.
  const prefix = text.slice(0, MAX + 1);
  for (const match of prefix.matchAll(/(?:[.!?]["'”’)]*(?=\s)|[。！？][”’」』]*)/gu)) {
    const end = match.index + match[0].length;
    if (end < MIN || end > MAX) continue;
    const sentence = prefix.slice(0, end);
    if (/(?:\b(?:e\.g|i\.e|Mr|Mrs|Dr|Prof|vs|etc)|\b[A-Z](?:\.[A-Z])*)\.$/u.test(sentence)) continue;
    return sentence;
  }
  // A long first sentence often has a natural pause before its last word.
  // Prefer it to a dangling article or preposition at the cutoff.
  const pause = [...prefix.matchAll(/[,;:](?=\s)|[，；：—]/gu)].at(-1)?.index;
  if (pause !== undefined && pause >= 80 && pause < MAX) return prefix.slice(0, pause).trimEnd() + '…';

  // Leave one character for an explicit continuation. If there is no space
  // (e.g. a CJK paragraph), at least avoid cutting through a Unicode pair.
  const fragment = prefix.slice(0, MAX - 1).replace(/[\uD800-\uDBFF]$/, '');
  const boundary = prefix.lastIndexOf(' ', MAX - 1);
  const excerpt = boundary >= MIN ? prefix.slice(0, boundary) : fragment;
  const clean = excerpt.replace(/[,;:，；：]+$/u, '').replace(/(?:\s+(?:a|an|the|and|or|with|to|from|of|for|by|in|on|through|without))+$/iu,'');
  return (clean.length >= MIN ? clean : excerpt) + '…';
}

/** Only repair legacy machine-sliced excerpts. An editor's independent copy wins. */
export function displaySummary(summary: string, description?: string): string {
  if (!description || summary.length < MAX - 1 || summary.length > MAX) return summary;
  const text = description.replace(/\s+/gu, ' ').trim();
  if (text.length <= MAX || text.slice(0, MAX).trimEnd() !== summary) return summary;
  if (/[。！？][”’」』]*$/u.test(summary) || (/[.!?]["'”’)]*$/u.test(summary) && /\s/.test(text[summary.length]))) return summary;
  return descriptionSummary(text);
}
