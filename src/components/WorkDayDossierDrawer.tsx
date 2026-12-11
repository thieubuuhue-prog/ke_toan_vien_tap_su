import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FolderOpen,
  X,
  FileText,
  BookOpen,
  Scale,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
} from 'lucide-react';
import {
  ItemResult,
  Stage1Document,
  Stage3Transaction,
  Stage5ReconciliationCase,
} from '../types/game';
import { normalizeExpectedJournal } from '../utils/journalEntries';
import { formatCurrencyVND } from '../utils/scoring';

type DossierTab = 'docs' | 'stage3' | 'stage5';

interface WorkDayDossierDrawerProps {
  currentStage: 1 | 2 | 3 | 4 | 5 | 6;
  workDayLabel: string;
  workDate: string;
  topic: string;
  stage1Docs: Stage1Document[];
  stage3Transactions: Stage3Transaction[];
  stage3Results: Record<string, ItemResult>;
  stage5Cases: Stage5ReconciliationCase[];
  stage5Results: Record<string, ItemResult>;
}

export function WorkDayDossierDrawer({
  currentStage,
  workDayLabel,
  workDate,
  topic,
  stage1Docs,
  stage3Transactions,
  stage3Results,
  stage5Cases,
  stage5Results,
}: WorkDayDossierDrawerProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DossierTab>('docs');

  const completedStage3 = useMemo(
    () => stage3Transactions.filter((tx) => Boolean(stage3Results[tx.id])),
    [stage3Transactions, stage3Results]
  );

  const completedStage5 = useMemo(
    () => stage5Cases.filter((c) => Boolean(stage5Results[c.id])),
    [stage5Cases, stage5Results]
  );

  // Close drawer with Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Only available from Stage 2 to Stage 6
  if (currentStage < 2) return null;

  const handleOpen = () => {
    if (currentStage === 6 && completedStage5.length > 0) {
      setActiveTab('stage5');
    } else if (currentStage >= 4 && completedStage3.length > 0) {
      setActiveTab('stage3');
    } else {
      setActiveTab('docs');
    }
    setOpen(true);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={open ? () => setOpen(false) : handleOpen}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#0F2544] hover:bg-[#183866] text-white text-sm font-bold shadow-lg border border-white/15 transition-colors"
      >
        <FolderOpen className="w-4 h-4 text-[#E2B13C] shrink-0" />
        <span>Hồ sơ ngày làm việc</span>
      </button>

      {/* Slide-Over Right Drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="dossier-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-[#0F2544]/40 backdrop-blur-[1px]"
              aria-hidden="true"
            />

            <motion.aside
              key="dossier-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-white shadow-2xl border-l border-slate-200 flex flex-col"
              role="dialog"
              aria-label="Hồ sơ ngày làm việc"
            >
              {/* Drawer Header */}
              <div className="bg-[#0F2544] text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-[#E2B13C] shrink-0" />
                    <h2 className="text-base font-bold truncate">Hồ sơ ngày làm việc</h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300 mt-1">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#E2B13C]">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {workDayLabel} ({workDate})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{topic}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng hồ sơ"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 3 Navigation Tabs */}
              <div className="bg-slate-50 border-b border-slate-200 px-3 pt-2.5 flex items-center gap-1.5 shrink-0 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('docs')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === 'docs'
                      ? 'bg-white text-[#0F2544] border-[#1D63B8]'
                      : 'text-slate-600 border-transparent hover:text-[#0F2544]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-[#1D63B8]" />
                  Chứng từ gốc ({stage1Docs.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stage3')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === 'stage3'
                      ? 'bg-white text-[#0F2544] border-[#1D63B8]'
                      : 'text-slate-600 border-transparent hover:text-[#0F2544]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#1D63B8]" />
                  Nhật ký Chặng 3 ({completedStage3.length})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stage5')}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === 'stage5'
                      ? 'bg-white text-[#0F2544] border-[#1D63B8]'
                      : 'text-slate-600 border-transparent hover:text-[#0F2544]'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 text-[#1D63B8]" />
                  Đối chiếu Chặng 5 ({completedStage5.length})
                </button>
              </div>

              {/* Tab Content Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
                {/* TAB 1: CHỨNG TỪ GỐC */}
                {activeTab === 'docs' && (
                  <>
                    <p className="text-xs text-slate-500">
                      Toàn bộ chứng từ phát sinh trong bộ đề đang làm để sinh viên tra cứu đối chiếu nhanh.
                    </p>
                    {stage1Docs.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                        Bộ đề hiện tại chưa có chứng từ nào ở Chặng 1.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {stage1Docs.map((doc) => (
                          <div
                            key={doc.id}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <span className="font-mono font-bold text-[#1D63B8]">
                                    {doc.voucherNo}
                                  </span>
                                  <span className="text-slate-300" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-mono text-slate-500 tabular-nums">
                                    {doc.date}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-[#0F2544] mt-0.5">
                                  {doc.title}
                                </div>
                              </div>
                              <div className="font-mono text-sm font-bold text-[#0F2544] tabular-nums shrink-0">
                                {formatCurrencyVND(doc.amount)}
                              </div>
                            </div>

                            <div className="text-xs text-slate-600 space-y-1 pt-1.5 border-t border-slate-100">
                              <div>
                                <span className="text-slate-400">Đối tác / Đơn vị:</span>{' '}
                                <span className="font-medium text-slate-700">
                                  {doc.issuer} → {doc.receiver}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-400">Nội dung:</span>{' '}
                                <span>{doc.description}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* TAB 2: NHẬT KÝ CHẶNG 3 */}
                {activeTab === 'stage3' && (
                  <>
                    <p className="text-xs text-slate-500">
                      Các bút toán sinh viên đã hoàn thành ở Chặng 3 (hiển thị định khoản chuẩn để tra cứu khi ghi sổ ở Chặng 4, đối chiếu Chặng 5 và lập báo cáo Chặng 6).
                    </p>
                    {completedStage3.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-1.5">
                        <p className="text-sm font-semibold text-[#0F2544]">
                          Chưa có bút toán nào hoàn thành ở Chặng 3
                        </p>
                        <p className="text-xs text-slate-500">
                          Sau khi bạn xác nhận các nghiệp vụ ở Chặng 3, danh sách định khoản sẽ tự động hiển thị tại đây.
                        </p>
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                              <th className="py-2.5 px-3 font-semibold">Số CT</th>
                              <th className="py-2.5 px-2.5 font-semibold text-center">TK Nợ</th>
                              <th className="py-2.5 px-2.5 font-semibold text-center">TK Có</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Số tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {completedStage3.map((tx) => {
                              const res = stage3Results[tx.id];
                              const norm = normalizeExpectedJournal(tx);
                              return (
                                <tr key={tx.id} className="align-top hover:bg-slate-50/70">
                                  <td className="py-2.5 px-3">
                                    <div className="flex items-center gap-1.5 font-mono font-bold text-[#0F2544]">
                                      {res?.correct ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      ) : (
                                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      )}
                                      <span>{tx.voucherNo}</span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                      {tx.title}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2.5 font-mono font-bold text-center text-[#1D63B8]">
                                    {norm.isMultiLine ? (
                                      <div className="space-y-0.5">
                                        {norm.debitLines.map((l, i) => (
                                          <div key={i}>{l.accountCode}</div>
                                        ))}
                                      </div>
                                    ) : (
                                      tx.correctDebit
                                    )}
                                  </td>
                                  <td className="py-2.5 px-2.5 font-mono font-bold text-center text-[#0F2544]">
                                    {norm.isMultiLine ? (
                                      <div className="space-y-0.5">
                                        {norm.creditLines.map((l, i) => (
                                          <div key={i}>{l.accountCode}</div>
                                        ))}
                                      </div>
                                    ) : (
                                      tx.correctCredit
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono font-semibold text-right text-[#0F2544] tabular-nums whitespace-nowrap">
                                    {norm.isMultiLine ? (
                                      <div className="space-y-0.5 text-[11px]">
                                        {norm.debitLines.map((l, i) => (
                                          <div key={`d-${i}`} className="text-[#1D63B8]">
                                            Nợ {l.accountCode}: {formatCurrencyVND(l.amount)}
                                          </div>
                                        ))}
                                        {norm.creditLines.map((l, i) => (
                                          <div key={`c-${i}`} className="text-slate-700">
                                            Có {l.accountCode}: {formatCurrencyVND(l.amount)}
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      formatCurrencyVND(norm.totalAmount)
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}

                {/* TAB 3: ĐỐI CHIẾU CHẶNG 5 */}
                {activeTab === 'stage5' && (
                  <>
                    <p className="text-xs text-slate-500">
                      Tổng hợp số dư thực tế sau đối chiếu và hướng xử lý chuẩn từ các tình huống đã hoàn thành ở Chặng 5.
                    </p>
                    {completedStage5.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-1.5">
                        <p className="text-sm font-semibold text-[#0F2544]">
                          Chưa có tình huống đối chiếu nào hoàn thành ở Chặng 5
                        </p>
                        <p className="text-xs text-slate-500">
                          Hoàn thành các nghiệp vụ đối chiếu ở Chặng 5 để xem số dư đã điều chỉnh khi lập báo cáo Chặng 6.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {completedStage5.map((c) => {
                          const res = stage5Results[c.id];
                          return (
                            <div
                              key={c.id}
                              className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold text-[#0F2544]">{c.title}</div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {c.accountLabel} · {c.externalSourceLabel}
                                  </div>
                                </div>
                                {res?.correct ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-lg p-2.5 text-xs">
                                <div>
                                  <div className="text-[11px] text-slate-500">Số dư sau đối chiếu</div>
                                  <div className="font-mono font-bold text-[#1D63B8] tabular-nums mt-0.5">
                                    {formatCurrencyVND(c.externalBalance)}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-slate-500">Chênh lệch phát hiện</div>
                                  <div className="font-mono font-bold text-[#0F2544] tabular-nums mt-0.5">
                                    {formatCurrencyVND(c.correctDifference)}
                                  </div>
                                </div>
                              </div>

                              <div className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-slate-100">
                                <span className="font-semibold text-[#0F2544]">Hướng xử lý: </span>
                                {c.correctResolution}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
