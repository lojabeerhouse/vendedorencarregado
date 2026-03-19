import * as pdfjsLib from 'pdfjs-dist';

// Worker setup for Vite
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href;

export interface RawTransaction {
  date: string;        // DD/MM/YYYY
  description: string;
  amount: number;      // positive = crédito, negative = débito
  rawLine: string;
}

// Parse Brazilian amount: "1.234,56" | "1234,56" | "-1.234,56" | "1.234,56-"
function parseAmount(str: string): number | null {
  let s = str.replace(/R\$\s*/g, '').trim();
  const negative = s.endsWith('-') || s.startsWith('-');
  s = s.replace(/-/g, '').trim();
  // Remove thousand separators (dots before comma)
  s = s.replace(/\.(?=\d{3}[,])/g, '').replace(',', '.');
  const v = parseFloat(s);
  if (isNaN(v) || v === 0) return null;
  return negative ? -v : v;
}

function normalizeDate(raw: string): string | null {
  const m = raw.match(/(\d{2})[\\/\-.](\d{2})[\\/\-.](\d{2,4})/);
  if (!m) return null;
  const y = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${m[1]}/${m[2]}/${y}`;
}

async function extractPages(file: File): Promise<string[]> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Keep items with their x/y to reconstruct lines
    type Item = { str: string; transform: number[] };
    const items = content.items as Item[];
    // Group by approximate Y position (same line ≈ within 3 units)
    const lineMap = new Map<number, string[]>();
    for (const item of items) {
      const y = Math.round(item.transform[5] / 3) * 3;
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y)!.push(item.str);
    }
    const sorted = [...lineMap.entries()].sort((a, b) => b[0] - a[0]);
    pages.push(sorted.map(([, parts]) => parts.join(' ')).join('\n'));
  }
  return pages;
}

const DATE_RE = /\b(\d{2}[\\/\-.]\d{2}[\\/\-.]\d{2,4})\b/;
// Brazilian amounts: optional R$, digits, dots, comma, 2 decimals, optional trailing -
const AMOUNT_RE = /R?\$?\s*-?\s*([\d]{1,3}(?:\.[\d]{3})*,[\d]{2}|-?[\d]+,[\d]{2})\s*-?/g;

export async function parsePDFBankStatement(file: File): Promise<RawTransaction[]> {
  const pages = await extractPages(file);
  const results: RawTransaction[] = [];
  const seen = new Set<string>();

  for (const pageText of pages) {
    const lines = pageText.split('\n').map(l => l.trim()).filter(Boolean);

    for (const line of lines) {
      const dateMatch = line.match(DATE_RE);
      if (!dateMatch) continue;

      const date = normalizeDate(dateMatch[1]);
      if (!date) continue;

      // Collect all amounts in the line
      const amounts: number[] = [];
      let m: RegExpExecArray | null;
      AMOUNT_RE.lastIndex = 0;
      while ((m = AMOUNT_RE.exec(line)) !== null) {
        const v = parseAmount(m[0]);
        if (v !== null) amounts.push(v);
      }
      if (amounts.length === 0) continue;

      // Heuristic: last amount is usually the transaction value (not balance)
      const amount = amounts[amounts.length - 1];

      // Build description: strip date and amounts
      let desc = line
        .replace(DATE_RE, '')
        .replace(AMOUNT_RE, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (!desc) desc = 'Transação';

      const key = `${date}|${desc}|${amount}`;
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({ date, description: desc, amount, rawLine: line });
    }
  }

  return results;
}
