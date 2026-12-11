import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  FileText,
  Lightbulb,
  FolderCheck,
  AlertTriangle,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { DOCUMENT_GROUPS, STAGE_METADATA } from '../../data/accountingData';
import { DocumentGroup, ItemResult, Stage1Document } from '../../types/game';
import { calculateItemPoints, formatCurrencyVND } from '../../utils/scoring';
import { soundEngine } from '../../utils/sound';
import { CharacterDialog } from '../CharacterDialog';

interface Stage1Props {
  docs: Stage1Document[];
  companyName: string;
  results: Record<string, ItemResult>;
  disabled: boolean;
  onRecordResult: (result: ItemResult) => void;
  onCompleteStage: () => void;
}

export function Stage1ReceiveDocs({
  docs,
  companyName,
  results,
  disabled,
  onRecordResult,
  onCompleteStage,
}: Stage1Props) {
  const [selectedId, setSelectedId] = useState<string>(docs[0]?.id || '');
  const [groupChoice, setGroupChoice] = useState<DocumentGroup | ''>('');
  const [txChoice, setTxChoice] = useState<string>('');
  const [validityChoice, setValidityChoice] = useState<'valid' | 'defect' | ''>('');
  const [hintRevealed, setHintRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{
    mood: 'neutral' | 'happy' | 'alert' | 'thinking';
    message: string;
  }>({
    mood: 'neutral',
    message: STAGE_METADATA[1].briefing,
  });

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === selectedId) || docs[0],
    [docs, selectedId]
  );

  const perItemMax = useMemo(
    () => (docs.length > 0 ? Math.round((10 / docs.length) * 100) / 100 : 0),
    [docs.length]
  );

  const completedCount = docs.filter((d) => Boolean(results[d.id])).length;
  const allProcessed = docs.length > 0 && completedCount === docs.length;
  const existingResult = activeDoc ? results[activeDoc.id] : undefined;

  const handleSelectDoc = (doc: Stage1Document) => {
    soundEngine.playDocumentOpen();
    setSelectedId(doc.id);
    setGroupChoice('');
    setTxChoice('');
    setValidityChoice('');
    if (results[doc.id]) {
      setFeedback({
        mood: results[doc.id].correct ? 'happy' : 'alert',
        message: doc.explanation,
      });
    } else {
      setFeedback({
        mood: 'neutral',
        message: `Đang xem chứng từ ${doc.voucherNo} (${doc.title}). Hãy kiểm tra đầy đủ các thông tin và phân loại chính xác nhé.`,
      });
    }
  };

  const handleUseHint = () => {
    if (!activeDoc || disabled || existingResult) return;
    setHintRevealed((prev) => ({ ...prev, [activeDoc.id]: true }));
    setFeedback({
      mood: 'thinking',
      message: `Gợi ý (giảm 50% điểm chứng từ này): ${activeDoc.hint}`,
    });
  };

  const handleSubmit = () => {
    if (!activeDoc || disabled || existingResult) return;
    if (!groupChoice || !txChoice || !validityChoice) {
      setFeedback({
        mood: 'alert',
        message:
          'Em hãy chọn đầy đủ cả 3 nội dung: Loại chứng từ, Nghiệp vụ kinh tế liên quan và Tình trạng hợp lệ trước khi bấm Xác nhận.',
      });
      return;
    }

    const groupOk = groupChoice === activeDoc.correctGroup;
    const txOk = txChoice === activeDoc.correctRelatedTransaction;
    const validityOk =
      (validityChoice === 'valid' && activeDoc.isCompleteAndValid) ||
      (validityChoice === 'defect' && !activeDoc.isCompleteAndValid);

    const isCorrect = groupOk && txOk && validityOk;
    const usedHint = Boolean(hintRevealed[activeDoc.id]);
    const pointsEarned = calculateItemPoints(perItemMax, isCorrect, usedHint);

    onRecordResult({
      itemId: activeDoc.id,
      correct: isCorrect,
      hintUsed: usedHint,
      pointsEarned,
      maxPoints: perItemMax,
      userAnswerSummary: `${groupChoice} | ${txChoice} | ${
        validityChoice === 'valid' ? 'Đầy đủ & hợp lệ' : 'Thiếu / bất hợp lý'
      }`,
      correctAnswerSummary: `${activeDoc.correctGroup} | ${activeDoc.correctRelatedTransaction} | ${
        activeDoc.isCompleteAndValid ? 'Đầy đủ & hợp lệ' : `Bất hợp lý (${activeDoc.defectNote})`
      }`,
    });

    if (isCorrect) {
      soundEngine.playCorrect();
      setFeedback({
        mood: 'happy',
        message: `Chính xác! +${pointsEarned} điểm. ${activeDoc.explanation}`,
      });
    } else {
      soundEngine.playWrong();
      const missingParts: string[] = [];
      if (!groupOk) missingParts.push(`Loại chứng từ đúng là "${activeDoc.correctGroup}"`);
      if (!txOk) missingParts.push(`Nghiệp vụ đúng là "${activeDoc.correctRelatedTransaction}"`);
      if (!validityOk) {
        missingParts.push(
          activeDoc.isCompleteAndValid
            ? 'Chứng từ này thực tế đầy đủ và hợp lệ'
            : `Chứng từ này có lỗi cần phát hiện: ${activeDoc.defectNote}`
        );
      }
      setFeedback({
        mood: 'alert',
        message: `Chưa chính xác (0 điểm cho chứng từ này). ${missingParts.join('. ')}. ${activeDoc.explanation}`,
      });
    }
  };

  const handleNextDoc = () => {
    const nextUnfinished = docs.find((d) => !results[d.id] && d.id !== activeDoc?.id);
    if (nextUnfinished) {
      handleSelectDoc(nextUnfinished);
    }
  };

  if (!activeDoc) return null;

  return (
    <div className="space-y-5">
      <CharacterDialog
        character="colleague"
        mood={feedback.mood}
        message={feedback.message}
        companyName={companyName}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Document Tray (Tập chứng từ chờ tiếp nhận) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-[#0F2544]">Khay tiếp nhận chứng từ</h3>
              <p className="text-xs text-slate-500 tabular-nums">
                Đã xử lý {completedCount}/{docs.length} chứng từ
              </p>
            </div>
            <FolderCheck className="w-5 h-5 text-[#1D63B8]" />
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {docs.map((doc, idx) => {
              const res = results[doc.id];
              const isSelected = doc.id === activeDoc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleSelectDoc(doc)}
                  className={`w-full text-left p-3 rounded-lg border transition-all flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#0F2544] text-white border-[#0F2544]'
                      : 'bg-slate-50/70 hover:bg-slate-100 text-[#0F2544] border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isSelected ? 'text-[#E2B13C]' : 'text-[#1D63B8]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}. {doc.voucherNo}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                        {doc.date}
                      </span>
                    </div>
                    <p className="text-sm font-semibold truncate mt-0.5">{doc.title}</p>
                    <p
                      className={`text-xs font-mono tabular-nums mt-0.5 ${
                        isSelected ? 'text-slate-200' : 'text-slate-600'
                      }`}
                    >
                      {formatCurrencyVND(doc.amount)}
                    </p>
                  </div>

                  <div className="shrink-0 mt-1">
                    {res ? (
                      res.correct ? (
                        <CheckCircle2
                          className={`w-5 h-5 ${
                            isSelected ? 'text-emerald-300' : 'text-emerald-600'
                          }`}
                        />
                      ) : (
                        <XCircle
                          className={`w-5 h-5 ${isSelected ? 'text-rose-300' : 'text-rose-600'}`}
                        />
                      )
                    ) : (
                      <Eye
                        className={`w-4 h-4 ${isSelected ? 'text-slate-200' : 'text-slate-400'}`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Electronic Voucher Preview & Classification Desk */}
        <div className="lg:col-span-8 space-y-5">
          {/* Voucher Paper Preview */}
          <motion.div
            key={activeDoc.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="paper-voucher bg-white border border-slate-300 rounded-xl p-5 soft-3d-surface"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Đơn vị phát hành: <span className="text-[#0F2544] font-semibold">{activeDoc.issuer}</span>
                </p>
                <h4 className="text-lg font-bold text-[#0F2544] mt-1">{activeDoc.title}</h4>
              </div>
              <div className="text-right font-mono text-xs text-slate-600 space-y-0.5 tabular-nums">
                <div>
                  Số CT: <span className="font-semibold text-[#0F2544]">{activeDoc.voucherNo}</span>
                </div>
                <div>Ngày lập: {activeDoc.date}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">Đơn vị / Người nhận</span>
                <span className="font-medium text-[#0F2544]">{activeDoc.receiver}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Số tiền ghi trên chứng từ</span>
                <span className="font-mono font-bold text-base text-[#1D63B8] tabular-nums">
                  {formatCurrencyVND(activeDoc.amount)}
                </span>
                <span className="block text-xs italic text-slate-500 mt-0.5">
                  ({activeDoc.amountInWords})
                </span>
              </div>
              <div className="md:col-span-2">
                <span className="text-xs text-slate-500 block">Nội dung nghiệp vụ</span>
                <p className="text-[#0F2544] font-medium mt-0.5">{activeDoc.description}</p>
              </div>
              <div className="md:col-span-2 pt-3 border-t border-dashed border-slate-200">
                <span className="text-xs text-slate-500 block mb-1">Chữ ký & Xác thực</span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
                  {activeDoc.signatures.map((sig, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span
                        className={
                          sig.includes('CHƯA CÓ') ? 'font-semibold text-rose-700' : 'text-slate-700'
                        }
                      >
                        {sig}
                      </span>
                      {i < activeDoc.signatures.length - 1 && (
                        <span className="text-slate-300 ml-1" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Classification Form */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-5">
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
                        ? `Đã lưu vào hồ sơ (+${existingResult.pointsEarned}/${existingResult.maxPoints} điểm)`
                        : `Chứng từ đã chấm (0/${existingResult.maxPoints} điểm)`}
                    </span>
                  </div>
                  <p className="text-xs mt-2 leading-relaxed">
                    <span className="font-semibold">Đáp án chuẩn: </span>
                    {existingResult.correctAnswerSummary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {!allProcessed ? (
                    <button
                      type="button"
                      onClick={handleNextDoc}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      Nhận chứng từ tiếp theo
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onCompleteStage}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      Hoàn thành Màn 1 & Chuyển sang Màn 2
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                    1. Phân loại chứng từ vào đúng nhóm hồ sơ
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DOCUMENT_GROUPS.map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        disabled={disabled}
                        onClick={() => setGroupChoice(grp)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border text-left transition-colors ${
                          groupChoice === grp
                            ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {grp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-2">
                    2. Xác định nghiệp vụ kinh tế liên quan
                  </label>
                  <div className="space-y-2">
                    {activeDoc.relatedTransactionOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => setTxChoice(opt)}
                        className={`w-full px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                          txChoice === opt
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
                    3. Đánh giá tính đầy đủ & hợp lý của thông tin chứng từ
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setValidityChoice('valid')}
                      className={`px-4 py-2.5 rounded-lg text-sm font-medium border text-left transition-colors ${
                        validityChoice === 'valid'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Hợp lệ & Đầy đủ thông tin
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setValidityChoice('defect')}
                      className={`px-4 py-2.5 rounded-lg text-sm font-medium border text-left transition-colors ${
                        validityChoice === 'defect'
                          ? 'bg-amber-700 text-white border-amber-700'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      Phát hiện thiếu thông tin / bất hợp lý
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={disabled || Boolean(hintRevealed[activeDoc.id])}
                    onClick={handleUseHint}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-medium text-[#0F2544] transition-colors whitespace-nowrap"
                  >
                    <Lightbulb className="w-4 h-4 text-[#C69214]" />
                    {hintRevealed[activeDoc.id] ? 'Đã mở gợi ý (-50% điểm)' : 'Xem gợi ý'}
                  </button>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Xác nhận phân loại
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {allProcessed && (
        <div className="flex items-center justify-between flex-wrap gap-4 bg-[#0F2544] text-white rounded-xl px-5 py-4">
          <div>
            <p className="font-semibold text-sm">Đã hoàn tất tiếp nhận toàn bộ chứng từ cuối ngày!</p>
            <p className="text-xs text-slate-300 mt-0.5">
              Chuyển sang Màn 2 để kiểm tra sâu tính hợp lệ trước khi định khoản.
            </p>
          </div>
          <button
            type="button"
            onClick={onCompleteStage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-sm font-bold transition-colors whitespace-nowrap"
          >
            Tiếp tục Màn 2
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
