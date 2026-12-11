import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  BookOpen,
  Lightbulb,
  ArrowRight,
  Calculator,
  AlertTriangle,
  Plus,
  Trash2,
} from 'lucide-react';
import { STAGE_METADATA } from '../../data/accountingData';
import { AccountOption, ItemResult, JournalLine, Stage3Transaction } from '../../types/game';
import {
  compareJournalLinesOrderIndependent,
  formatJournalSummary,
  mergeAccountsWithReferencedCodes,
  normalizeExpectedJournal,
} from '../../utils/journalEntries';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';

interface Stage3Props {
  transactions: Stage3Transaction[];
  accounts: AccountOption[];
  companyName: string;
  results: Record<string, ItemResult>;
  disabled: boolean;
  onRecordResult: (result: ItemResult) => void;
  onCompleteStage: () => void;
}

interface EditableLine {
  id: string;
  accountCode: string;
  amountInput: string;
}

function createEmptyLine(prefix: string): EditableLine {
  return {
    id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    accountCode: '',
    amountInput: '',
  };
}

export function Stage3JournalEntry({
  transactions,
  accounts,
  companyName,
  results,
  disabled,
  onRecordResult,
  onCompleteStage,
}: Stage3Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  // Single-line state (100% compatible with legacy 1 TK Nợ / 1 TK Có JSON)
  const [debitCode, setDebitCode] = useState('');
  const [creditCode, setCreditCode] = useState('');
  const [amountInput, setAmountInput] = useState('');

  // Multi-line state (VAT & compound entries)
  const [debitRows, setDebitRows] = useState<EditableLine[]>([createEmptyLine('d')]);
  const [creditRows, setCreditRows] = useState<EditableLine[]>([createEmptyLine('c')]);

  const [showAccountsRef, setShowAccountsRef] = useState(true);
  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[3].briefing,
  });

  const mergedAccounts = useMemo(
    () => mergeAccountsWithReferencedCodes(accounts, transactions),
    [accounts, transactions]
  );

  const activeTx = transactions[activeIndex] || transactions[0];
  const expected = useMemo(
    () => (activeTx ? normalizeExpectedJournal(activeTx) : null),
    [activeTx]
  );

  const perTxMax = useMemo(
    () => (transactions.length > 0 ? Math.round((30 / transactions.length) * 100) / 100 : 0),
    [transactions.length]
  );

  const completedCount = transactions.filter((t) => Boolean(results[t.id])).length;
  const allDone = transactions.length > 0 && completedCount === transactions.length;
  const existingResult = activeTx ? results[activeTx.id] : undefined;

  const getAccountLabel = (code: string) => {
    const found = mergedAccounts.find((a) => a.code === code);
    return found ? `TK ${found.code} – ${found.name}` : `TK ${code}`;
  };

  const resetInputs = () => {
    setDebitCode('');
    setCreditCode('');
    setAmountInput('');
    setDebitRows([createEmptyLine('d')]);
    setCreditRows([createEmptyLine('c')]);
  };

  const selectTx = (idx: number) => {
    soundEngine.playDocumentOpen();
    setActiveIndex(idx);
    resetInputs();
    const tx = transactions[idx];
    if (tx && results[tx.id]) {
      setFeedback({
        mood: results[tx.id].correct ? 'happy' : 'alert',
        message: tx.explanation,
      });
    } else if (tx) {
      const txNorm = normalizeExpectedJournal(tx);
      setFeedback({
        mood: 'neutral',
        message: txNorm.isMultiLine
          ? `Đang xử lý ${tx.title} (bút toán nhiều dòng / có thuế GTGT). Em có thể bấm "+ Thêm dòng Nợ" hoặc "+ Thêm dòng Có" để nhập đủ các tài khoản và số tiền.`
          : `Đang xử lý ${tx.title}. Hãy xác định đối tượng kế toán tăng/giảm để định khoản đúng bên Nợ và bên Có.`,
      });
    }
  };

  const handleUseHint = () => {
    if (!activeTx || disabled || existingResult) return;
    setHintRevealed((prev) => ({ ...prev, [activeTx.id]: true }));
    setFeedback({
      mood: 'thinking',
      message: `Gợi ý định khoản (-50% điểm nghiệp vụ này): ${activeTx.hint}`,
    });
  };

  const parseAmount = (val: string) => Number(val.replace(/[^\d]/g, '')) || 0;

  const multiTotalDebit = useMemo(
    () => debitRows.reduce((sum, r) => sum + parseAmount(r.amountInput), 0),
    [debitRows]
  );
  const multiTotalCredit = useMemo(
    () => creditRows.reduce((sum, r) => sum + parseAmount(r.amountInput), 0),
    [creditRows]
  );

  const handleConfirmEntry = () => {
    if (!activeTx || !expected || disabled || existingResult) return;

    const usedHint = Boolean(hintRevealed[activeTx.id]);

    // MULTI-LINE GRADING PATH (entries / debitLines / creditLines)
    if (expected.isMultiLine) {
      const parsedDebits: JournalLine[] = [];
      for (const r of debitRows) {
        const amt = parseAmount(r.amountInput);
        if (!r.accountCode || amt <= 0) {
          setFeedback({
            mood: 'alert',
            message:
              'Vui lòng chọn đầy đủ Tài khoản và nhập Số tiền hợp lệ (> 0) cho tất cả các dòng Nợ, hoặc xóa dòng trống thừa.',
          });
          return;
        }
        parsedDebits.push({ accountCode: r.accountCode, amount: amt });
      }

      const parsedCredits: JournalLine[] = [];
      for (const r of creditRows) {
        const amt = parseAmount(r.amountInput);
        if (!r.accountCode || amt <= 0) {
          setFeedback({
            mood: 'alert',
            message:
              'Vui lòng chọn đầy đủ Tài khoản và nhập Số tiền hợp lệ (> 0) cho tất cả các dòng Có, hoặc xóa dòng trống thừa.',
          });
          return;
        }
        parsedCredits.push({ accountCode: r.accountCode, amount: amt });
      }

      if (multiTotalDebit !== multiTotalCredit) {
        setFeedback({
          mood: 'alert',
          message: `Tổng Nợ (${formatCurrencyVND(multiTotalDebit)}) chưa bằng Tổng Có (${formatCurrencyVND(multiTotalCredit)}). Theo nguyên tắc ghi sổ kép, hãy kiểm tra lại số tiền các dòng trước khi xác nhận.`,
        });
        return;
      }

      const debitMatch = compareJournalLinesOrderIndependent(parsedDebits, expected.debitLines);
      const creditMatch = compareJournalLinesOrderIndependent(parsedCredits, expected.creditLines);
      const isCorrect = debitMatch && creditMatch;
      const pointsEarned = calculateItemPoints(perTxMax, isCorrect, usedHint);

      onRecordResult({
        itemId: activeTx.id,
        correct: isCorrect,
        hintUsed: usedHint,
        pointsEarned,
        maxPoints: perTxMax,
        userAnswerSummary: formatJournalSummary(parsedDebits, parsedCredits),
        correctAnswerSummary: formatJournalSummary(expected.debitLines, expected.creditLines),
      });

      if (isCorrect) {
        soundEngine.playCorrect();
        setFeedback({
          mood: 'happy',
          message: `Định khoản nhiều dòng chuẩn xác! +${pointsEarned} điểm. ${activeTx.explanation}`,
        });
      } else {
        soundEngine.playWrong();
        const diagnostics: string[] = [];
        if (!debitMatch) {
          diagnostics.push('Các dòng bên Nợ (tài khoản hoặc số tiền) chưa khớp đáp án chuẩn');
        }
        if (!creditMatch) {
          diagnostics.push('Các dòng bên Có (tài khoản hoặc số tiền) chưa khớp đáp án chuẩn');
        }
        setFeedback({
          mood: 'alert',
          message: `Chưa chính xác (0 điểm). ${diagnostics.join('. ')}. ${activeTx.explanation}`,
        });
      }
      return;
    }

    // LEGACY SINGLE-LINE GRADING PATH (100% unchanged behavior)
    const cleanNum = parseAmount(amountInput);
    if (!debitCode || !creditCode || !cleanNum) {
      setFeedback({
        mood: 'alert',
        message: 'Em cần chọn đủ Tài khoản Nợ, Tài khoản Có và nhập/chọn Số tiền trước khi xác nhận.',
      });
      return;
    }

    if (debitCode === creditCode) {
      setFeedback({
        mood: 'alert',
        message: 'Tài khoản Nợ và Tài khoản Có không thể trùng nhau trong cùng một bút toán đơn.',
      });
      return;
    }

    const debitOk = debitCode === activeTx.correctDebit;
    const creditOk = creditCode === activeTx.correctCredit;
    const amountOk = cleanNum === activeTx.amount;
    const isCorrect = debitOk && creditOk && amountOk;

    const pointsEarned = calculateItemPoints(perTxMax, isCorrect, usedHint);

    onRecordResult({
      itemId: activeTx.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perTxMax,
      userAnswerSummary: `Nợ TK ${debitCode} / Có TK ${creditCode}: ${formatCurrencyVND(cleanNum)}`,
      correctAnswerSummary: `Nợ TK ${activeTx.correctDebit} / Có TK ${activeTx.correctCredit}: ${formatCurrencyVND(activeTx.amount)}`,
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Định khoản chuẩn xác! +${pointsEarned} điểm. ${activeTx.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      const diagnostics: string[] = [];
      if (debitCode === activeTx.correctCredit && creditCode === activeTx.correctDebit) {
        diagnostics.push('Em đã chọn đúng 2 tài khoản nhưng bị đảo ngược chiều ghi Nợ và Có');
      } else {
        if (!debitOk) {
          diagnostics.push(`Tài khoản ghi Nợ chưa đúng (đúng là ${getAccountLabel(activeTx.correctDebit)})`);
        }
        if (!creditOk) {
          diagnostics.push(`Tài khoản ghi Có chưa đúng (đúng là ${getAccountLabel(activeTx.correctCredit)})`);
        }
      }
      if (!amountOk) {
        diagnostics.push(`Số tiền chưa khớp chứng từ (${formatCurrencyVND(activeTx.amount)})`);
      }
      setFeedback({
        mood: 'alert',
        message: `Chưa chính xác (0 điểm). ${diagnostics.join('. ')}. ${activeTx.explanation}`,
      });
    }
  };

  if (!activeTx || !expected) return null;

  const isBalanced =
    multiTotalDebit > 0 && multiTotalCredit > 0 && multiTotalDebit === multiTotalCredit;

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="chief"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      {/* Transaction Progress Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
        {transactions.map((tx, idx) => {
          const res = results[tx.id];
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={tx.id}
              type="button"
              onClick={() => selectTx(idx)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#0F2544] text-white'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span>Nghiệp vụ {idx + 1}</span>
              {res &&
                (res.correct ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400" />
                ))}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left & Center: Transaction Slip + Entry Form */}
        <div className="lg:col-span-8 space-y-5">
          {/* Phiếu giao dịch */}
          <motion.div
            key={activeTx.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="paper-voucher bg-white border border-slate-300 rounded-xl p-5 soft-3d-surface"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#1D63B8]">Phiếu giao dịch kinh tế</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-[#0F2544]">{activeTx.voucherNo}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{activeTx.date}</span>
              </div>
              <span>Đối tác: {activeTx.partner}</span>
            </div>

            <h3 className="text-lg font-bold text-[#0F2544] mt-3">{activeTx.title}</h3>
            <p className="text-sm text-slate-700 leading-relaxed mt-2">{activeTx.description}</p>

            {activeTx.assumptionNote && (
              <p className="text-xs text-slate-500 mt-3 pt-2.5 border-t border-dashed border-slate-200 italic">
                Lưu ý học tập: {activeTx.assumptionNote}
              </p>
            )}
          </motion.div>

          {/* Entry Workspace */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#1D63B8]" />
                <h4 className="text-base font-bold text-[#0F2544]">
                  {expected.isMultiLine
                    ? 'Thực hiện định khoản nhiều dòng (có tách thuế / nhiều TK)'
                    : 'Thực hiện định khoản bút toán'}
                </h4>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                Điểm tối đa: {perTxMax}đ
              </span>
            </div>

            {existingResult ? (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-lg border ${
                    existingResult.correct
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/70 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    {existingResult.correct ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-700" />
                    )}
                    <span>
                      {existingResult.correct
                        ? `Định khoản chính xác (+${existingResult.pointsEarned}/${existingResult.maxPoints} điểm)`
                        : `Định khoản chưa chính xác (0/${existingResult.maxPoints} điểm)`}
                    </span>
                  </div>

                  <div className="mt-3 bg-white/80 border border-slate-200 rounded-lg p-3 font-mono text-sm tabular-nums space-y-1">
                    <div className="text-xs font-sans font-semibold text-slate-500 mb-1">
                      Bút toán chuẩn:
                    </div>
                    {expected.debitLines.map((line, i) => (
                      <div key={`exp-d-${i}`} className="flex justify-between gap-3">
                        <span className="font-semibold text-[#0F2544]">
                          Nợ {getAccountLabel(line.accountCode)}
                        </span>
                        <span className="font-bold text-[#1D63B8] shrink-0">
                          {formatCurrencyVND(line.amount)}
                        </span>
                      </div>
                    ))}
                    {expected.creditLines.map((line, i) => (
                      <div key={`exp-c-${i}`} className="flex justify-between gap-3 pl-6">
                        <span className="font-semibold text-[#0F2544]">
                          Có {getAccountLabel(line.accountCode)}
                        </span>
                        <span className="font-bold text-slate-700 shrink-0">
                          {formatCurrencyVND(line.amount)}
                        </span>
                      </div>
                    ))}
                    {expected.isMultiLine && (
                      <div className="pt-1.5 mt-1.5 border-t border-slate-200 flex justify-between text-xs font-sans text-slate-600">
                        <span>
                          Tổng Nợ:{' '}
                          <strong className="font-mono text-[#1D63B8]">
                            {formatCurrencyVND(expected.totalDebit)}
                          </strong>
                        </span>
                        <span>
                          Tổng Có:{' '}
                          <strong className="font-mono text-[#0F2544]">
                            {formatCurrencyVND(expected.totalCredit)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-xs mt-3 leading-relaxed">{activeTx.explanation}</p>
                </div>

                {!allDone ? (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = transactions.findIndex((t) => !results[t.id]);
                      if (nextIdx >= 0) selectTx(nextIdx);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Định khoản nghiệp vụ tiếp theo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onCompleteStage}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Hoàn thành Màn 3 & Sang Màn 4 (Ghi sổ)
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            ) : expected.isMultiLine ? (
              /* MULTI-LINE VAT ENTRY FORM */
              <div className="space-y-4">
                {/* Debit Lines Block */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1D63B8]">
                      Các dòng ghi Nợ (Debit)
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setDebitRows((prev) => [...prev, createEmptyLine('d')])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-blue-50 border border-[#1D63B8]/40 text-xs font-semibold text-[#1D63B8] transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      + Thêm dòng Nợ
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {debitRows.map((row, idx) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-7">
                          <select
                            aria-label={`Tài khoản Nợ dòng ${idx + 1}`}
                            disabled={disabled}
                            value={row.accountCode}
                            onChange={(e) =>
                              setDebitRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, accountCode: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                          >
                            <option value="">-- Chọn TK Nợ (dòng {idx + 1}) --</option>
                            {mergedAccounts.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                TK {acc.code} – {acc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Số tiền Nợ dòng ${idx + 1}`}
                            disabled={disabled}
                            placeholder="Số tiền Nợ (VNĐ)"
                            value={row.amountInput}
                            onChange={(e) =>
                              setDebitRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, amountInput: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={disabled || debitRows.length <= 1}
                            onClick={() =>
                              setDebitRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            title="Xóa dòng Nợ"
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Credit Lines Block */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F2544]">
                      Các dòng ghi Có (Credit)
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setCreditRows((prev) => [...prev, createEmptyLine('c')])}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-xs font-semibold text-[#0F2544] transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      + Thêm dòng Có
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {creditRows.map((row, idx) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                      >
                        <div className="sm:col-span-7">
                          <select
                            aria-label={`Tài khoản Có dòng ${idx + 1}`}
                            disabled={disabled}
                            value={row.accountCode}
                            onChange={(e) =>
                              setCreditRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, accountCode: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                          >
                            <option value="">-- Chọn TK Có (dòng {idx + 1}) --</option>
                            {mergedAccounts.map((acc) => (
                              <option key={acc.code} value={acc.code}>
                                TK {acc.code} – {acc.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-4">
                          <input
                            type="text"
                            inputMode="numeric"
                            aria-label={`Số tiền Có dòng ${idx + 1}`}
                            disabled={disabled}
                            placeholder="Số tiền Có (VNĐ)"
                            value={row.amountInput}
                            onChange={(e) =>
                              setCreditRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, amountInput: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={disabled || creditRows.length <= 1}
                            onClick={() =>
                              setCreditRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            title="Xóa dòng Có"
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Totals Bar */}
                <div
                  className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                    isBalanced
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono tabular-nums">
                    <span>
                      Tổng Nợ:{' '}
                      <strong className="text-sm text-[#1D63B8]">
                        {formatCurrencyVND(multiTotalDebit)}
                      </strong>
                    </span>
                    <span>
                      Tổng Có:{' '}
                      <strong className="text-sm text-[#0F2544]">
                        {formatCurrencyVND(multiTotalCredit)}
                      </strong>
                    </span>
                  </div>
                  <span
                    className={`font-semibold ${
                      isBalanced
                        ? 'text-emerald-700'
                        : multiTotalDebit === 0 && multiTotalCredit === 0
                          ? 'text-slate-500'
                          : 'text-amber-700'
                    }`}
                  >
                    {isBalanced
                      ? 'Cân đối Nợ = Có'
                      : multiTotalDebit === 0 && multiTotalCredit === 0
                        ? 'Nhập số tiền các dòng để kiểm tra cân đối'
                        : `Chênh lệch: ${formatCurrencyVND(Math.abs(multiTotalDebit - multiTotalCredit))}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={disabled || Boolean(hintRevealed[activeTx.id])}
                    onClick={handleUseHint}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-[#0F2544] transition-colors whitespace-nowrap"
                  >
                    <Lightbulb className="w-4 h-4 text-[#C69214]" />
                    {hintRevealed[activeTx.id] ? 'Đã mở gợi ý (-50% điểm)' : 'Xem gợi ý'}
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleConfirmEntry}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Xác nhận định khoản
                  </button>
                </div>
              </div>
            ) : (
              /* CLASSIC SINGLE-LINE FORM (100% COMPATIBLE WITH OLD JSONS) */
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="stage3-debit"
                      className="block text-sm font-semibold text-[#0F2544] mb-1.5"
                    >
                      Tài khoản ghi Nợ (Debit)
                    </label>
                    <select
                      id="stage3-debit"
                      disabled={disabled}
                      value={debitCode}
                      onChange={(e) => setDebitCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                    >
                      <option value="">-- Chọn Tài khoản Nợ --</option>
                      {mergedAccounts.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          TK {acc.code} – {acc.name} ({acc.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="stage3-credit"
                      className="block text-sm font-semibold text-[#0F2544] mb-1.5"
                    >
                      Tài khoản ghi Có (Credit)
                    </label>
                    <select
                      id="stage3-credit"
                      disabled={disabled}
                      value={creditCode}
                      onChange={(e) => setCreditCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                    >
                      <option value="">-- Chọn Tài khoản Có --</option>
                      {mergedAccounts.map((acc) => (
                        <option key={acc.code} value={acc.code}>
                          TK {acc.code} – {acc.name} ({acc.category})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="stage3-amount"
                    className="block text-sm font-semibold text-[#0F2544] mb-1.5"
                  >
                    Số tiền định khoản (VNĐ)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      id="stage3-amount"
                      type="text"
                      inputMode="numeric"
                      disabled={disabled}
                      placeholder="Nhập số tiền (VD: 200000000)"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F2544] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                    />
                    <div className="flex flex-wrap gap-2">
                      {(activeTx.amountChoices || []).map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={disabled}
                          onClick={() => setAmountInput(String(amt))}
                          className={`px-3 py-2 rounded-lg border font-mono text-xs tabular-nums transition-colors whitespace-nowrap ${
                            Number(amountInput.replace(/[^\d]/g, '')) === amt
                              ? 'bg-[#0F2544] text-white border-[#0F2544]'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {formatCurrencyVND(amt)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={disabled || Boolean(hintRevealed[activeTx.id])}
                    onClick={handleUseHint}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-[#0F2544] transition-colors whitespace-nowrap"
                  >
                    <Lightbulb className="w-4 h-4 text-[#C69214]" />
                    {hintRevealed[activeTx.id] ? 'Đã mở gợi ý (-50% điểm)' : 'Xem gợi ý'}
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleConfirmEntry}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Xác nhận định khoản
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Chart of Accounts Quick Reference */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1D63B8]" />
              <h4 className="text-sm font-bold text-[#0F2544]">Hệ thống tài khoản thực hành</h4>
            </div>
            <button
              type="button"
              onClick={() => setShowAccountsRef((s) => !s)}
              className="text-xs font-medium text-[#1D63B8] hover:underline whitespace-nowrap"
            >
              {showAccountsRef ? 'Thu gọn' : 'Mở rộng'}
            </button>
          </div>

          {showAccountsRef && (
            <div className="mt-3 space-y-3">
              <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 text-xs">
                {mergedAccounts.map((acc) => (
                  <div key={acc.code} className="py-2 flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#0F2544] mr-1.5">{acc.code}</span>
                      <span className="text-slate-700">{acc.name}</span>
                    </div>
                    <span className="text-slate-400 shrink-0">{acc.category}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 pt-2 border-t border-slate-100">
                Bộ dữ liệu tài khoản giả lập phục vụ giảng dạy thực hành, hỗ trợ đầy đủ cả bút toán đơn và bút toán tách thuế GTGT (TK 133, 3331).
              </p>
            </div>
          )}
        </div>
      </div>

      {allDone && (
        <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
          <div>
            <p className="font-semibold text-sm">Em đã hoàn tất toàn bộ bút toán định khoản!</p>
            <p className="text-xs text-slate-300 mt-0.5">
              Chuyển sang Màn 4 để nhập liệu trực tiếp lên Sổ Nhật ký chung trên phần mềm kế toán.
            </p>
          </div>
          <button
            type="button"
            onClick={onCompleteStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
          >
            Tiếp tục Màn 4
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
