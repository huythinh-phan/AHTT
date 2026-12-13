/** Public name "Tên đệm + Tên": drops the family name when there are 3+ words (docs/04 §12). */
export function toDisplayName(fullName: string): string {
  const words = fullName.normalize("NFC").trim().split(/\s+/);
  return (words.length >= 3 ? words.slice(1) : words).join(" ");
}
