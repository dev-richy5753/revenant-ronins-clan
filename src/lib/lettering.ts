/**
 * Glyph widths of Dela Gothic One in ems, rounded to a tenth. Names are set
 * huge in this face, so they're sized by real width instead of letter count.
 */
const WIDTHS: [string, number][] = [
  ["jl", 0.3],
  ["i", 0.4],
  ["ft_", 0.5],
  ["1r", 0.6],
  ["Iabcdeghnopqsuvxyz", 0.7],
  ["27Lk", 0.8],
  ["OQ", 1],
  ["MWm", 1.1],
];

export function widthInEms(text: string) {
  let total = 0;
  for (const char of text) {
    total += WIDTHS.find(([group]) => group.includes(char))?.[1] ?? 0.9;
  }
  return Math.max(total, 1);
}
