import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Lightbulb,
  ArrowRight,
  ClipboardCheck,
  AlertTriangle,
} from 'lucide-react';
import { STAGE_METADATA } from '../../data/accountingData';
import { ItemResult, Stage2Case } from '../../types/game';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';

interface Stage2Props {
  cases: Stage2Case[];
  companyName: string;
  results: Record<string, ItemResult>;
  disabled: boolean;
  onRecordResult: (result: ItemResult) => void;
  onCompleteStage: () => void;
}

const AUDIT_CHECKS = [
  'Ngày lập chứng từ',
  'Số tiền bằng số & bằng chữ',
  'Nội dung nghiệp vụ',
  'Thông tin & MST đơn vị liên quan',
  'Chữ ký người lập, Kế toán trưởng & Giám đốc',
];

export function Stage2InspectDocs({
  cases,
  companyName,
  results,
  disabled,
  onRecordResult,
  onCompleteStage,
}: Stage2Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [checkedFields, setCheckedFields] = useState<Record<string, boolean>>({});
  const [verdict, setVerdict] = useState<'valid' | 'error' | ''>('');
  const [errorReason, setErrorReason] = useState('');
  const [actionChoice, setActionChoice] = useState('');
  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[2].briefing,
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
    setCheckedFields({});
    setVerdict('');
    setErrorReason('');
    setActionChoice('');
    const target = cases[idx];
    if (target && results[target.id]) {
      setFeedback({
        mood: results[target.id].correct ? 'happy' : 'alert',
        message: target.explanation,
      });
    } else if (target) {
      setFeedback({
        mood: 'neutral',
        message: `Đang thẩm định tình huống ${idx + 1}: ${target.voucherNo} (${target.voucherType}). Hãy soi kỹ từng trường thông tin trước khi kết luận.`,
      });
    }
  };

  const toggleAuditField = (label: string) => {
    setCheckedFields((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const handleUseHint = () => {
    if (!activeCase || disabled || existingResult) return;
    setHintRevealed((prev) => ({ ...prev, [activeCase.id]: true }));
    setFeedback({
      mood: 'thinking',
      message: `Gợi ý kiểm soát (-50% điểm tình huống này): ${activeCase.hint}`,
    });
  };

  const handleCheck = () => {
    if (!activeCase || disabled || existingResult) return;
    if (!verdict || !errorReason || !actionChoice) {
      setFeedback({
        mood: 'alert',
        message:
          'Vui lòng hoàn thành đủ 3 lựa chọn: Kết luận tính hợp lệ, Xác định tình trạng/lỗi và Hướng xử lý nghiệp vụ.',
      });
      return;
    }

    const verdictOk =
      (verdict === 'valid' && activeCase.isValid) ||
      (verdict === 'error' && !activeCase.isValid);
    const reasonOk = errorReason === activeCase.correctErrorType;
    const actionOk = actionChoice === activeCase.correctAction;
    const isCorrect = verdictOk && reasonOk && actionOk;

    const usedHint = Boolean(hintRevealed[activeCase.id]);
    const pointsEarned = calculateItemPoints(perCaseMax, isCorrect, usedHint);

    onRecordResult({
      itemId: activeCase.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perCaseMax,
      userAnswerSummary: `${verdict === 'valid' ? 'Hợp lệ' : 'Có lỗi'} | ${errorReason}`,
      correctAnswerSummary: `${activeCase.isValid ? 'Hợp lệ' : 'Phát hiện lỗi'} | ${activeCase.correctErrorType} | ${activeCase.correctAction}`,
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Rất cẩn thận! +${pointsEarned} điểm. ${activeCase.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      setFeedback({
        mood: 'alert',
        message: `Kết luận kiểm tra chưa chính xác (0 điểm). Đáp án đúng: ${activeCase.correctErrorType} — ${activeCase.correctAction}.`,
      });
    }
  };

  if (!activeCase) return null;

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="chief"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      {/* Case Switcher Tabs */}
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
                Tình huống {idx + 1}: {c.voucherNo}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Detailed Voucher Under Audit */}
        <motion.div
          key={activeCase.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6 paper-voucher bg-white border border-slate-300 rounded-xl p-5 soft-3d-surface space-y-4"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">{companyName}</p>
              <h3 className="text-lg font-bold text-[#0F2544]">{activeCase.voucherType}</h3>
            </div>
            <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
              <div className="font-bold text-[#0F2544]">Số: {activeCase.voucherNo}</div>
              <div>Ngày: {activeCase.date}</div>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Đơn vị liên quan</dt>
              <dd className="col-span-2 font-semibold text-[#0F2544]">{activeCase.partnerName}</dd>
            </div>
            <div className="py-2.5 grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Mã số thuế</dt>
              <dd className="col-span-2 font-mono text-[#0F2544]">{activeCase.partnerTaxCode}</dd>
            </div>
            <div className="py-2.5 grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Nội dung</dt>
              <dd className="col-span-2 text-[#0F2544]">{activeCase.description}</dd>
            </div>
            <div className="py-2.5 grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Số tiền (bằng số)</dt>
              <dd className="col-span-2 font-mono font-bold text-[#1D63B8] tabular-nums">
                {formatCurrencyVND(activeCase.amountNumber)}
              </dd>
            </div>
            <div className="py-2.5 grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Số tiền (bằng chữ)</dt>
              <dd className="col-span-2 italic text-[#0F2544] font-medium">
                {activeCase.amountText}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-dashed border-slate-300 text-xs">
            <div className="bg-slate-50 rounded-lg p-2.5 text-center">
              <div className="text-slate-500 mb-1">Người lập phiếu</div>
              <div className="font-semibold text-[#0F2544]">{activeCase.preparedBy}</div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 text-center">
              <div className="text-slate-500 mb-1">Kế toán trưởng</div>
              <div
                className={`font-semibold ${
                  activeCase.chiefAccountantSign.includes('CHƯA')
                    ? 'text-rose-700'
                    : 'text-[#0F2544]'
                }`}
              >
                {activeCase.chiefAccountantSign}
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 text-center">
              <div className="text-slate-500 mb-1">Giám đốc / Giao nhận</div>
              <div className="font-semibold text-[#0F2544]">{activeCase.directorSign}</div>
            </div>
          </div>

          {/* Interactive self-audit checklist */}
          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-[#1D63B8]" />
              Danh mục đối soát nhanh (tích chọn mục em đã soi kỹ):
            </p>
            <div className="flex flex-wrap gap-2">
              {AUDIT_CHECKS.map((item) => {
                const checked = Boolean(checkedFields[item]);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAuditField(item)}
                    className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors ${
                      checked
                        ? 'bg-[#0F2544] text-white border-[#0F2544]'
                        : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {checked ? '✓ ' : ''}
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Right: Inspection Decision Panel */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="text-base font-bold text-[#0F2544]">Phiếu thẩm định chứng từ</h4>
            <ShieldCheck className="w-5 h-5 text-[#1D63B8]" />
          </div>

          {existingResult ? (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-lg border ${
                  existingResult.correct
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-900'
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
                      ? `Thẩm định chính xác (+${existingResult.pointsEarned}/${existingResult.maxPoints} điểm)`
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
                  Kiểm tra tình huống tiếp theo
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCompleteStage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Hoàn thành Màn 2 & Sang Màn 3 (Định khoản)
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                  1. Kết luận chung về chứng từ này
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setVerdict('valid')}
                    className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                      verdict === 'valid'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Chứng từ hợp lệ
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setVerdict('error')}
                    className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors ${
                      verdict === 'error'
                        ? 'bg-rose-700 text-white border-rose-700'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    Đánh dấu lỗi cần xử lý
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                  2. Chi tiết phát hiện khi kiểm tra
                </label>
                <div className="space-y-2">
                  {activeCase.errorTypeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setErrorReason(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                        errorReason === opt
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
                  3. Đề xuất biện pháp xử lý của kế toán viên
                </label>
                <div className="space-y-2">
                  {activeCase.actionOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setActionChoice(opt)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                        actionChoice === opt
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
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-[#0F2544] transition-colors whitespace-nowrap"
                >
                  <Lightbulb className="w-4 h-4 text-[#C69214]" />
                  {hintRevealed[activeCase.id] ? 'Đã xem gợi ý (-50% điểm)' : 'Xem gợi ý'}
                </button>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleCheck}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  Kiểm tra & Xác nhận
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {allDone && (
        <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
          <div>
            <p className="font-semibold text-sm">Hoàn tất kiểm tra 3 bộ chứng từ quan trọng!</p>
            <p className="text-xs text-slate-300 mt-0.5">
              Các chứng từ hợp lệ đã sẵn sàng cho bước trọng tâm: Định khoản nghiệp vụ (30 điểm).
            </p>
          </div>
          <button
            type="button"
            onClick={onCompleteStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
          >
            Tiếp tục Màn 3
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
