import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  BarChart3,
  Lightbulb,
  Award,
  MessageSquareQuote,
} from 'lucide-react';
import { STAGE_METADATA } from '../../data/accountingData';
import {
  ActiveGameState,
  ItemResult,
  Stage4LedgerTask,
  Stage5ReconciliationCase,
  Stage6DefenseQuestion,
  Stage6ReportMetric,
  WorkDayDataset,
} from '../../types/game';
import { normalizeExpectedJournal } from '../../utils/journalEntries';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';
import { WorkDaySummaryCard } from '../WorkDaySummaryCard';

interface Stage6Props {
  metrics: Stage6ReportMetric[];
  questions: Stage6DefenseQuestion[];
  stage4Tasks: Stage4LedgerTask[];
  stage5Cases: Stage5ReconciliationCase[];
  companyName: string;
  workDate: string;
  topic?: string;
  game?: ActiveGameState;
  workDay?: WorkDayDataset;
  results: Record<string, ItemResult>;
  disabled: boolean;
  onRecordResult: (result: ItemResult) => void;
  onFinishGame: () => void;
}

export function Stage6ReportDefense({
  metrics,
  questions,
  stage4Tasks,
  stage5Cases,
  companyName,
  workDate,
  topic,
  game,
  workDay,
  results,
  disabled,
  onRecordResult,
  onFinishGame,
}: Stage6Props) {
  const [selectedMetrics, setSelectedMetrics] = useState<Record<string, number>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[6].briefing,
  });

  const totalItemsCount = metrics.length + questions.length;
  const perItemMax = useMemo(
    () => (totalItemsCount > 0 ? Math.round((15 / totalItemsCount) * 100) / 100 : 0),
    [totalItemsCount]
  );

  const metricsDone = metrics.every((m) => Boolean(results[m.id]));
  const questionsDone = questions.every((q) => Boolean(results[q.id]));
  const allDone = totalItemsCount > 0 && metricsDone && questionsDone;

  const handleConfirmMetric = (metric: Stage6ReportMetric) => {
    if (disabled || results[metric.id]) return;
    const chosen = selectedMetrics[metric.id];
    if (chosen === undefined) {
      setFeedback({
        mood: 'alert',
        message: `Hãy chọn giá trị tổng hợp cho chỉ tiêu "${metric.label}" trước khi xác nhận.`,
      });
      return;
    }

    const isCorrect = chosen === metric.correctValue;
    const usedHint = Boolean(hintRevealed[metric.id]);
    const pointsEarned = calculateItemPoints(perItemMax, isCorrect, usedHint);

    onRecordResult({
      itemId: metric.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perItemMax,
      userAnswerSummary: formatCurrencyVND(chosen),
      correctAnswerSummary: formatCurrencyVND(metric.correctValue),
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Tổng hợp chính xác! +${pointsEarned} điểm. ${metric.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      setFeedback({
        mood: 'alert',
        message: `Chưa chính xác (0 điểm). ${metric.explanation}`,
      });
    }
  };

  const handleConfirmQuestion = (q: Stage6DefenseQuestion) => {
    if (disabled || results[q.id]) return;
    const chosenIdx = selectedAnswers[q.id];
    if (chosenIdx === undefined) {
      setFeedback({
        mood: 'alert',
        message: 'Hãy chọn phương án trả lời trước khi xác nhận với Kế toán trưởng.',
      });
      return;
    }

    const isCorrect = chosenIdx === q.correctIndex;
    const usedHint = Boolean(hintRevealed[q.id]);
    const pointsEarned = calculateItemPoints(perItemMax, isCorrect, usedHint);

    onRecordResult({
      itemId: q.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perItemMax,
      userAnswerSummary: q.options[chosenIdx],
      correctAnswerSummary: q.options[q.correctIndex],
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Lập luận sắc bén! +${pointsEarned} điểm. ${q.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      setFeedback({
        mood: 'alert',
        message: `Câu trả lời chưa thuyết phục (0 điểm). ${q.explanation}`,
      });
    }
  };

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="chief"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      {/* Quick Reference Summary of Day's Ledger & Reconciled Figures */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-[#0F2544]">
            Bảng tổng hợp số liệu đã khóa sổ & đối chiếu ({companyName})
          </h3>
          <span className="text-xs font-mono text-slate-600 tabular-nums">
            Ngày {workDate}
            {topic ? ` · ${topic}` : ''}
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-50 rounded-lg p-3 lg:col-span-2">
            <div className="text-slate-500 font-semibold">
              Bút toán đã ghi Sổ Nhật ký chung trong ngày ({stage4Tasks.length} bút toán)
            </div>
            {stage4Tasks.length === 0 ? (
              <p className="text-slate-500 mt-1">Chưa có dữ liệu bút toán ghi sổ cho ngày này.</p>
            ) : (
              <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 font-mono text-slate-700 tabular-nums">
                {stage4Tasks.map((t) => {
                  const norm = normalizeExpectedJournal(t);
                  const dStr = norm.debitLines.map((l) => l.accountCode).join(', ');
                  const cStr = norm.creditLines.map((l) => l.accountCode).join(', ');
                  return (
                    <div
                      key={t.id}
                      className="truncate"
                      title={`${t.summary} — Nợ ${dStr}/Có ${cStr}: ${formatCurrencyVND(norm.totalAmount)}`}
                    >
                      • Nợ {dStr} / Có {cStr}:{' '}
                      <span className="font-semibold text-[#0F2544]">
                        {formatCurrencyVND(norm.totalAmount)}
                      </span>{' '}
                      <span className="font-sans text-slate-500">({t.voucherNo})</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-slate-500 font-semibold">
              Số liệu thực tế sau đối chiếu ({stage5Cases.length} mục)
            </div>
            {stage5Cases.length === 0 ? (
              <p className="text-slate-600 mt-1 leading-relaxed">
                Đối chiếu kỹ chứng từ gốc, bút toán định khoản và số dư cuối ngày trước khi khóa sổ.
              </p>
            ) : (
              <div className="font-mono text-slate-700 mt-1.5 space-y-1 tabular-nums">
                {stage5Cases.map((c) => (
                  <div key={c.id} className="flex items-baseline justify-between gap-2">
                    <span className="font-sans text-slate-600 truncate" title={c.accountLabel}>
                      • {c.accountLabel}:
                    </span>
                    <span className="font-semibold text-[#0F2544] shrink-0">
                      {formatCurrencyVND(c.externalBalance)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Part A: Summary Report Indicators */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#1D63B8]" />
            <h3 className="text-base font-bold text-[#0F2544]">
              Phần 1: Lập Báo cáo tổng hợp cuối ngày
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {metrics.filter((m) => Boolean(results[m.id])).length}/{metrics.length} chỉ tiêu
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {metrics.map((metric, idx) => {
            const res = results[metric.id];
            const chosen = selectedMetrics[metric.id];
            const hintOpen = Boolean(hintRevealed[metric.id]);
            return (
              <div
                key={metric.id}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0F2544]">
                      Chỉ tiêu {idx + 1}: {metric.label}
                    </p>
                    {res &&
                      (res.correct ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      ))}
                  </div>

                  {hintOpen && (
                    <p className="text-xs text-[#A87A0E] mt-1.5">
                      Gợi ý (-50%): {metric.formulaHint}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3">
                    {metric.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled || Boolean(res)}
                        onClick={() =>
                          setSelectedMetrics((prev) => ({ ...prev, [metric.id]: opt }))
                        }
                        className={`px-2.5 py-2 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                          res
                            ? opt === metric.correctValue
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : chosen === opt
                                ? 'bg-rose-700 text-white border-rose-700'
                                : 'bg-white text-slate-400 border-slate-200'
                            : chosen === opt
                              ? 'bg-[#0F2544] text-white border-[#0F2544]'
                              : 'bg-white hover:bg-slate-100 text-[#0F2544] border-slate-200'
                        }`}
                      >
                        {formatCurrencyVND(opt)}
                      </button>
                    ))}
                  </div>
                </div>

                {!res ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      disabled={disabled || hintOpen}
                      onClick={() => {
                        setHintRevealed((prev) => ({ ...prev, [metric.id]: true }));
                        setFeedback({
                          mood: 'thinking',
                          message: `Gợi ý chỉ tiêu ${idx + 1}: ${metric.formulaHint}`,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2544] disabled:opacity-50"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#C69214]" />
                      {hintOpen ? 'Đã mở gợi ý' : 'Xem gợi ý'}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleConfirmMetric(metric)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Xác nhận chỉ tiêu
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-200/70">
                    {metric.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Part B: 2 Situational Defense Questions from Chief Accountant */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-[#A87A0E]" />
            <h3 className="text-base font-bold text-[#0F2544]">
              Phần 2: Bảo vệ kết quả trước Kế toán trưởng
            </h3>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {questions.filter((q) => Boolean(results[q.id])).length}/{questions.length} câu hỏi
          </span>
        </div>

        <div className="space-y-4">
          {questions.map((q, idx) => {
            const res = results[q.id];
            const chosenIdx = selectedAnswers[q.id];
            const hintOpen = Boolean(hintRevealed[q.id]);
            return (
              <div
                key={q.id}
                className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      Câu hỏi bảo vệ {idx + 1} · {q.contextNote}
                    </div>
                    <p className="text-sm font-semibold text-[#0F2544] leading-relaxed">
                      {q.question}
                    </p>
                  </div>
                  {res &&
                    (res.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    ))}
                </div>

                {hintOpen && (
                  <p className="text-xs text-[#A87A0E]">Gợi ý (-50%): {q.hint}</p>
                )}

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled || Boolean(res)}
                      onClick={() =>
                        setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors ${
                        res
                          ? optIdx === q.correctIndex
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium'
                            : chosenIdx === optIdx
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-400'
                          : chosenIdx === optIdx
                            ? 'bg-[#0F2544] text-white border-[#0F2544]'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {!res ? (
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      type="button"
                      disabled={disabled || hintOpen}
                      onClick={() => {
                        setHintRevealed((prev) => ({ ...prev, [q.id]: true }));
                        setFeedback({
                          mood: 'thinking',
                          message: `Gợi ý câu hỏi ${idx + 1}: ${q.hint}`,
                        });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F2544] disabled:opacity-50"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-[#C69214]" />
                      {hintOpen ? 'Đã mở gợi ý' : 'Xem gợi ý'}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleConfirmQuestion(q)}
                      className="px-4 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Trả lời Kế toán trưởng
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-200/70">
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 1-Day Work Summary Box upon completing Stage 6 */}
      {allDone && game && workDay && (
        <WorkDaySummaryCard game={game} workDay={workDay} compact />
      )}

      {/* Final Submission Bar */}
      <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
        <div>
          <p className="font-semibold text-sm">
            {allDone
              ? 'Toàn bộ chỉ tiêu báo cáo và câu hỏi bảo vệ đã hoàn tất!'
              : 'Hãy hoàn thành đủ các chỉ tiêu báo cáo và 2 câu hỏi tình huống để nộp báo cáo cuối ngày.'}
          </p>
          <p className="text-xs text-slate-300 mt-0.5">
            Sau khi nộp, Kế toán trưởng sẽ tổng kết điểm số và cấp Giấy chứng nhận điện tử.
          </p>
        </div>
        <button
          type="button"
          disabled={!allDone}
          onClick={onFinishGame}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] disabled:opacity-40 text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
        >
          <Award className="w-4 h-4" />
          Nộp báo cáo & Xem kết quả
        </button>
      </div>
    </div>
  );
}
