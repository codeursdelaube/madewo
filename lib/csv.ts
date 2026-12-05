/** Petit analyseur CSV (séparateur « ; » ou « , » détecté, guillemets, BOM Excel). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep =
    (firstLine.match(/;/g)?.length ?? 0) >=
      (firstLine.match(/,/g)?.length ?? 0) && firstLine.includes(";")
      ? ";"
      : firstLine.includes("\t")
        ? "\t"
        : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((v) => v.trim())).filter((r) => r.some(Boolean));
}

const HEADERS = {
  name: /^(nom|name|invit[ée]s?|pr[ée]nom.*nom|nom.*complet|full.?name)$/i,
  phone:
    /^(t[ée]l[ée]phone|telephone|phone|t[ée]l\.?|num[ée]ro|mobile|whatsapp|portable)$/i,
  category: /^(cat[ée]gorie|category|groupe|group|c[ôo]t[ée])$/i,
  seats: /^(places?|seats?|nombre|nb|personnes?)$/i,
};

export type GuestRow = {
  line: number;
  name: string;
  phone: string;
  category: string;
  seats: string;
};

/** Associe les colonnes à partir de l'en-tête ; sans en-tête : nom ; téléphone ; catégorie ; places. */
export function csvToGuestRows(text: string): GuestRow[] {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0];
  const idx = (re: RegExp) =>
    header.findIndex((h) => re.test(h.normalize("NFC")));
  const map = {
    name: idx(HEADERS.name),
    phone: idx(HEADERS.phone),
    category: idx(HEADERS.category),
    seats: idx(HEADERS.seats),
  };
  const hasHeader = map.name >= 0 || map.phone >= 0;
  const cols = hasHeader ? map : { name: 0, phone: 1, category: 2, seats: 3 };
  return rows.slice(hasHeader ? 1 : 0).map((r, i) => ({
    line: i + (hasHeader ? 2 : 1),
    name: cols.name >= 0 ? (r[cols.name] ?? "") : "",
    phone: cols.phone >= 0 ? (r[cols.phone] ?? "") : "",
    category: cols.category >= 0 ? (r[cols.category] ?? "") : "",
    seats: cols.seats >= 0 ? (r[cols.seats] ?? "") : "",
  }));
}
