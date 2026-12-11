import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  Database,
  Lightbulb,
  ArrowRight,
  FileSpreadsheet,
  PlusCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { STAGE_METADATA } from '../../data/accountingData';
import {
  AccountOption,
  ItemResult,
  JournalLine,
  PostedLedgerRow,
  Stage4LedgerTask,
} from '../../types/game';
import {
  compareJournalLinesOrderIndependent,
  formatJournalSummary,
  getDisplayTotalForTask,
  mergeAccountsWithReferencedCodes,
  normalizeExpectedJournal,
} from '../../utils/journalEntries';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';

interface Stage4Props {
  tasks: Stage4LedgerTask[];
  accounts: AccountOption[];
  companyName: string;
  results: Record<string, ItemResult>;
  postedRows: PostedLedgerRow[];
  disabled: boolean;
  onPostLedger: (result: ItemResult, row: PostedLedgerRow) => void;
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

export function Stage4LedgerPosting({
  tasks,
  accounts,
  companyName,
  results,
  postedRows,
  disabled,
  onPostLedger,
  onCompleteStage,
}: Stage4Props) {
  const firstPending = tasks.find((t) => !results[t.id]) || tasks[0];
  const [selectedTaskId, setSelectedTaskId] = useState<string>(firstPending?.id || '');
  const activeTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || tasks[0],
    [tasks, selectedTaskId]
  );

  const mergedAccounts = useMemo(
    () => mergeAccountsWithReferencedCodes(accounts, tasks),
    [accounts, tasks]
  );

  const expected = useMemo(
    () => (activeTask ? normalizeExpectedJournal(activeTask) : null),
    [activeTask]
  );

  const [entryDate, setEntryDate] = useState(activeTask?.date || '15/05/2026');
  const [voucherNo, setVoucherNo] = useState(activeTask?.voucherNo || '');
  const [description, setDescription] = useState(activeTask?.summary || '');

  // Single-line form state (legacy 100% compatible)
  const [debitCode, setDebitCode] = useState('');
  const [creditCode, setCreditCode] = useState('');
  const [amountInput, setAmountInput] = useState('');

  // Multi-line form state (VAT / compound ledger entries)
  const [debitRows, setDebitRows] = useState<EditableLine[]>([createEmptyLine('d')]);
  const [creditRows, setCreditRows] = useState<EditableLine[]>([createEmptyLine('c')]);

  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[4].briefing,
  });

  const perTaskMax = useMemo(
    () => (tasks.length > 0 ? Math.round((15 / tasks.length) * 100) / 100 : 0),
    [tasks.length]
  );

  const completedCount = tasks.filter((t) => Boolean(results[t.id])).length;
  const allDone = tasks.length > 0 && completedCount === tasks.length;
  const isPosted = activeTask ? Boolean(results[activeTask.id]) : false;

  const totalPostedAmount = postedRows.reduce((acc, r) => acc + r.amount, 0);

  const parseAmount = (val: string) => Number(val.replace(/[^\d]/g, '')) || 0;

  const multiTotalDebit = useMemo(
    () => debitRows.reduce((sum, r) => sum + parseAmount(r.amountInput), 0),
    [debitRows]
  );
  const multiTotalCredit = useMemo(
    () => creditRows.reduce((sum, r) => sum + parseAmount(r.amountInput), 0),
    [creditRows]
  );

  const loadTaskIntoForm = (task: Stage4LedgerTask) => {
    setSelectedTaskId(task.id);
    setEntryDate(task.date);
    setVoucherNo(task.voucherNo);
    setDescription(task.summary);
    setDebitCode('');
    setCreditCode('');
    setAmountInput('');
    setDebitRows([createEmptyLine('d')]);
    setCreditRows([createEmptyLine('c')]);
  };

  const handleSelectTask = (task: Stage4LedgerTask) => {
    soundEngine.playDocumentOpen();
    loadTaskIntoForm(task);
    if (results[task.id]) {
      setFeedback({
        mood: results[task.id].correct ? 'happy' : 'alert',
        message: `Nghiệp vụ ${task.voucherNo} đã được ghi nhận vào Sổ Nhật ký chung.`,
      });
    } else {
      const taskNorm = normalizeExpectedJournal(task);
      setFeedback({
        mood: 'neutral',
        message: taskNorm.isMultiLine
          ? `Đã chọn chứng từ ${task.voucherNo} (bút toán nhiều dòng). Hãy bấm "+ Thêm dòng Nợ" / "+ Thêm dòng Có" để nhập đủ các tài khoản và số tiền rồi nhấn "Ghi sổ".`
          : `Đã chọn chứng từ ${task.voucherNo}. Hãy kiểm tra các trường thông tin, chọn Tài khoản Nợ, Tài khoản Có và nhập Số tiền rồi nhấn "Ghi sổ".`,
      });
    }
  };

  const handleUseHint = () => {
    if (!activeTask || disabled || isPosted) return;
    setHintRevealed((prev) => ({ ...prev, [activeTask.id]: true }));
    setFeedback({
      mood: 'thinking',
      message: `Gợi ý ghi sổ (-50% điểm dòng này): ${activeTask.hintText}`,
    });
  };

  const handlePost = () => {
    if (!activeTask || !expected || disabled || isPosted) return;

    if (!entryDate.trim() || !voucherNo.trim() || !description.trim()) {
      setFeedback({
        mood: 'alert',
        message: 'Vui lòng điền đầy đủ Ngày ghi sổ, Số chứng từ và Diễn giải nghiệp vụ.',
      });
      return;
    }

    const voucherOk = voucherNo.trim().toUpperCase() === activeTask.voucherNo.toUpperCase();
    const usedHint = Boolean(hintRevealed[activeTask.id]);

    // MULTI-LINE LEDGER POSTING PATH
    if (expected.isMultiLine) {
      const parsedDebits: JournalLine[] = [];
      for (const r of debitRows) {
        const amt = parseAmount(r.amountInput);
        if (!r.accountCode || amt <= 0) {
          setFeedback({
            mood: 'alert',
            message: 'Vui lòng nhập đầy đủ Tài khoản và Số tiền (> 0) cho tất cả các dòng Nợ.',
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
            message: 'Vui lòng nhập đầy đủ Tài khoản và Số tiền (> 0) cho tất cả các dòng Có.',
          });
          return;
        }
        parsedCredits.push({ accountCode: r.accountCode, amount: amt });
      }

      if (multiTotalDebit !== multiTotalCredit) {
        setFeedback({
          mood: 'alert',
          message: `Tổng Nợ (${formatCurrencyVND(multiTotalDebit)}) chưa bằng Tổng Có (${formatCurrencyVND(multiTotalCredit)}). Hãy kiểm tra lại trước khi ghi sổ.`,
        });
        return;
      }

      const debitMatch = compareJournalLinesOrderIndependent(parsedDebits, expected.debitLines);
      const creditMatch = compareJournalLinesOrderIndependent(parsedCredits, expected.creditLines);
      const isCorrect = voucherOk && debitMatch && creditMatch;
      const pointsEarned = calculateItemPoints(perTaskMax, isCorrect, usedHint);

      const standardSummary = formatJournalSummary(expected.debitLines, expected.creditLines);

      onPostLedger(
        {
          itemId: activeTask.id,
          correct: isCorrect,
          hintUsed: usedHint,
          pointsEarned,
          maxPoints: perTaskMax,
          userAnswerSummary: `${voucherNo} | ${formatJournalSummary(parsedDebits, parsedCredits)}`,
          correctAnswerSummary: `${activeTask.voucherNo} | ${standardSummary}`,
        },
        {
          taskId: activeTask.id,
          date: entryDate.trim(),
          voucherNo: activeTask.voucherNo,
          description: description.trim(),
          debitAccount: expected.debitLines.map((l) => l.accountCode).join(', '),
          creditAccount: expected.creditLines.map((l) => l.accountCode).join(', '),
          amount: expected.totalAmount,
          debitLines: expected.debitLines,
          creditLines: expected.creditLines,
          isCorrect,
        }
      );

      if (isCorrect) {
        soundEngine.playLedgerPost();
        setFeedback({
          mood: 'happy',
          message: `Ghi sổ thành công! +${pointsEarned} điểm. Sổ Nhật ký chung đã cập nhật bút toán nhiều dòng ${activeTask.voucherNo}.`,
        });
      } else {
        soundEngine.playWrong();
        setFeedback({
          mood: 'alert',
          message: `Dữ liệu ghi sổ chưa khớp chứng từ (0 điểm). Hệ thống đã hiệu chỉnh lên sổ theo bút toán chuẩn: ${standardSummary} để đảm bảo cân đối sổ cái.`,
        });
      }

      const nextPending = tasks.find((t) => t.id !== activeTask.id && !results[t.id]);
      if (nextPending) loadTaskIntoForm(nextPending);
      return;
    }

    // CLASSIC SINGLE-LINE LEDGER POSTING PATH (100% COMPATIBLE)
    const cleanAmount = parseAmount(amountInput);
    if (!debitCode || !creditCode || !cleanAmount) {
      setFeedback({
        mood: 'alert',
        message: 'Vui lòng điền đầy đủ Ngày ghi sổ, Số chứng từ, Diễn giải, Tài khoản Nợ, Tài khoản Có và Số tiền.',
      });
      return;
    }

    const debitOk = debitCode === activeTask.correctDebit;
    const creditOk = creditCode === activeTask.correctCredit;
    const amountOk = cleanAmount === activeTask.correctAmount;
    const isCorrect = voucherOk && debitOk && creditOk && amountOk;

    const pointsEarned = calculateItemPoints(perTaskMax, isCorrect, usedHint);

    onPostLedger(
      {
        itemId: activeTask.id,
        correct: isCorrect,
        hintUsed: usedHint,
        pointsEarned,
        maxPoints: perTaskMax,
        userAnswerSummary: `${voucherNo} | Nợ ${debitCode} / Có ${creditCode} | ${formatCurrencyVND(cleanAmount)}`,
        correctAnswerSummary: `${activeTask.voucherNo} | Nợ ${activeTask.correctDebit} / Có ${activeTask.correctCredit} | ${formatCurrencyVND(activeTask.correctAmount)}`,
      },
      {
        taskId: activeTask.id,
        date: entryDate.trim(),
        voucherNo: activeTask.voucherNo,
        description: description.trim(),
        debitAccount: activeTask.correctDebit,
        creditAccount: activeTask.correctCredit,
        amount: activeTask.correctAmount,
        isCorrect,
      }
    );

    if (isCorrect) {
      soundEngine.playLedgerPost();
      setFeedback({
        mood: 'happy',
        message: `Ghi sổ thành công! +${pointsEarned} điểm. Sổ Nhật ký chung đã cập nhật bút toán ${activeTask.voucherNo}.`,
      });
    } else {
      soundEngine.playWrong();
      setFeedback({
        mood: 'alert',
        message: `Dữ liệu ghi sổ chưa khớp chứng từ (0 điểm). Hệ thống đã hiệu chỉnh lên sổ theo bút toán chuẩn: Nợ TK ${activeTask.correctDebit} / Có TK ${activeTask.correctCredit} – ${formatCurrencyVND(activeTask.correctAmount)} để đảm bảo cân đối sổ cái.`,
      });
    }

    const nextPending = tasks.find((t) => t.id !== activeTask.id && !results[t.id]);
    if (nextPending) loadTaskIntoForm(nextPending);
  };

  if (!activeTask || !expected) return null;

  const isMultiBalanced =
    multiTotalDebit > 0 && multiTotalCredit > 0 && multiTotalDebit === multiTotalCredit;

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="colleague"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      {/* Accounting Software Window Frame */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden soft-3d-surface">
        {/* Software Toolbar */}
        <div className="bg-[#0F2544] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#E2B13C]" />
            <span className="font-semibold text-sm">
              Phần mềm Kế toán {companyName} · Phân hệ Sổ Nhật ký chung
            </span>
          </div>
          <div className="text-xs text-slate-300 font-mono tabular-nums">
            Đã ghi sổ: {completedCount}/{tasks.length} bút toán · Tổng phát sinh:{' '}
            <span className="text-[#E2B13C] font-semibold">
              {formatCurrencyVND(totalPostedAmount)}
            </span>
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Queue of Pending Transactions */}
          <div className="lg:col-span-4 space-y-2.5">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Danh sách chứng từ chờ ghi sổ
            </h4>
            <div className="space-y-2">
              {tasks.map((task, idx) => {
                const res = results[task.id];
                const isSelected = task.id === activeTask.id;
                const taskTotal = getDisplayTotalForTask(task);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleSelectTask(task)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                        : 'bg-slate-50 hover:bg-slate-100 text-[#0F2544] border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="font-bold">
                          {String(idx + 1).padStart(2, '0')}. {task.voucherNo}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={isSelected ? 'text-blue-100' : 'text-slate-500'}>
                          {task.date}
                        </span>
                      </div>
                      <p className="text-xs mt-1 line-clamp-2 leading-snug">{task.summary}</p>
                      <div
                        className={`mt-1.5 pt-1.5 border-t flex items-baseline justify-between gap-2 text-xs ${
                          isSelected ? 'border-white/20' : 'border-slate-200/80'
                        }`}
                      >
                        <span className={isSelected ? 'text-blue-100' : 'text-slate-500'}>
                          Số tiền:
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            isSelected ? 'text-[#FFE28A]' : 'text-[#1D63B8]'
                          }`}
                        >
                          {formatCurrencyVND(taskTotal)}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 mt-0.5">
                      {res ? (
                        res.correct ? (
                          <CheckCircle2
                            className={`w-4 h-4 ${isSelected ? 'text-emerald-200' : 'text-emerald-600'}`}
                          />
                        ) : (
                          <XCircle
                            className={`w-4 h-4 ${isSelected ? 'text-rose-200' : 'text-rose-600'}`}
                          />
                        )
                      ) : (
                        <PlusCircle
                          className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Entry Form */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-sm font-bold text-[#0F2544]">
                    Nhập liệu bút toán: {activeTask.voucherNo}
                  </span>
                  <span className="text-xs text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Tổng giá trị chứng từ:{' '}
                    <strong className="font-mono text-sm text-[#1D63B8] tabular-nums">
                      {formatCurrencyVND(expected.totalAmount)}
                    </strong>
                  </span>
                </div>
                <span className="text-xs text-slate-500">
                  {isPosted
                    ? 'Đã ghi vào sổ'
                    : expected.isMultiLine
                      ? 'Bút toán nhiều dòng (Nợ/Có)'
                      : 'Chờ nhập tài khoản & số tiền'}
                </span>
              </div>

              {expected.isMultiLine ? (
                /* MULTI-LINE LEDGER ENTRY FORM */
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Ngày ghi sổ
                      </label>
                      <input
                        type="text"
                        disabled={disabled || isPosted}
                        value={entryDate}
                        onChange={(e) => setEntryDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Số chứng từ
                      </label>
                      <input
                        type="text"
                        disabled={disabled || isPosted}
                        value={voucherNo}
                        onChange={(e) => setVoucherNo(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Diễn giải nghiệp vụ
                    </label>
                    <input
                      type="text"
                      disabled={disabled || isPosted}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] disabled:bg-slate-100"
                    />
                  </div>

                  {/* Debit Lines */}
                  <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1D63B8]">
                        Các dòng Tài khoản Nợ
                      </span>
                      <button
                        type="button"
                        disabled={disabled || isPosted}
                        onClick={() => setDebitRows((prev) => [...prev, createEmptyLine('d')])}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 border border-[#1D63B8]/30 text-xs font-semibold text-[#1D63B8] disabled:opacity-50 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        + Thêm dòng Nợ
                      </button>
                    </div>
                    {debitRows.map((row, idx) => (
                      <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-7">
                          <select
                            disabled={disabled || isPosted}
                            value={row.accountCode}
                            onChange={(e) =>
                              setDebitRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, accountCode: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-[#0F2544] disabled:bg-slate-100"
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
                            disabled={disabled || isPosted}
                            placeholder="Số tiền Nợ"
                            value={row.amountInput}
                            onChange={(e) =>
                              setDebitRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, amountInput: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs sm:text-sm text-[#0F2544] tabular-nums disabled:bg-slate-100"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={disabled || isPosted || debitRows.length <= 1}
                            onClick={() =>
                              setDebitRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 disabled:opacity-30"
                            title="Xóa dòng Nợ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Credit Lines */}
                  <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F2544]">
                        Các dòng Tài khoản Có
                      </span>
                      <button
                        type="button"
                        disabled={disabled || isPosted}
                        onClick={() => setCreditRows((prev) => [...prev, createEmptyLine('c')])}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-[#0F2544] disabled:opacity-50 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        + Thêm dòng Có
                      </button>
                    </div>
                    {creditRows.map((row, idx) => (
                      <div key={row.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-7">
                          <select
                            disabled={disabled || isPosted}
                            value={row.accountCode}
                            onChange={(e) =>
                              setCreditRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, accountCode: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-[#0F2544] disabled:bg-slate-100"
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
                            disabled={disabled || isPosted}
                            placeholder="Số tiền Có"
                            value={row.amountInput}
                            onChange={(e) =>
                              setCreditRows((prev) =>
                                prev.map((r) =>
                                  r.id === row.id ? { ...r, amountInput: e.target.value } : r
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs sm:text-sm text-[#0F2544] tabular-nums disabled:bg-slate-100"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={disabled || isPosted || creditRows.length <= 1}
                            onClick={() =>
                              setCreditRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 disabled:opacity-30"
                            title="Xóa dòng Có"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Live Totals Bar */}
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                      isMultiBalanced
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
                      <span>
                        Tổng Nợ:{' '}
                        <strong className="text-[#1D63B8]">
                          {formatCurrencyVND(multiTotalDebit)}
                        </strong>
                      </span>
                      <span>
                        Tổng Có:{' '}
                        <strong className="text-[#0F2544]">
                          {formatCurrencyVND(multiTotalCredit)}
                        </strong>
                      </span>
                    </div>
                    <span
                      className={`font-semibold ${
                        isMultiBalanced
                          ? 'text-emerald-700'
                          : multiTotalDebit === 0 && multiTotalCredit === 0
                            ? 'text-slate-400'
                            : 'text-amber-700'
                      }`}
                    >
                      {isMultiBalanced
                        ? 'Cân đối Nợ = Có'
                        : multiTotalDebit === 0 && multiTotalCredit === 0
                          ? 'Chưa nhập số tiền'
                          : `Chênh lệch: ${formatCurrencyVND(Math.abs(multiTotalDebit - multiTotalCredit))}`}
                    </span>
                  </div>
                </>
              ) : (
                /* CLASSIC SINGLE-LINE LEDGER ENTRY FORM */
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Ngày ghi sổ
                      </label>
                      <input
                        type="text"
                        disabled={disabled || isPosted}
                        value={entryDate}
                        onChange={(e) => setEntryDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Số chứng từ
                      </label>
                      <input
                        type="text"
                        disabled={disabled || isPosted}
                        value={voucherNo}
                        onChange={(e) => setVoucherNo(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] disabled:bg-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Số tiền (VNĐ)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={disabled || isPosted}
                        placeholder="VD: 200000000"
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-[#0F2544] tabular-nums disabled:bg-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Diễn giải nghiệp vụ
                    </label>
                    <input
                      type="text"
                      disabled={disabled || isPosted}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] disabled:bg-slate-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Tài khoản Nợ
                      </label>
                      <select
                        disabled={disabled || isPosted}
                        value={debitCode}
                        onChange={(e) => setDebitCode(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] disabled:bg-slate-100"
                      >
                        <option value="">-- Chọn TK Nợ --</option>
                        {mergedAccounts.map((acc) => (
                          <option key={acc.code} value={acc.code}>
                            TK {acc.code} – {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Tài khoản Có
                      </label>
                      <select
                        disabled={disabled || isPosted}
                        value={creditCode}
                        onChange={(e) => setCreditCode(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2544] disabled:bg-slate-100"
                      >
                        <option value="">-- Chọn TK Có --</option>
                        {mergedAccounts.map((acc) => (
                          <option key={acc.code} value={acc.code}>
                            TK {acc.code} – {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={disabled || isPosted || Boolean(hintRevealed[activeTask.id])}
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-[#0F2544] whitespace-nowrap"
                >
                  <Lightbulb className="w-4 h-4 text-[#C69214]" />
                  {hintRevealed[activeTask.id] ? 'Đã xem gợi ý (-50%)' : 'Xem gợi ý'}
                </button>

                <button
                  type="button"
                  disabled={disabled || isPosted}
                  onClick={handlePost}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <Database className="w-4 h-4" />
                  Ghi sổ
                </button>
              </div>
            </div>

            {/* Live General Journal Ledger Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-bold text-[#0F2544]">
                  Sổ Nhật ký chung (Cập nhật trực tiếp)
                </h4>
                <span className="text-xs text-slate-500 tabular-nums">
                  {postedRows.length} bút toán đã ghi
                </span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Ngày ghi sổ</th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Số chứng từ</th>
                      <th className="py-2.5 px-3 font-semibold">Diễn giải</th>
                      <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">
                        TK Nợ
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">
                        TK Có
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Số tiền
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {postedRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Chưa có bút toán nào được ghi sổ. Chọn chứng từ bên trái và nhấn "Ghi sổ".
                        </td>
                      </tr>
                    ) : (
                      <AnimatePresence initial={false}>
                        {postedRows.map((row) => {
                          const hasMulti =
                            (row.debitLines && row.debitLines.length > 0) ||
                            (row.creditLines && row.creditLines.length > 0);
                          return (
                            <motion.tr
                              key={row.taskId}
                              initial={{ opacity: 0, backgroundColor: '#DBEAFE' }}
                              animate={{ opacity: 1, backgroundColor: '#FFFFFF' }}
                              transition={{ duration: 0.55 }}
                              className="hover:bg-slate-50 align-top"
                            >
                              <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                                {row.date}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-[#0F2544] whitespace-nowrap">
                                {row.voucherNo}
                              </td>
                              <td className="py-2.5 px-3 text-slate-700">{row.description}</td>
                              <td className="py-2.5 px-3 font-mono font-bold text-center text-[#1D63B8]">
                                {hasMulti && row.debitLines ? (
                                  <div className="space-y-0.5">
                                    {row.debitLines.map((l, i) => (
                                      <div key={i}>{l.accountCode}</div>
                                    ))}
                                  </div>
                                ) : (
                                  row.debitAccount
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-center text-[#0F2544]">
                                {hasMulti && row.creditLines ? (
                                  <div className="space-y-0.5">
                                    {row.creditLines.map((l, i) => (
                                      <div key={i}>{l.accountCode}</div>
                                    ))}
                                  </div>
                                ) : (
                                  row.creditAccount
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-right text-[#0F2544] whitespace-nowrap tabular-nums">
                                {hasMulti && row.debitLines && row.creditLines ? (
                                  <div className="space-y-0.5">
                                    {row.debitLines.map((l, i) => (
                                      <div key={`dl-${i}`} className="text-[#1D63B8]">
                                        Nợ: {formatCurrencyVND(l.amount)}
                                      </div>
                                    ))}
                                    {row.creditLines.map((l, i) => (
                                      <div key={`cl-${i}`} className="text-slate-700">
                                        Có: {formatCurrencyVND(l.amount)}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  formatCurrencyVND(row.amount)
                                )}
                              </td>
                            </motion.tr>
                          );
                        })}
                      </AnimatePresence>
                    )}
                  </tbody>
                  {postedRows.length > 0 && (
                    <tfoot>
                      <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-[#0F2544]">
                        <td colSpan={5} className="py-2.5 px-3 text-right">
                          Tổng cộng số phát sinh đã ghi sổ:
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#1D63B8] tabular-nums whitespace-nowrap">
                          {formatCurrencyVND(totalPostedAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {allDone && (
        <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
          <div>
            <p className="font-semibold text-sm">
              Hoàn tất ghi Sổ Nhật ký chung ({postedRows.length} bút toán cân đối Nợ/Có)!
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Tiếp theo: Màn 5 – Đối chiếu số liệu giữa sổ kế toán, quỹ tiền mặt và ngân hàng.
            </p>
          </div>
          <button
            type="button"
            onClick={onCompleteStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
          >
            Tiếp tục Màn 5
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
