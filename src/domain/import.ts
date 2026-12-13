/** Reads the Google Form export (FR-R1): CSV text → rows ready for the admin to review. */

export type ImportRow = {
  /** Line in the file, for messages. */
  line: number;
  fullName: string;
  /** Normalised to 0xxxxxxxxx, or null when missing or unreadable. */
  phone: string | null;
  cluster: string | null;
  issues: ImportIssue[];
};

export type ImportIssue = "NAME_MISSING" | "PHONE_INVALID" | "DUPLICATE_PHONE" | "DUPLICATE_NAME";
export type ImportError = "EMPTY_FILE" | "NAME_COLUMN_MISSING" | "PHONE_COLUMN_MISSING";

/** RFC 4180 parser: quotes, escaped quotes, line breaks inside quotes, comma/semicolon/tab. */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "");
  const header = input.slice(0, input.search(/[\r\n]|$/));
  const count = (char: string) => header.split(char).length;
  const separator = [",", ";", "\t"].reduce((a, b) => (count(b) > count(a) ? b : a));

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < input.length; i++) {
    const char = input[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (input[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      endRow();
    } else cell += char;
  }
  endRow();
  return rows;
}

/** Comparison key: lower case, no accents, single spaces. */
export function nameKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const cleanText = (text: string) => text.normalize("NFC").trim().replace(/\s+/g, " ");

/** Vietnamese mobile number → 0xxxxxxxxx; null when it is not one. */
export function normalizePhone(text: string): string | null {
  let digits = text.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length === 11) digits = digits.slice(2);
  // Spreadsheets drop the leading zero.
  if (digits.length === 9) digits = `0${digits}`;
  return /^0[35789]\d{8}$/.test(digits) ? digits : null;
}

const COLUMNS = {
  name: /\b(ho (va )?ten|ten day du|full ?name)\b/,
  phone: /\b(sdt|so dien thoai|dien thoai|phone|zalo)\b/,
  cluster: /\b(cum( nha)?|toa( nha)?)\b/,
};

export function readRegistrations(
  text: string,
): { ok: true; rows: ImportRow[] } | { ok: false; error: ImportError } {
  const [header, ...body] = parseCsv(text);
  if (!header || body.length === 0) return { ok: false, error: "EMPTY_FILE" };
  const keys = header.map(nameKey);
  const column = (pattern: RegExp) => keys.findIndex((key) => pattern.test(key));
  const nameColumn = column(COLUMNS.name);
  const phoneColumn = column(COLUMNS.phone);
  const clusterColumn = column(COLUMNS.cluster);
  if (nameColumn < 0) return { ok: false, error: "NAME_COLUMN_MISSING" };
  if (phoneColumn < 0) return { ok: false, error: "PHONE_COLUMN_MISSING" };

  const rows = body.map((cells, index): ImportRow => {
    const rawPhone = cells[phoneColumn]?.trim() ?? "";
    const phone = normalizePhone(rawPhone);
    const fullName = cleanText(cells[nameColumn] ?? "");
    const issues: ImportIssue[] = [];
    if (!fullName) issues.push("NAME_MISSING");
    if (rawPhone && !phone) issues.push("PHONE_INVALID");
    return {
      line: index + 2,
      fullName,
      phone,
      cluster: cleanText(cells[clusterColumn] ?? "") || null,
      issues,
    };
  });

  const phones = new Set<string>();
  const names = new Set<string>();
  for (const row of rows) {
    const key = nameKey(row.fullName);
    if (row.phone && phones.has(row.phone)) row.issues.push("DUPLICATE_PHONE");
    else if (key && names.has(key)) row.issues.push("DUPLICATE_NAME");
    if (row.phone) phones.add(row.phone);
    if (key) names.add(key);
  }
  return { ok: true, rows };
}
