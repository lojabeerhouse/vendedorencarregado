import type { Seller } from '../types';
import type { RawTransaction } from './pdfParser';

export type MatchStatus = 'matched' | 'pending_review' | 'unmatched';

export interface MatchedTransaction extends RawTransaction {
  id: string;
  matchStatus: MatchStatus;
  matchType?: 'exact' | 'auto' | 'manual';
  matchedSellerId?: string;
  matchedSellerName?: string;
  confidence?: number;
  candidateSellers?: { id: string; name: string; confidence: number }[];
  source?: string;
  importedAt?: string;
}

// ── Exact match via bankAliases ──────────────────────────────────────────────
export function exactMatch(description: string, sellers: Seller[]): Seller | null {
  const desc = description.toLowerCase();
  for (const seller of sellers) {
    for (const alias of (seller.bankAliases ?? [])) {
      if (alias.trim() && desc.includes(alias.toLowerCase().trim())) {
        return seller;
      }
    }
  }
  return null;
}

// ── Dice-coefficient bigram similarity ──────────────────────────────────────
function similarity(a: string, b: string): number {
  const norm = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '').trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return 0;

  const bigrams = (s: string): Map<string, number> => {
    const m = new Map<string, number>();
    for (let i = 0; i < s.length - 1; i++) {
      const bg = s.slice(i, i + 2);
      m.set(bg, (m.get(bg) ?? 0) + 1);
    }
    return m;
  };

  const ma = bigrams(na);
  const mb = bigrams(nb);
  let intersection = 0;
  ma.forEach((count, bg) => {
    intersection += Math.min(count, mb.get(bg) ?? 0);
  });
  const total = na.length - 1 + (nb.length - 1);
  return total > 0 ? (2 * intersection) / total : 0;
}

// ── Auto-detect candidates ───────────────────────────────────────────────────
export function autoDetect(
  transaction: RawTransaction,
  sellers: Seller[],
  pendingBalances?: Record<string, number>,
): { seller: Seller; confidence: number }[] {
  const desc = transaction.description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const results: { seller: Seller; confidence: number }[] = [];

  for (const seller of sellers.filter(s => s.status !== 'inactive')) {
    let score = 0;

    // 1. Individual word matching (ignore short stopwords)
    const stopwords = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'os', 'as']);
    const words = seller.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopwords.has(w));

    let wordHits = 0;
    for (const w of words) {
      if (desc.includes(w)) wordHits++;
    }
    if (words.length > 0) score += (wordHits / words.length) * 0.55;

    // 2. Full name similarity
    score += similarity(transaction.description, seller.name) * 0.25;

    // 3. Amount correlation with known pending balance
    if (pendingBalances?.[seller.id] !== undefined) {
      const diff = Math.abs(Math.abs(transaction.amount) - pendingBalances[seller.id]);
      if (diff < 0.02) score += 0.30;
      else if (diff < pendingBalances[seller.id] * 0.05) score += 0.15;
      else if (diff < pendingBalances[seller.id] * 0.20) score += 0.05;
    }

    // 4. PIX/transfer keyword boost
    if (/pix|ted|doc|transf/i.test(transaction.description)) score += 0.05;

    if (score >= 0.20) {
      results.push({ seller, confidence: Math.min(score, 1) });
    }
  }

  return results.sort((a, b) => b.confidence - a.confidence);
}

// ── Main matcher ─────────────────────────────────────────────────────────────
export function matchTransactions(
  raw: RawTransaction[],
  sellers: Seller[],
  pendingBalances?: Record<string, number>,
): MatchedTransaction[] {
  const now = new Date().toISOString();

  return raw.map((t, idx) => {
    const id = `tx-${Date.now()}-${idx}`;

    // 1. Exact (alias-based)
    const exact = exactMatch(t.description, sellers);
    if (exact) {
      return {
        ...t,
        id,
        matchStatus: 'matched',
        matchType: 'exact',
        matchedSellerId: exact.id,
        matchedSellerName: exact.name,
        confidence: 1,
        importedAt: now,
      } satisfies MatchedTransaction;
    }

    // 2. Auto-detect
    const candidates = autoDetect(t, sellers, pendingBalances);
    if (candidates.length > 0 && candidates[0].confidence >= 0.25) {
      return {
        ...t,
        id,
        matchStatus: 'pending_review',
        matchType: 'auto',
        matchedSellerId: candidates[0].seller.id,
        matchedSellerName: candidates[0].seller.name,
        confidence: candidates[0].confidence,
        candidateSellers: candidates.map(c => ({
          id: c.seller.id,
          name: c.seller.name,
          confidence: c.confidence,
        })),
        importedAt: now,
      } satisfies MatchedTransaction;
    }

    // 3. Unmatched
    return { ...t, id, matchStatus: 'unmatched', importedAt: now } satisfies MatchedTransaction;
  });
}
