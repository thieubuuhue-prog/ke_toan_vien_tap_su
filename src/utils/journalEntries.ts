import {
  AccountOption,
  JournalEntryItem,
  JournalLine,
  Stage3Transaction,
  Stage4LedgerTask,
} from '../types/game';
import { formatCurrencyVND } from './scoring';

export interface NormalizedJournalExpected {
  isMultiLine: boolean;
  debitLines: JournalLine[];
  creditLines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  totalAmount: number;
}

type JournalCapableItem = Pick<
  Stage3Transaction,
  'correctDebit' | 'correctCredit' | 'entries' | 'debitLines' | 'creditLines'
> & {
  amount?: number;
  correctAmount?: number;
};

function sanitizeLine(raw: { accountCode?: string; account?: string; amount?: number }): JournalLine | null {
  const code = String(raw.accountCode ?? raw.account ?? '').trim();
  const amount = Math.round(Number(raw.amount ?? 0));
  if (!code || !Number.isFinite(amount) || amount <= 0) return null;
  return { accountCode: code, amount };
}

function parseEntriesArray(entries: JournalEntryItem[]): {
  debitLines: JournalLine[];
  creditLines: JournalLine[];
} {
  const debitLines: JournalLine[] = [];
  const creditLines: JournalLine[] = [];

  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;

    // Form C: { accountCode, debitAmount / creditAmount }
    const baseCode = String(item.accountCode ?? item.account ?? '').trim();
    if (typeof item.debitAmount === 'number' && item.debitAmount > 0 && baseCode) {
      debitLines.push({ accountCode: baseCode, amount: Math.round(item.debitAmount) });
    }
    if (typeof item.creditAmount === 'number' && item.creditAmount > 0 && baseCode) {
      creditLines.push({ accountCode: baseCode, amount: Math.round(item.creditAmount) });
    }
    if (
      (typeof item.debitAmount === 'number' && item.debitAmount > 0) ||
      (typeof item.creditAmount === 'number' && item.creditAmount > 0)
    ) {
      continue;
    }

    const amt = Math.round(Number(item.amount ?? 0));
    if (!Number.isFinite(amt) || amt <= 0) continue;

    // Form B: { debit: "156", amount } or { credit: "112", amount }
    if (item.debit && String(item.debit).trim()) {
      debitLines.push({ accountCode: String(item.debit).trim(), amount: amt });
      continue;
    }
    if (item.credit && String(item.credit).trim()) {
      creditLines.push({ accountCode: String(item.credit).trim(), amount: amt });
      continue;
    }

    // Form A: { side | type: 'debit' | 'credit' | 'Nợ' | 'Có', accountCode, amount }
    const sideRaw = String(item.side ?? item.type ?? '')
      .trim()
      .toLowerCase();
    if (!baseCode) continue;

    if (
      sideRaw === 'debit' ||
      sideRaw === 'nợ' ||
      sideRaw === 'no' ||
      sideRaw === 'd' ||
      sideRaw === 'dr'
    ) {
      debitLines.push({ accountCode: baseCode, amount: amt });
    } else if (
      sideRaw === 'credit' ||
      sideRaw === 'có' ||
      sideRaw === 'co' ||
      sideRaw === 'c' ||
      sideRaw === 'cr'
    ) {
      creditLines.push({ accountCode: baseCode, amount: amt });
    }
  }

  return { debitLines, creditLines };
}

/**
 * Normalizes either a legacy single-line item (correctDebit / correctCredit / amount)
 * or a multi-line VAT item (entries OR debitLines/creditLines).
 */
export function normalizeExpectedJournal(item: JournalCapableItem): NormalizedJournalExpected {
  const hasExplicitDebitLines = Array.isArray(item.debitLines) && item.debitLines.length > 0;
  const hasExplicitCreditLines = Array.isArray(item.creditLines) && item.creditLines.length > 0;
  const hasExplicitEntries = Array.isArray(item.entries) && item.entries.length > 0;

  let debitLines: JournalLine[] = [];
  let creditLines: JournalLine[] = [];
  let isMultiLine = false;

  if (hasExplicitDebitLines || hasExplicitCreditLines) {
    debitLines = (item.debitLines || [])
      .map((l) => sanitizeLine(l))
      .filter((l): l is JournalLine => Boolean(l));
    creditLines = (item.creditLines || [])
      .map((l) => sanitizeLine(l))
      .filter((l): l is JournalLine => Boolean(l));
    isMultiLine = debitLines.length > 0 && creditLines.length > 0;
  } else if (hasExplicitEntries) {
    const parsed = parseEntriesArray(item.entries || []);
    debitLines = parsed.debitLines;
    creditLines = parsed.creditLines;
    isMultiLine = debitLines.length > 0 && creditLines.length > 0;
  }

  // Fallback to legacy 1-line structure
  if (!isMultiLine) {
    const legacyAmount = Math.round(Number(item.correctAmount ?? item.amount ?? 0));
    const dCode = String(item.correctDebit || '').trim();
    const cCode = String(item.correctCredit || '').trim();
    debitLines = dCode ? [{ accountCode: dCode, amount: legacyAmount }] : [];
    creditLines = cCode ? [{ accountCode: cCode, amount: legacyAmount }] : [];
  }

  const totalDebit = debitLines.reduce((sum, l) => sum + l.amount, 0);
  const totalCredit = creditLines.reduce((sum, l) => sum + l.amount, 0);
  const totalAmount = Math.max(totalDebit, totalCredit, Number(item.correctAmount ?? item.amount ?? 0));

  return {
    isMultiLine,
    debitLines,
    creditLines,
    totalDebit,
    totalCredit,
    totalAmount,
  };
}

/**
 * Order-independent comparison of journal lines.
 * Matches exact multiset of (accountCode, amount) pairs so row order never penalizes students.
 */
export function compareJournalLinesOrderIndependent(
  userLines: JournalLine[],
  expectedLines: JournalLine[]
): boolean {
  if (userLines.length !== expectedLines.length) return false;
  const serialize = (lines: JournalLine[]) =>
    lines
      .map((l) => `${l.accountCode.trim().toUpperCase()}::${Math.round(l.amount)}`)
      .sort();

  const u = serialize(userLines);
  const e = serialize(expectedLines);
  return u.every((val, idx) => val === e[idx]);
}

export function formatJournalSummary(
  debitLines: JournalLine[],
  creditLines: JournalLine[]
): string {
  const debitPart = debitLines
    .map((l) => `Nợ TK ${l.accountCode} (${formatCurrencyVND(l.amount)})`)
    .join(' + ');
  const creditPart = creditLines
    .map((l) => `Có TK ${l.accountCode} (${formatCurrencyVND(l.amount)})`)
    .join(' + ');
  return `${debitPart} / ${creditPart}`;
}

export function getDisplayTotalForTask(task: Stage4LedgerTask): number {
  return normalizeExpectedJournal(task).totalAmount;
}

export function getDisplayTotalForTx(tx: Stage3Transaction): number {
  return normalizeExpectedJournal(tx).totalAmount;
}

/**
 * Ensures any account codes referenced in custom imported multi-line JSONs
 * (e.g. 133, 3331, 138, 338...) appear in the account dropdown even if missing from config.accounts.
 */
export function mergeAccountsWithReferencedCodes(
  accounts: AccountOption[],
  items: JournalCapableItem[]
): AccountOption[] {
  const existing = new Set(accounts.map((a) => a.code.trim()));
  const extra: AccountOption[] = [];

  const wellKnownNames: Record<string, { name: string; category: AccountOption['category'] }> = {
    '133': { name: 'Thuế GTGT được khấu trừ', category: 'Tài sản' },
    '1331': { name: 'Thuế GTGT được khấu trừ của hàng hóa, dịch vụ', category: 'Tài sản' },
    '3331': { name: 'Thuế GTGT phải nộp', category: 'Nợ phải trả' },
    '33311': { name: 'Thuế GTGT đầu ra', category: 'Nợ phải trả' },
    '153': { name: 'Công cụ, dụng cụ', category: 'Tài sản' },
    '242': { name: 'Chi phí trả trước', category: 'Tài sản' },
    '515': { name: 'Doanh thu hoạt động tài chính', category: 'Doanh thu' },
    '635': { name: 'Chi phí tài chính', category: 'Chi phí' },
    '711': { name: 'Thu nhập khác', category: 'Doanh thu' },
    '811': { name: 'Chi phí khác', category: 'Chi phí' },
  };

  for (const item of items) {
    const norm = normalizeExpectedJournal(item);
    for (const line of [...norm.debitLines, ...norm.creditLines]) {
      const code = line.accountCode.trim();
      if (code && !existing.has(code)) {
        existing.add(code);
        const known = wellKnownNames[code];
        extra.push({
          code,
          name: known?.name || `Tài khoản ${code}`,
          category: known?.category || 'Tài sản',
        });
      }
    }
  }

  if (extra.length === 0) return accounts;
  return [...accounts, ...extra].sort((a, b) => a.code.localeCompare(b.code));
}
