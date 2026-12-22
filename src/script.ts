// Splitter rules from BRIEF.md section 6.
const HEADING = /^\s*scene\s+\d+\s*[:.\-]?\s*$/i;

/** Splits a pasted script into scene texts. */
export function splitScript(raw: string): string[] {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  const hasHeadings = lines.some((l) => HEADING.test(l));
  const chunks: string[][] = [[]];
  for (const line of lines) {
    const isBreak = hasHeadings ? HEADING.test(line) : line.trim() === '';
    if (isBreak) {
      if (chunks[chunks.length - 1].length) chunks.push([]);
    } else {
      chunks[chunks.length - 1].push(line);
    }
  }
  return chunks
    .map((c) => c.join('\n').replace(/\n{2,}/g, '\n').trim())
    .filter((s) => s.length > 0);
}
