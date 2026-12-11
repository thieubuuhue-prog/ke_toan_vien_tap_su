import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  Scale,
  Lightbulb,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { STAGE_METADATA } from '../../data/accountingData';
import { ItemResult, Stage5ReconciliationCase } from '../../types/game';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';

interface Stage5Props {
  cases: Stage5ReconciliationCase[];
  companyName: string;
  results: Record<string, ItemResult>;
  disabled: boolean;
  onRecordResult: (result: ItemResult) => void;
  onCompleteStage: () => void;
}

export function Stage5Reconciliation({
  cases,
  companyName,
  results,
  disabled,
  onRecordResult,
  onCompleteStage,
}: Stage5Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [diffInput, setDiffInput] = useState('');
  const [causeChoice, setCauseChoice] = useState('');
  const [resolutionChoice, setResolutionChoice] = useState('');
  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[5].briefing,
  });

  const activeCase = cases[activeIndex] || cases[0];
  const perCaseMax = useMemo(
    () => (cases.length > 0 ? Math.round((15 / cases.length) * 100) / 100 : 0),
    [cases.length]
  );

  const completedCount = cases.filter((c) => Boolean(results[c.id])).length;
  const allDone = cases.length > 0 && completedCount === cases.length;
  const existingResult = activeCase ? results[activeCase.id] : undefined;

  const switchCase = (idx: number) => {
    soundEngine.playDocumentOpen();
    setActiveIndex(idx);
    setDiffInput('');
    setCauseChoice('');
    setResolutionChoice('');
    const target = cases[idx];
    if (target && results[target.id]) {
      setFeedback({
        mood: results[target.id].correct ? 'happy' : 'alert',
        message: target.explanation,
      });
    } else if (target) {
      setFeedback({
        mood: 'neutral',
        message: `${target.title}. Hãy so sánh bảng số liệu bên trái để tìm chính xác khoản chênh lệch và nguyên nhân.`,
      });
    }
  };

  const handleUseHint = () => {
    if (!activeCase || disabled || existingResult) return;
    setHintRevealed((prev) => ({ ...prev, [activeCase.id]: true }));
    setFeedback({
      mood: 'thinking',
      message: `Gợi ý đối chiếu (-50% điểm tình huống này): ${activeCase.hint}`,
    });
  };

  const handleVerify = () => {
    if (!activeCase || disabled || existingResult) return;
    const cleanDiff = Math.abs(Number(diffInput.replace(/[^\d]/g, '')));
    if (!cleanDiff || !causeChoice || !resolutionChoice) {
      setFeedback({
        mood: 'alert',
        message:
          'Vui lòng nhập Số tiền chênh lệch, chọn Nguyên nhân và chọn Phương án xử lý phù hợp.',
      });
      return;
    }

    const diffOk = cleanDiff === activeCase.correctDifference;
    const causeOk = causeChoice === activeCase.correctCause;
    const resOk = resolutionChoice === activeCase.correctResolution;
    const isCorrect = diffOk && causeOk && resOk;

    const usedHint = Boolean(hintRevealed[activeCase.id]);
    const pointsEarned = calculateItemPoints(perCaseMax, isCorrect, usedHint);

    onRecordResult({
      itemId: activeCase.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perCaseMax,
      userAnswerSummary: `Chênh lệch ${formatCurrencyVND(cleanDiff)} | ${causeChoice}`,
      correctAnswerSummary: `Chênh lệch ${formatCurrencyVND(activeCase.correctDifference)} | ${activeCase.correctCause} | ${activeCase.correctResolution}`,
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Đối chiếu chính xác! +${pointsEarned} điểm. ${activeCase.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      setFeedback({
        mood: 'alert',
        message: `Kết quả đối chiếu chưa chính xác (0 điểm). Khoản chênh lệch đúng là ${formatCurrencyVND(activeCase.correctDifference)}. ${activeCase.explanation}`,
      });
    }
  };

  if (!activeCase) return null;

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="partner"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      {/* Case Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
        {cases.map((c, idx) => {
          const res = results[c.id];
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => switchCase(idx)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#0F2544] text-white'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
            >
              <span>
                Đối chiếu {idx + 1}: {c.accountLabel.split('–')[0].trim()}
              </span>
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

      {/* 3-Column Balance Comparison Strip */}
      <motion.div
        key={activeCase.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
          <div className="text-xs text-slate-500">Số dư theo Sổ kế toán</div>
          <div className="text-xl font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
            {formatCurrencyVND(activeCase.ledgerBalance)}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{activeCase.accountLabel}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
          <div className="text-xs text-slate-500">Số liệu theo Chứng từ hợp lệ</div>
          <div className="text-xl font-mono font-bold text-[#1D63B8] mt-1 tabular-nums">
            {formatCurrencyVND(activeCase.voucherTotal)}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Tổng hợp bộ chứng từ gốc</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
          <div className="text-xs text-slate-500">{activeCase.externalSourceLabel}</div>
          <div className="text-xl font-mono font-bold text-[#A87A0E] mt-1 tabular-nums">
            {formatCurrencyVND(activeCase.externalBalance)}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Số liệu đối chiếu độc lập</div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Detailed Line-by-Line Comparison Table */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#0F2544]">{activeCase.title}</h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{activeCase.context}</p>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                  <th className="py-2.5 px-3 font-semibold">Khoản mục đối chiếu</th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                    Sổ kế toán
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                    Đối chiếu thực tế
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeCase.comparisonRows.map((row, idx) => {
                  const isHighlight = Boolean(row.note);
                  const isLast = idx === activeCase.comparisonRows.length - 1;
                  return (
                    <tr
                      key={row.label}
                      className={
                        isLast
                          ? 'bg-slate-50 font-semibold text-[#0F2544]'
                          : isHighlight
                            ? 'bg-amber-50/60'
                            : 'bg-white'
                      }
                    >
                      <td className="py-2.5 px-3">
                        <div className="text-[#0F2544]">{row.label}</div>
                        {row.note && (
                          <div className="text-[11px] text-amber-800 mt-0.5">{row.note}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap tabular-nums">
                        {row.ledgerValue}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-right whitespace-nowrap tabular-nums">
                        {row.externalValue}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Reconciliation Analysis Form */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-base font-bold text-[#0F2544]">Biên bản xác định chênh lệch</h4>
            <Scale className="w-5 h-5 text-[#1D63B8]" />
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
                      ? `Đối chiếu thành công (+${existingResult.pointsEarned}/${existingResult.maxPoints} điểm)`
                      : `Chưa chính xác (0/${existingResult.maxPoints} điểm)`}
                  </span>
                </div>
                <p className="text-xs mt-2 leading-relaxed">{activeCase.explanation}</p>
              </div>

              {!allDone ? (
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = cases.findIndex((c) => !results[c.id]);
                    if (nextIdx >= 0) switchCase(nextIdx);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Đối chiếu tình huống tiếp theo
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCompleteStage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Hoàn thành Màn 5 & Sang Màn 6 (Báo cáo)
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <>
              <div>
                <label
                  htmlFor="stage5-diff"
                  className="block text-sm font-semibold text-[#0F2544] mb-1.5"
                >
                  1. Khoản tiền chênh lệch tuyệt đối (VNĐ)
                </label>
                <input
                  id="stage5-diff"
                  type="text"
                  inputMode="numeric"
                  disabled={disabled}
                  placeholder="Nhập số tiền chênh lệch (VD: 2000000)"
                  value={diffInput}
                  onChange={(e) => setDiffInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F2544] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                  2. Xác định nguyên nhân gây chênh lệch
                </label>
                <div className="space-y-2">
                  {activeCase.causeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setCauseChoice(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                        causeChoice === opt
                          ? 'bg-[#0F2544] text-white border-[#0F2544]'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                  3. Chọn phương án xử lý kế toán phù hợp
                </label>
                <div className="space-y-2">
                  {activeCase.resolutionOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setResolutionChoice(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                        resolutionChoice === opt
                          ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={disabled || Boolean(hintRevealed[activeCase.id])}
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-[#0F2544] whitespace-nowrap"
                >
                  <Lightbulb className="w-4 h-4 text-[#C69214]" />
                  {hintRevealed[activeCase.id] ? 'Đã mở gợi ý (-50% điểm)' : 'Xem gợi ý'}
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleVerify}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Đối chiếu & Xác nhận
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {allDone && (
        <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
          <div>
            <p className="font-semibold text-sm">
              Đã hoàn thành đối chiếu Quỹ tiền mặt, Sổ phụ Ngân hàng và Công nợ!
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Vào phòng Kế toán trưởng để hoàn tất Màn 6: Lập báo cáo tổng hợp và bảo vệ kết quả.
            </p>
          </div>
          <button
            type="button"
            onClick={onCompleteStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
          >
            Tiếp tục Màn 6
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
