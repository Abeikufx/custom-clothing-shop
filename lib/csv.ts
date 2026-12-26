export function toCsv(rows: Array<Record<string, string | number | boolean | null | undefined>>) {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number | boolean | null | undefined) => {
    const text = value == null ? "" : String(value);
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((header) => escape(row[header])).join(","))].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        current += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(current);
      current = "";
    } else if (char === "\n") {
      row.push(current);
      rows.push(row);
      row = [];
      current = "";
    } else if (char !== "\r") {
      current += char;
    }
  }
  if (current || row.length) {
    row.push(current);
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((cell) => cell.trim()));
}

export type ProductImportRow = {
  name: string;
  category: string;
  price: number;
  description: string;
  image_url: string;
  is_active: boolean;
};

export function validateProductCsv(text: string): { rows: ProductImportRow[]; errors: string[] } {
  const parsed = parseCsv(text);
  const errors: string[] = [];
  if (parsed.length < 2) {
    return { rows: [], errors: ["Add a header row and at least one product."] };
  }
  const headers = parsed[0].map((header) => header.trim().toLowerCase());
  const required = ["name", "category", "price"];
  for (const field of required) {
    if (!headers.includes(field)) errors.push(`Missing column: ${field}`);
  }
  if (errors.length) return { rows: [], errors };

  const rows: ProductImportRow[] = [];
  parsed.slice(1).forEach((cells, index) => {
    const record = Object.fromEntries(headers.map((header, cellIndex) => [header, cells[cellIndex] ?? ""]));
    const name = String(record.name ?? "").trim();
    const category = String(record.category ?? "").trim();
    const price = Number(record.price);
    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      errors.push(`Row ${index + 2}: name, category, and a price above 0 are required.`);
      return;
    }
    rows.push({
      name,
      category,
      price,
      description: String(record.description ?? "").trim() || name,
      image_url: String(record.image_url ?? record.image ?? "").trim(),
      is_active: String(record.is_active ?? "true").toLowerCase() !== "false",
    });
  });
  return { rows, errors };
}
