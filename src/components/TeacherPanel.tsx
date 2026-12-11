import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Upload,
  RotateCcw,
  Save,
  Trash2,
  Plus,
  Settings,
  ClipboardList,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  FileUp,
  FileDown,
  Eraser,
  CalendarDays,
  Building2,
} from 'lucide-react';
import {
  createDefaultTeacherConfig,
  DOCUMENT_GROUPS,
  normalizeTeacherConfig,
  STAGE_METADATA,
  syncActiveWorkDayToTopLevel,
} from '../data/accountingData';
import {
  AttemptRecord,
  DifficultyLevel,
  DocumentGroup,
  Stage1Document,
  Stage2Case,
  Stage3Transaction,
  Stage4LedgerTask,
  Stage5ReconciliationCase,
  TeacherConfig,
  WorkDayDataset,
} from '../types/game';
import { exportAttemptsToCSV, formatTimeMMSS } from '../utils/scoring';
import {
  createBlankStage1Doc,
  createBlankStage2Case,
  createBlankStage3Tx,
  createBlankStage4Task,
  createBlankStage5Case,
  createBlankStage6Metric,
  createBlankStage6Question,
  createNewWorkDayDataset,
  downloadJsonFile,
  exportStageJson,
  exportWorkDayJson,
  parseStageImport,
  parseWorkDayImport,
  Stage6Payload,
  StageNumber,
} from '../utils/teacherJson';

interface TeacherPanelProps {
  config: TeacherConfig;
  history: AttemptRecord[];
  onSaveConfig: (nextConfig: TeacherConfig) => void;
  onClearHistory: () => void;
  onBack: () => void;
}

export function TeacherPanel({
  config,
  history,
  onSaveConfig,
  onClearHistory,
  onBack,
}: TeacherPanelProps) {
  const [draft, setDraft] = useState<TeacherConfig>(() =>
    normalizeTeacherConfig(structuredClone(config))
  );
  const [activeTab, setActiveTab] = useState<'settings' | 'transactions' | 'results'>('transactions');
  const [selectedDayId, setSelectedDayId] = useState<string>(
    config.activeWorkDayId || config.workDays[0]?.id || 'day-1'
  );
  const [editorStage, setEditorStage] = useState<StageNumber>(3);
  const [stageImportMode, setStageImportMode] = useState<'replace' | 'append'>('replace');
  const [confirmAction, setConfirmAction] = useState<
    | null
    | { scope: 'stage'; stage: StageNumber }
    | { scope: 'dayAllStages' }
    | { scope: 'deleteDay'; dayId: string }
  >(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const fullBundleFileRef = useRef<HTMLInputElement | null>(null);
  const workDayFileRef = useRef<HTMLInputElement | null>(null);
  const singleStageFileRef = useRef<HTMLInputElement | null>(null);

  const selectedDay =
    draft.workDays.find((d) => d.id === selectedDayId) || draft.workDays[0];

  const showNotice = (text: string, type: 'success' | 'error' = 'success') => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4500);
  };

  const mutateDraft = (updater: (prev: TeacherConfig) => TeacherConfig) => {
    setDraft((prev) => syncActiveWorkDayToTopLevel(updater(structuredClone(prev))));
    setHasUnsavedChanges(true);
  };

  const mutateSelectedDay = (updater: (day: WorkDayDataset, cfg: TeacherConfig) => void) => {
    mutateDraft((next) => {
      const idx = next.workDays.findIndex((d) => d.id === selectedDay.id);
      if (idx >= 0) {
        updater(next.workDays[idx], next);
      }
      return next;
    });
  };

  const validateBeforeSave = (cfg: TeacherConfig): string | null => {
    if (!cfg.companyName.trim()) return 'Tên công ty không được để trống.';
    if (cfg.workDays.length === 0) return 'Cần có ít nhất 1 ngày làm việc.';
    for (const day of cfg.workDays) {
      if (!day.workDate.trim()) return `${day.label}: Ngày làm việc không được để trống.`;
      if (day.stage1Docs.length === 0) return `${day.label} – Màn 1 cần ít nhất 1 chứng từ.`;
      if (day.stage2Cases.length === 0)
        return `${day.label} – Màn 2 cần ít nhất 1 tình huống kiểm tra.`;
      if (day.stage3Transactions.length === 0)
        return `${day.label} – Màn 3 cần ít nhất 1 nghiệp vụ định khoản.`;
      if (day.stage4Tasks.length === 0) return `${day.label} – Màn 4 cần ít nhất 1 bút toán ghi sổ.`;
      if (day.stage5Cases.length === 0)
        return `${day.label} – Màn 5 cần ít nhất 1 tình huống đối chiếu.`;
      if (day.stage6Metrics.length === 0 && day.stage6Questions.length === 0) {
        return `${day.label} – Màn 6 cần ít nhất 1 chỉ tiêu báo cáo hoặc câu hỏi bảo vệ.`;
      }
    }
    return null;
  };

  const handleSave = () => {
    const err = validateBeforeSave(draft);
    if (err) {
      showNotice(err, 'error');
      return;
    }

    const cleaned: TeacherConfig = syncActiveWorkDayToTopLevel({
      ...draft,
      workDays: draft.workDays.map((d) => ({
        ...d,
        stage1QuestionCount: Math.max(1, Math.min(d.stage1QuestionCount, d.stage1Docs.length)),
        stage3QuestionCount: Math.max(
          1,
          Math.min(d.stage3QuestionCount, d.stage3Transactions.length)
        ),
        stage5QuestionCount: Math.max(1, Math.min(d.stage5QuestionCount, d.stage5Cases.length)),
      })),
    });

    setDraft(cleaned);
    onSaveConfig(cleaned);
    setHasUnsavedChanges(false);
    showNotice(
      `Đã lưu thông tin doanh nghiệp và ${cleaned.workDays.length} bộ đề ngày làm việc thành công!`
    );
  };

  const handleResetDefaults = () => {
    const def = createDefaultTeacherConfig();
    setDraft(def);
    setSelectedDayId(def.workDays[0].id);
    onSaveConfig(def);
    setHasUnsavedChanges(false);
    setConfirmAction(null);
    showNotice('Đã khôi phục thông tin doanh nghiệp và 2 bộ đề mẫu mặc định (Ngày 1 & Ngày 2).');
  };

  // --- ADD / DELETE WORK DAY ---
  const handleAddWorkDay = () => {
    const nextNum = draft.workDays.length + 1;
    const created = createNewWorkDayDataset(nextNum, draft.companyName, draft.difficulty);
    mutateDraft((next) => {
      next.workDays.push(created);
      return next;
    });
    setSelectedDayId(created.id);
    setConfirmAction(null);
    showNotice(
      `Đã thêm "${created.label}" (${created.workDate}). Thầy/cô có thể sửa ngày/chủ đề và bấm "Nhập JSON cho ngày này" hoặc nhập câu hỏi trực tiếp.`
    );
  };

  const executeDeleteWorkDay = (dayId: string) => {
    if (draft.workDays.length <= 1) return;
    const remaining = draft.workDays.filter((d) => d.id !== dayId);
    const nextSelected = remaining[0].id;
    mutateDraft((next) => {
      next.workDays = next.workDays.filter((d) => d.id !== dayId);
      if (next.activeWorkDayId === dayId) {
        next.activeWorkDayId = next.workDays[0].id;
      }
      return next;
    });
    setSelectedDayId(nextSelected);
    setConfirmAction(null);
    showNotice('Đã xóa ngày làm việc đã chọn. Bấm "Lưu thay đổi" để cập nhật.');
  };

  // --- CLEAR OLD QUESTIONS (PER STAGE OR ALL 6 STAGES OF SELECTED DAY) ---
  const executeClearStage = (stage: StageNumber, createFreshBlank: boolean) => {
    mutateSelectedDay((day, cfg) => {
      if (stage === 1) {
        day.stage1Docs = createFreshBlank
          ? [createBlankStage1Doc(1, cfg.companyName, day.workDate)]
          : [];
        day.stage1QuestionCount = day.stage1Docs.length;
      } else if (stage === 2) {
        day.stage2Cases = createFreshBlank ? [createBlankStage2Case(1, day.workDate)] : [];
      } else if (stage === 3) {
        day.stage3Transactions = createFreshBlank
          ? [createBlankStage3Tx(1, cfg.difficulty, day.workDate)]
          : [];
        day.stage3QuestionCount = day.stage3Transactions.length;
      } else if (stage === 4) {
        day.stage4Tasks = createFreshBlank ? [createBlankStage4Task(1, day.workDate)] : [];
      } else if (stage === 5) {
        day.stage5Cases = createFreshBlank ? [createBlankStage5Case(1)] : [];
        day.stage5QuestionCount = day.stage5Cases.length;
      } else {
        day.stage6Metrics = createFreshBlank ? [createBlankStage6Metric(1)] : [];
        day.stage6Questions = createFreshBlank ? [createBlankStage6Question(1)] : [];
      }
    });
    setConfirmAction(null);
    showNotice(
      createFreshBlank
        ? `Đã xóa câu cũ của ${selectedDay.label} – Màn ${stage} và tạo sẵn 1 câu mới.`
        : `Đã xóa trống ${selectedDay.label} – Màn ${stage}. Hãy thêm câu mới hoặc nhập JSON.`
    );
  };

  const executeClearAllStagesOfDay = (createFreshBlank: boolean) => {
    mutateSelectedDay((day, cfg) => {
      day.stage1Docs = createFreshBlank
        ? [createBlankStage1Doc(1, cfg.companyName, day.workDate)]
        : [];
      day.stage1QuestionCount = day.stage1Docs.length;
      day.stage2Cases = createFreshBlank ? [createBlankStage2Case(1, day.workDate)] : [];
      day.stage3Transactions = createFreshBlank
        ? [createBlankStage3Tx(1, cfg.difficulty, day.workDate)]
        : [];
      day.stage3QuestionCount = day.stage3Transactions.length;
      day.stage4Tasks = createFreshBlank ? [createBlankStage4Task(1, day.workDate)] : [];
      day.stage5Cases = createFreshBlank ? [createBlankStage5Case(1)] : [];
      day.stage5QuestionCount = day.stage5Cases.length;
      day.stage6Metrics = createFreshBlank ? [createBlankStage6Metric(1)] : [];
      day.stage6Questions = createFreshBlank ? [createBlankStage6Question(1)] : [];
    });
    setConfirmAction(null);
    showNotice(
      createFreshBlank
        ? `Đã xóa toàn bộ câu hỏi cũ ở cả 6 chặng của ${selectedDay.label} và tạo sẵn 1 câu mới/chặng.`
        : `Đã xóa trống cả 6 chặng của ${selectedDay.label}. Hãy nạp file JSON hoặc nhập lại từ đầu.`
    );
  };

  // --- FULL MULTI-DAY BUNDLE JSON EXPORT / IMPORT (100% BACKWARD COMPATIBLE) ---
  const handleExportFullBundle = () => {
    downloadJsonFile(
      syncActiveWorkDayToTopLevel(draft),
      `toan-bo-bo-de-${draft.workDays.length}-ngay-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice(`Đã xuất toàn bộ ${draft.workDays.length} ngày làm việc ra tệp JSON.`);
  };

  const handleImportFullBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<TeacherConfig>;
        const hasValidData =
          Array.isArray(parsed.workDays) ||
          Array.isArray(parsed.stage1Docs) ||
          Array.isArray(parsed.stage3Transactions);
        if (!hasValidData) {
          showNotice(
            'Tệp JSON không đúng định dạng bộ đề. Nếu đây là tệp 1 chặng lẻ, hãy dùng nút "Nhập JSON Màn X".',
            'error'
          );
          return;
        }
        const normalized = normalizeTeacherConfig(parsed);
        setDraft(normalized);
        setSelectedDayId(normalized.workDays[0].id);
        onSaveConfig(normalized);
        setHasUnsavedChanges(false);
        showNotice(
          `Đã nhập thành công (${normalized.workDays.length} ngày làm việc, tương thích cả JSON cũ)!`
        );
      } catch {
        showNotice('Không thể đọc tệp JSON. Vui lòng kiểm tra lại cú pháp tệp.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- IMPORT JSON INTO THE CURRENTLY SELECTED WORK DAY (COMPATIBLE WITH OLD FULL JSONS TOO!) ---
  const handleImportWorkDayJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedDay) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        const res = parseWorkDayImport(raw, selectedDay);
        if (!res.ok) {
          showNotice(res.error, 'error');
          return;
        }
        mutateDraft((next) => {
          const idx = next.workDays.findIndex((d) => d.id === selectedDay.id);
          if (idx >= 0) {
            next.workDays[idx] = res.day;
          }
          if (res.companyUpdates) {
            if (res.companyUpdates.companyName) next.companyName = res.companyUpdates.companyName;
            if (res.companyUpdates.companyTaxCode)
              next.companyTaxCode = res.companyUpdates.companyTaxCode;
            if (res.companyUpdates.companyIndustry)
              next.companyIndustry = res.companyUpdates.companyIndustry;
            if (res.companyUpdates.accountingRegime)
              next.accountingRegime = res.companyUpdates.accountingRegime;
          }
          return next;
        });
        showNotice(
          `Đã nạp dữ liệu 6 chặng vào "${res.day.label}" (Ngày ${res.day.workDate}) thành công! Bấm "Lưu thay đổi" để áp dụng.`
        );
      } catch {
        showNotice('Không thể đọc tệp JSON cho ngày này. Vui lòng kiểm tra định dạng tệp.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- SINGLE STAGE JSON IMPORT FOR SELECTED WORK DAY ---
  const handleImportSingleStage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedDay) return;
    const targetStage = editorStage;
    const mode = stageImportMode;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        const res = parseStageImport(raw, targetStage);
        if (!res.ok) {
          showNotice(res.error, 'error');
          return;
        }

        const stamp = Date.now();
        mutateSelectedDay((day) => {
          if (targetStage === 1) {
            const incoming = (res.data as Stage1Document[]).map((item, i) => ({
              ...item,
              id:
                mode === 'append'
                  ? `${item.id || 'doc'}-${stamp}-${i}`
                  : item.id || `doc-${stamp}-${i}`,
            }));
            day.stage1Docs = mode === 'replace' ? incoming : [...day.stage1Docs, ...incoming];
            day.stage1QuestionCount = day.stage1Docs.length;
          } else if (targetStage === 2) {
            const incoming = (res.data as Stage2Case[]).map((item, i) => ({
              ...item,
              id:
                mode === 'append'
                  ? `${item.id || 'chk'}-${stamp}-${i}`
                  : item.id || `chk-${stamp}-${i}`,
            }));
            day.stage2Cases = mode === 'replace' ? incoming : [...day.stage2Cases, ...incoming];
          } else if (targetStage === 3) {
            const incoming = (res.data as Stage3Transaction[]).map((item, i) => ({
              ...item,
              id:
                mode === 'append'
                  ? `${item.id || 'tx'}-${stamp}-${i}`
                  : item.id || `tx-${stamp}-${i}`,
            }));
            day.stage3Transactions =
              mode === 'replace' ? incoming : [...day.stage3Transactions, ...incoming];
            day.stage3QuestionCount = day.stage3Transactions.length;
          } else if (targetStage === 4) {
            const incoming = (res.data as Stage4LedgerTask[]).map((item, i) => ({
              ...item,
              id:
                mode === 'append'
                  ? `${item.id || 'led'}-${stamp}-${i}`
                  : item.id || `led-${stamp}-${i}`,
            }));
            day.stage4Tasks = mode === 'replace' ? incoming : [...day.stage4Tasks, ...incoming];
          } else if (targetStage === 5) {
            const incoming = (res.data as Stage5ReconciliationCase[]).map((item, i) => ({
              ...item,
              id:
                mode === 'append'
                  ? `${item.id || 'rec'}-${stamp}-${i}`
                  : item.id || `rec-${stamp}-${i}`,
            }));
            day.stage5Cases = mode === 'replace' ? incoming : [...day.stage5Cases, ...incoming];
            day.stage5QuestionCount = day.stage5Cases.length;
          } else {
            const payload = res.data as Stage6Payload;
            const incomingMetrics = payload.metrics.map((m, i) => ({
              ...m,
              id:
                mode === 'append'
                  ? `${m.id || 'rep'}-${stamp}-${i}`
                  : m.id || `rep-${stamp}-${i}`,
            }));
            const incomingQuestions = payload.questions.map((q, i) => ({
              ...q,
              id:
                mode === 'append'
                  ? `${q.id || 'def'}-${stamp}-${i}`
                  : q.id || `def-${stamp}-${i}`,
            }));
            if (mode === 'replace') {
              if (incomingMetrics.length > 0) day.stage6Metrics = incomingMetrics;
              if (incomingQuestions.length > 0) day.stage6Questions = incomingQuestions;
            } else {
              day.stage6Metrics = [...day.stage6Metrics, ...incomingMetrics];
              day.stage6Questions = [...day.stage6Questions, ...incomingQuestions];
            }
          }
        });

        showNotice(
          `Đã ${mode === 'replace' ? 'thay thế' : 'thêm vào'} Màn ${targetStage} của ${selectedDay.label}! Bấm "Lưu thay đổi" để áp dụng.`
        );
      } catch {
        showNotice('Không thể đọc tệp JSON chặng này. Vui lòng kiểm tra định dạng tệp.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!selectedDay) return null;

  // --- STAGE TOOLBAR ---
  const renderStageToolbar = (
    stageNum: StageNumber,
    title: string,
    subtitle: string,
    onAdd: () => void,
    addLabel: string
  ) => (
    <div className="space-y-3 border-b border-slate-100 pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F2544]">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {addLabel}
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction({ scope: 'stage', stage: stageNum })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5" />
            Xóa hết câu cũ chặng này
          </button>
        </div>
      </div>

      {/* Per-Stage JSON Import / Export Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-[#0F2544]">
            Nhập / Xuất riêng Màn {stageNum} ({selectedDay.label}):
          </span>
          <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => setStageImportMode('replace')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                stageImportMode === 'replace'
                  ? 'bg-white text-[#0F2544] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2544]'
              }`}
            >
              Thay thế câu cũ
            </button>
            <button
              type="button"
              onClick={() => setStageImportMode('append')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                stageImportMode === 'append'
                  ? 'bg-white text-[#0F2544] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F2544]'
              }`}
            >
              Thêm vào cuối
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => singleStageFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-xs font-semibold whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5 text-[#E2B13C]" />
            Nhập JSON Màn {stageNum}
          </button>
          <button
            type="button"
            onClick={() => exportStageJson(selectedDay, stageNum)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0F2544] text-xs font-semibold whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Xuất / Tải mẫu JSON Màn {stageNum}
          </button>
        </div>
      </div>

      {confirmAction?.scope === 'stage' && confirmAction.stage === stageNum && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-950">
          <span className="font-semibold">
            Xác nhận xóa toàn bộ câu hỏi cũ của {selectedDay.label} – Màn {stageNum}?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeClearStage(stageNum, true)}
              className="px-3 py-1.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold whitespace-nowrap"
            >
              Xóa hết & Tạo sẵn 1 câu mới
            </button>
            <button
              type="button"
              onClick={() => executeClearStage(stageNum, false)}
              className="px-3 py-1.5 rounded-md border border-rose-300 bg-white hover:bg-rose-100 text-rose-800 font-semibold whitespace-nowrap"
            >
              Xóa trống hoàn toàn
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction(null)}
              className="px-3 py-1.5 rounded-md text-slate-600 hover:bg-white font-medium whitespace-nowrap"
            >
              Hủy
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0F2544]">
      {/* Hidden File Inputs */}
      <input
        ref={fullBundleFileRef}
        type="file"
        accept="application/json"
        onChange={handleImportFullBundle}
        className="hidden"
      />
      <input
        ref={workDayFileRef}
        type="file"
        accept="application/json"
        onChange={handleImportWorkDayJson}
        className="hidden"
      />
      <input
        ref={singleStageFileRef}
        type="file"
        accept="application/json"
        onChange={handleImportSingleStage}
        className="hidden"
      />

      <header className="bg-[#0F2544] text-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại
            </button>
            <h1 className="text-base sm:text-lg font-bold truncate">
              Khu vực Quản lý Giảng viên
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Khôi phục mẫu
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#E2B13C] hover:bg-[#C69214] text-[#0F2544] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {hasUnsavedChanges ? 'Lưu thay đổi *' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {notice && (
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium border ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Top Primary Tabs + Global Multi-Day Bundle Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'transactions'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Ngày làm việc & Câu hỏi ({draft.workDays.length} ngày)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Settings className="w-4 h-4" />
              Thông tin Doanh nghiệp & Thời gian
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'results'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Kết quả người học ({history.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fullBundleFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2544] whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#1D63B8]" />
              Nhập cả bộ JSON
            </button>
            <button
              type="button"
              onClick={handleExportFullBundle}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2544] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất cả bộ JSON
            </button>
          </div>
        </div>

        {/* TAB 1: WORK DAYS & 6-STAGE QUESTION EDITOR */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            {/* Unlimited Work Day Manager Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#0F2544] flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-[#1D63B8]" />
                    Danh sách Ngày làm việc / Chủ đề ({draft.workDays.length} bộ đề)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Bấm "+ Thêm ngày làm việc" để tạo thêm Ngày 3, Ngày 4... không giới hạn; nạp file JSON cũ hay mới đều tự động tương thích.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddWorkDay}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Thêm ngày làm việc
                </button>
              </div>

              {/* Work Day Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {draft.workDays.map((day) => {
                  const isCurrent = day.id === selectedDay.id;
                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => {
                        setSelectedDayId(day.id);
                        setConfirmAction(null);
                      }}
                      className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                        isCurrent
                          ? 'bg-[#0F2544] text-white border-[#0F2544]'
                          : 'bg-slate-50 hover:bg-slate-100 text-[#0F2544] border-slate-200'
                      }`}
                    >
                      <span>{day.label}</span>
                      <span className="mx-1.5 opacity-50" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">{day.workDate}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Work Day Metadata & Per-Day JSON Controls */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Nhãn ngày
                    </label>
                    <input
                      type="text"
                      value={selectedDay.label}
                      onChange={(e) =>
                        mutateSelectedDay((day) => {
                          day.label = e.target.value;
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Ngày làm việc
                    </label>
                    <input
                      type="text"
                      placeholder="VD: 17/05/2026"
                      value={selectedDay.workDate}
                      onChange={(e) =>
                        mutateSelectedDay((day) => {
                          day.workDate = e.target.value;
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Thời gian (phút)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      placeholder={String(draft.timeLimitMinutes)}
                      value={selectedDay.timeLimitMinutes ?? draft.timeLimitMinutes}
                      onChange={(e) =>
                        mutateSelectedDay((day) => {
                          const val = Number(e.target.value);
                          day.timeLimitMinutes = Number.isFinite(val) && val >= 1 ? Math.min(60, Math.round(val)) : draft.timeLimitMinutes;
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Chủ đề nghiệp vụ đang chọn
                    </label>
                    <input
                      type="text"
                      value={selectedDay.topic}
                      onChange={(e) =>
                        mutateSelectedDay((day) => {
                          day.topic = e.target.value;
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => workDayFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#E2B13C]" />
                      Nhập JSON cả 6 chặng cho {selectedDay.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => exportWorkDayJson(selectedDay, draft)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2544] text-xs font-semibold whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Xuất JSON {selectedDay.label}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ scope: 'dayAllStages' })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold whitespace-nowrap"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Xóa hết 6 chặng của {selectedDay.label}
                    </button>
                    {draft.workDays.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ scope: 'deleteDay', dayId: selectedDay.id })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Xóa {selectedDay.label}
                      </button>
                    )}
                  </div>
                </div>

                {confirmAction?.scope === 'dayAllStages' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-950">
                    <span className="font-semibold">
                      Xác nhận xóa toàn bộ câu hỏi cũ ở cả 6 chặng của {selectedDay.label}?
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => executeClearAllStagesOfDay(true)}
                        className="px-3 py-1.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold whitespace-nowrap"
                      >
                        Xóa hết & Tạo sẵn 1 câu mới/chặng
                      </button>
                      <button
                        type="button"
                        onClick={() => executeClearAllStagesOfDay(false)}
                        className="px-3 py-1.5 rounded-md border border-rose-300 bg-white hover:bg-rose-100 text-rose-800 font-semibold whitespace-nowrap"
                      >
                        Xóa trống cả 6 chặng
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAction(null)}
                        className="px-3 py-1.5 rounded-md text-slate-600 hover:bg-white font-medium whitespace-nowrap"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}

                {confirmAction?.scope === 'deleteDay' &&
                  confirmAction.dayId === selectedDay.id && (
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-950">
                      <span className="font-semibold">
                        Xác nhận xóa hẳn thẻ "{selectedDay.label} ({selectedDay.workDate})"?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => executeDeleteWorkDay(selectedDay.id)}
                          className="px-3 py-1.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-semibold whitespace-nowrap"
                        >
                          Xác nhận xóa ngày này
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction(null)}
                          className="px-3 py-1.5 rounded-md text-slate-600 hover:bg-white font-medium whitespace-nowrap"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {/* Stage Sub-Selector for Selected Work Day */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {([1, 2, 3, 4, 5, 6] as const).map((stageNum) => {
                const counts: Record<StageNumber, number> = {
                  1: selectedDay.stage1Docs.length,
                  2: selectedDay.stage2Cases.length,
                  3: selectedDay.stage3Transactions.length,
                  4: selectedDay.stage4Tasks.length,
                  5: selectedDay.stage5Cases.length,
                  6: selectedDay.stage6Metrics.length + selectedDay.stage6Questions.length,
                };
                const isSelected = editorStage === stageNum;
                return (
                  <button
                    key={stageNum}
                    type="button"
                    onClick={() => {
                      setEditorStage(stageNum);
                      setConfirmAction(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      isSelected
                        ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                        : 'bg-white hover:bg-slate-50 text-[#0F2544] border-slate-200'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-mono ${
                        isSelected ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      Màn {stageNum} · {counts[stageNum]} mục
                    </div>
                    <div className="text-xs font-bold truncate mt-0.5">
                      {STAGE_METADATA[stageNum].shortTitle}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* STAGE 1 EDITOR */}
            {editorStage === 1 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
                {renderStageToolbar(
                  1,
                  `${selectedDay.label} – Màn 1: Bộ chứng từ tiếp nhận (${selectedDay.stage1Docs.length} chứng từ)`,
                  'Chỉnh sửa chứng từ, xóa câu cũ để nhập lại hoặc nhập file JSON riêng cho Màn 1.',
                  () =>
                    mutateSelectedDay((day, cfg) => {
                      day.stage1Docs.push(
                        createBlankStage1Doc(day.stage1Docs.length + 1, cfg.companyName, day.workDate)
                      );
                      day.stage1QuestionCount = day.stage1Docs.length;
                    }),
                  'Thêm chứng từ mới'
                )}

                {selectedDay.stage1Docs.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                    <p className="text-sm text-slate-600">
                      Màn 1 hiện chưa có chứng từ nào. Bấm tạo mới hoặc nhập tệp JSON Màn 1.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day, cfg) => {
                          day.stage1Docs.push(
                            createBlankStage1Doc(1, cfg.companyName, day.workDate)
                          );
                          day.stage1QuestionCount = 1;
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tạo chứng từ đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDay.stage1Docs.map((doc, idx) => (
                      <div
                        key={doc.id}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1D63B8] font-mono">
                            Chứng từ #{idx + 1} ({doc.voucherNo})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              mutateSelectedDay((day) => {
                                day.stage1Docs.splice(idx, 1);
                                day.stage1QuestionCount = Math.min(
                                  day.stage1QuestionCount,
                                  day.stage1Docs.length
                                );
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa chứng từ này
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số chứng từ
                            </label>
                            <input
                              type="text"
                              value={doc.voucherNo}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].voucherNo = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Tên chứng từ
                            </label>
                            <input
                              type="text"
                              value={doc.title}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].title = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số tiền (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={doc.amount}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].amount = Number(e.target.value) || 0;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Nội dung nghiệp vụ trên chứng từ
                            </label>
                            <input
                              type="text"
                              value={doc.description}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].description = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án nhóm chứng từ
                            </label>
                            <select
                              value={doc.correctGroup}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].correctGroup = e.target.value as DocumentGroup;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {DOCUMENT_GROUPS.map((grp) => (
                                <option key={grp} value={grp}>
                                  {grp}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Tình trạng hợp lệ (Đáp án)
                            </label>
                            <select
                              value={doc.isCompleteAndValid ? 'valid' : 'defect'}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].isCompleteAndValid =
                                    e.target.value === 'valid';
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              <option value="valid">Hợp lệ & Đầy đủ</option>
                              <option value="defect">Thiếu thông tin / Bất hợp lý</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Gợi ý cho sinh viên
                            </label>
                            <input
                              type="text"
                              value={doc.hint}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].hint = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Giải thích đáp án
                            </label>
                            <input
                              type="text"
                              value={doc.explanation}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage1Docs[idx].explanation = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STAGE 2 EDITOR */}
            {editorStage === 2 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
                {renderStageToolbar(
                  2,
                  `${selectedDay.label} – Màn 2: Tình huống kiểm tra tính hợp lệ (${selectedDay.stage2Cases.length} tình huống)`,
                  'Chỉnh sửa chứng từ thẩm định, xóa câu cũ để nhập lại hoặc nhập file JSON riêng cho Màn 2.',
                  () =>
                    mutateSelectedDay((day) => {
                      day.stage2Cases.push(
                        createBlankStage2Case(day.stage2Cases.length + 1, day.workDate)
                      );
                    }),
                  'Thêm tình huống mới'
                )}

                {selectedDay.stage2Cases.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                    <p className="text-sm text-slate-600">
                      Màn 2 hiện chưa có tình huống nào. Hãy tạo tình huống mới hoặc nhập tệp JSON Màn 2.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day) => {
                          day.stage2Cases.push(createBlankStage2Case(1, day.workDate));
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tạo tình huống đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDay.stage2Cases.map((c, idx) => (
                      <div
                        key={c.id}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1D63B8] font-mono">
                            Tình huống #{idx + 1} ({c.voucherNo})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              mutateSelectedDay((day) => {
                                day.stage2Cases.splice(idx, 1);
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa tình huống này
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số chứng từ
                            </label>
                            <input
                              type="text"
                              value={c.voucherNo}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].voucherNo = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Loại chứng từ
                            </label>
                            <input
                              type="text"
                              value={c.voucherType}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].voucherType = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số tiền (bằng số)
                            </label>
                            <input
                              type="number"
                              value={c.amountNumber}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].amountNumber = Number(e.target.value) || 0;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số tiền (bằng chữ)
                            </label>
                            <input
                              type="text"
                              value={c.amountText}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].amountText = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Chữ ký Kế toán trưởng
                            </label>
                            <input
                              type="text"
                              value={c.chiefAccountantSign}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].chiefAccountantSign = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án kết luận
                            </label>
                            <select
                              value={c.isValid ? 'valid' : 'error'}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].isValid = e.target.value === 'valid';
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              <option value="valid">Chứng từ hợp lệ</option>
                              <option value="error">Có lỗi cần phát hiện</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án tình trạng / lỗi đúng
                            </label>
                            <select
                              value={c.correctErrorType}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage2Cases[idx].correctErrorType = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {c.errorTypeOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Giải thích sau khi chấm
                          </label>
                          <input
                            type="text"
                            value={c.explanation}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                day.stage2Cases[idx].explanation = e.target.value;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STAGE 3 EDITOR */}
            {editorStage === 3 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
                {renderStageToolbar(
                  3,
                  `${selectedDay.label} – Màn 3: Bộ nghiệp vụ Định khoản (${selectedDay.stage3Transactions.length} nghiệp vụ)`,
                  'Chỉnh sửa đề bài, tài khoản Nợ/Có, xóa câu cũ để nhập lại hoặc nhập tệp JSON riêng Màn 3.',
                  () =>
                    mutateSelectedDay((day, cfg) => {
                      day.stage3Transactions.push(
                        createBlankStage3Tx(
                          day.stage3Transactions.length + 1,
                          cfg.difficulty,
                          day.workDate
                        )
                      );
                      day.stage3QuestionCount = day.stage3Transactions.length;
                    }),
                  'Thêm nghiệp vụ mới'
                )}

                {selectedDay.stage3Transactions.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                    <p className="text-sm text-slate-600">
                      Màn 3 hiện chưa có nghiệp vụ nào. Bấm tạo mới hoặc nhập tệp JSON Màn 3.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day, cfg) => {
                          day.stage3Transactions.push(
                            createBlankStage3Tx(1, cfg.difficulty, day.workDate)
                          );
                          day.stage3QuestionCount = 1;
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tạo nghiệp vụ đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDay.stage3Transactions.map((tx, idx) => (
                      <div
                        key={tx.id}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1D63B8] font-mono">
                            Nghiệp vụ #{idx + 1} ({tx.voucherNo})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              mutateSelectedDay((day) => {
                                day.stage3Transactions.splice(idx, 1);
                                day.stage3QuestionCount = Math.min(
                                  day.stage3QuestionCount,
                                  day.stage3Transactions.length
                                );
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa nghiệp vụ này
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Tiêu đề nghiệp vụ
                            </label>
                            <input
                              type="text"
                              value={tx.title}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage3Transactions[idx].title = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số tiền (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={tx.amount}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  const num = Number(e.target.value) || 0;
                                  day.stage3Transactions[idx].amount = num;
                                  day.stage3Transactions[idx].amountChoices = [
                                    num,
                                    Math.round(num * 0.1),
                                    Math.round(num * 1.2),
                                  ];
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Nội dung mô tả nghiệp vụ
                          </label>
                          <textarea
                            rows={2}
                            value={tx.description}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                day.stage3Transactions[idx].description = e.target.value;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án TK Nợ
                            </label>
                            <select
                              value={tx.correctDebit}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage3Transactions[idx].correctDebit = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {draft.accounts.map((a) => (
                                <option key={a.code} value={a.code}>
                                  TK {a.code} – {a.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án TK Có
                            </label>
                            <select
                              value={tx.correctCredit}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage3Transactions[idx].correctCredit = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {draft.accounts.map((a) => (
                                <option key={a.code} value={a.code}>
                                  TK {a.code} – {a.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Gợi ý cho sinh viên
                            </label>
                            <input
                              type="text"
                              value={tx.hint}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage3Transactions[idx].hint = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Giải thích sau khi chấm
                          </label>
                          <input
                            type="text"
                            value={tx.explanation}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                day.stage3Transactions[idx].explanation = e.target.value;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STAGE 4 EDITOR */}
            {editorStage === 4 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
                {renderStageToolbar(
                  4,
                  `${selectedDay.label} – Màn 4: Danh sách bút toán Ghi Sổ Nhật ký chung (${selectedDay.stage4Tasks.length} bút toán)`,
                  'Chỉnh sửa chứng từ ghi sổ, xóa bút toán cũ để nhập lại hoặc nhập file JSON riêng Màn 4.',
                  () =>
                    mutateSelectedDay((day) => {
                      day.stage4Tasks.push(
                        createBlankStage4Task(day.stage4Tasks.length + 1, day.workDate)
                      );
                    }),
                  'Thêm bút toán mới'
                )}

                {selectedDay.stage4Tasks.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                    <p className="text-sm text-slate-600">
                      Màn 4 hiện chưa có bút toán nào. Bấm tạo mới hoặc nhập tệp JSON Màn 4.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day) => {
                          day.stage4Tasks.push(createBlankStage4Task(1, day.workDate));
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tạo bút toán đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedDay.stage4Tasks.map((task, idx) => (
                      <div
                        key={task.id}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1D63B8] font-mono">
                            Bút toán #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              mutateSelectedDay((day) => {
                                day.stage4Tasks.splice(idx, 1);
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa bút toán này
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số chứng từ
                            </label>
                            <input
                              type="text"
                              value={task.voucherNo}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].voucherNo = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Diễn giải nghiệp vụ
                            </label>
                            <input
                              type="text"
                              value={task.summary}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].summary = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số tiền (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={task.correctAmount}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].correctAmount = Number(e.target.value) || 0;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              TK Nợ đúng
                            </label>
                            <select
                              value={task.correctDebit}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].correctDebit = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {draft.accounts.map((a) => (
                                <option key={a.code} value={a.code}>
                                  TK {a.code} – {a.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              TK Có đúng
                            </label>
                            <select
                              value={task.correctCredit}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].correctCredit = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            >
                              {draft.accounts.map((a) => (
                                <option key={a.code} value={a.code}>
                                  TK {a.code} – {a.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Gợi ý
                            </label>
                            <input
                              type="text"
                              value={task.hintText}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage4Tasks[idx].hintText = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STAGE 5 EDITOR */}
            {editorStage === 5 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
                {renderStageToolbar(
                  5,
                  `${selectedDay.label} – Màn 5: Tình huống Đối chiếu số liệu (${selectedDay.stage5Cases.length} tình huống)`,
                  'Chỉnh sửa tình huống đối chiếu, xóa câu cũ để nhập lại hoặc nhập file JSON riêng Màn 5.',
                  () =>
                    mutateSelectedDay((day) => {
                      day.stage5Cases.push(createBlankStage5Case(day.stage5Cases.length + 1));
                      day.stage5QuestionCount = day.stage5Cases.length;
                    }),
                  'Thêm tình huống đối chiếu'
                )}

                {selectedDay.stage5Cases.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl space-y-3">
                    <p className="text-sm text-slate-600">
                      Màn 5 hiện chưa có tình huống nào. Bấm tạo mới hoặc nhập tệp JSON Màn 5.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day) => {
                          day.stage5Cases.push(createBlankStage5Case(1));
                          day.stage5QuestionCount = 1;
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D63B8] text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tạo tình huống đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedDay.stage5Cases.map((c, idx) => (
                      <div
                        key={c.id}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#1D63B8] font-mono">
                            Tình huống đối chiếu #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              mutateSelectedDay((day) => {
                                day.stage5Cases.splice(idx, 1);
                                day.stage5QuestionCount = Math.min(
                                  day.stage5QuestionCount,
                                  day.stage5Cases.length
                                );
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa tình huống này
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Tiêu đề tình huống
                            </label>
                            <input
                              type="text"
                              value={c.title}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage5Cases[idx].title = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Tài khoản đối chiếu
                            </label>
                            <input
                              type="text"
                              value={c.accountLabel}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage5Cases[idx].accountLabel = e.target.value;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số dư Sổ kế toán (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={c.ledgerBalance}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage5Cases[idx].ledgerBalance = Number(e.target.value) || 0;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Số liệu đối chiếu thực tế (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={c.externalBalance}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  const v = Number(e.target.value) || 0;
                                  day.stage5Cases[idx].externalBalance = v;
                                  day.stage5Cases[idx].voucherTotal = v;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                              Đáp án khoản chênh lệch (VNĐ)
                            </label>
                            <input
                              type="number"
                              value={c.correctDifference}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage5Cases[idx].correctDifference =
                                    Number(e.target.value) || 0;
                                })
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Giải thích sau khi đối chiếu
                          </label>
                          <input
                            type="text"
                            value={c.explanation}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                day.stage5Cases[idx].explanation = e.target.value;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STAGE 6 EDITOR */}
            {editorStage === 6 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-5">
                {renderStageToolbar(
                  6,
                  `${selectedDay.label} – Màn 6: Báo cáo (${selectedDay.stage6Metrics.length} chỉ tiêu) & Bảo vệ (${selectedDay.stage6Questions.length} câu hỏi)`,
                  'Chỉnh sửa chỉ tiêu báo cáo, câu hỏi bảo vệ, xóa câu cũ để nhập lại hoặc nhập file JSON riêng Màn 6.',
                  () =>
                    mutateSelectedDay((day) => {
                      day.stage6Questions.push(
                        createBlankStage6Question(day.stage6Questions.length + 1)
                      );
                    }),
                  'Thêm câu hỏi bảo vệ'
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0F2544]">
                      Phần 1: Chỉ tiêu Báo cáo tổng hợp ({selectedDay.stage6Metrics.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSelectedDay((day) => {
                          day.stage6Metrics.push(
                            createBlankStage6Metric(day.stage6Metrics.length + 1)
                          );
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2544]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm chỉ tiêu báo cáo
                    </button>
                  </div>

                  {selectedDay.stage6Metrics.map((m, idx) => (
                    <div
                      key={m.id}
                      className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1D63B8] font-mono">
                          Chỉ tiêu #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            mutateSelectedDay((day) => {
                              day.stage6Metrics.splice(idx, 1);
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa chỉ tiêu
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Tên chỉ tiêu
                          </label>
                          <input
                            type="text"
                            value={m.label}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                day.stage6Metrics[idx].label = e.target.value;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Giá trị đúng (VNĐ)
                          </label>
                          <input
                            type="number"
                            value={m.correctValue}
                            onChange={(e) =>
                              mutateSelectedDay((day) => {
                                const val = Number(e.target.value) || 0;
                                day.stage6Metrics[idx].correctValue = val;
                                day.stage6Metrics[idx].options[0] = val;
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-[#0F2544]">
                    Phần 2: Câu hỏi bảo vệ của Kế toán trưởng ({selectedDay.stage6Questions.length})
                  </h3>

                  {selectedDay.stage6Questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#1D63B8] font-mono">
                          Câu hỏi bảo vệ #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            mutateSelectedDay((day) => {
                              day.stage6Questions.splice(idx, 1);
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa câu hỏi này
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Nội dung câu hỏi
                        </label>
                        <textarea
                          rows={2}
                          value={q.question}
                          onChange={(e) =>
                            mutateSelectedDay((day) => {
                              day.stage6Questions[idx].question = e.target.value;
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-600">
                          Các phương án trả lời (chọn nút tròn để đánh dấu đáp án đúng)
                        </label>
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-q-${q.id}`}
                              checked={q.correctIndex === optIdx}
                              onChange={() =>
                                mutateSelectedDay((day) => {
                                  day.stage6Questions[idx].correctIndex = optIdx;
                                })
                              }
                              className="accent-[#1D63B8] shrink-0"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                mutateSelectedDay((day) => {
                                  day.stage6Questions[idx].options[optIdx] = e.target.value;
                                })
                              }
                              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Giải thích đáp án
                        </label>
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) =>
                            mutateSelectedDay((day) => {
                              day.stage6Questions[idx].explanation = e.target.value;
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom Save Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
              <p className="text-xs text-slate-600">
                Sau khi thêm ngày, chỉnh sửa câu hỏi hoặc nạp JSON, bấm <strong>Lưu thay đổi</strong> để cập nhật lên màn hình bắt đầu.
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-bold transition-colors whitespace-nowrap"
              >
                <Save className="w-4 h-4 text-[#E2B13C]" />
                Lưu tất cả thay đổi
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: COMPANY PROFILE & TIMER SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 soft-3d-surface space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building2 className="w-5 h-5 text-[#1D63B8]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F2544]">
                    Thông tin Doanh nghiệp giả lập (hiển thị xuyên suốt Chặng 1 – 6)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Thông tin này được ghim cố định phía trên màn hình làm bài giúp sinh viên đối chiếu MST, ngành nghề và chế độ kế toán.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                    Tên công ty
                  </label>
                  <input
                    type="text"
                    value={draft.companyName}
                    onChange={(e) =>
                      mutateDraft((n) => {
                        n.companyName = e.target.value;
                        return n;
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2544]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                    Mã số thuế
                  </label>
                  <input
                    type="text"
                    value={draft.companyTaxCode}
                    onChange={(e) =>
                      mutateDraft((n) => {
                        n.companyTaxCode = e.target.value;
                        return n;
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F2544] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                    Ngành nghề kinh doanh
                  </label>
                  <input
                    type="text"
                    value={draft.companyIndustry}
                    onChange={(e) =>
                      mutateDraft((n) => {
                        n.companyIndustry = e.target.value;
                        return n;
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2544]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                    Chế độ kế toán & Thuế
                  </label>
                  <input
                    type="text"
                    value={draft.accountingRegime}
                    onChange={(e) =>
                      mutateDraft((n) => {
                        n.accountingRegime = e.target.value;
                        return n;
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2544]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                  Thời gian chơi mặc định (phút)
                </label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={draft.timeLimitMinutes}
                  onChange={(e) =>
                    mutateDraft((n) => {
                      n.timeLimitMinutes = Math.max(3, Math.min(60, Number(e.target.value) || 10));
                      return n;
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F2544] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                  Mức độ khó mặc định
                </label>
                <select
                  value={draft.difficulty}
                  onChange={(e) => {
                    const level = e.target.value as DifficultyLevel;
                    mutateDraft((n) => {
                      n.difficulty = level;
                      return n;
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F2544]"
                >
                  <option value="basic">Cơ bản</option>
                  <option value="standard">Tiêu chuẩn</option>
                  <option value="advanced">Nâng cao</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0F2544] mb-1.5">
                  Mật khẩu Khu vực Giảng viên
                </label>
                <input
                  type="text"
                  placeholder="GV2026"
                  value={draft.teacherPassword ?? 'GV2026'}
                  onChange={(e) =>
                    mutateDraft((n) => {
                      n.teacherPassword = e.target.value;
                      return n;
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-[#0F2544]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Ngày làm việc và Chủ đề của từng bộ đề được chỉnh riêng tại tab <strong>Ngày làm việc & Câu hỏi</strong>.
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-bold whitespace-nowrap"
              >
                <Save className="w-4 h-4 text-[#E2B13C]" />
                Lưu thiết lập doanh nghiệp
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: STUDENT RESULTS & CSV EXPORT */}
        {activeTab === 'results' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F2544]">
                  Bảng tổng hợp kết quả sinh viên & các đội thi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lưu trữ cục bộ trên trình duyệt · Hỗ trợ xuất tệp CSV tiếng Việt mở trực tiếp bằng Excel.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => exportAttemptsToCSV(history)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] disabled:opacity-40 text-white text-sm font-semibold whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Xuất kết quả CSV
                </button>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4" />
                    Xóa lịch sử
                  </button>
                )}
              </div>
            </div>

            {history.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
                Chưa có lượt hoàn thành nào được ghi nhận. Khi sinh viên hoàn tất hoặc hết giờ, kết quả sẽ hiển thị tại đây.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Thời gian nộp</th>
                      <th className="py-2.5 px-3 font-semibold">Sinh viên / Đội</th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Ngày bộ đề</th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Tổng điểm
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Xếp loại</th>
                      <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">
                        Hoàn thành
                      </th>
                      <th className="py-2.5 px-3 font-semibold whitespace-nowrap">
                        Màn chưa xong
                      </th>
                      <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                        Thời lượng
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {history.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                          {rec.completedAt}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#0F2544]">{rec.playerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {rec.teamSummary || rec.className}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                          {rec.workDayLabel ? `${rec.workDayLabel} (${rec.workDate})` : rec.workDate || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-[#1D63B8] tabular-nums">
                          {rec.totalScore}/100
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#0F2544]">
                          {rec.ratingLabel}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-center tabular-nums">
                          {rec.completedStages}/6
                        </td>
                        <td className="py-2.5 px-3 text-amber-800">
                          {rec.incompleteStages.length > 0
                            ? rec.incompleteStages.map((n) => `Màn ${n}`).join(', ')
                            : 'Đủ 6 màn'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-slate-600 tabular-nums whitespace-nowrap">
                          {formatTimeMMSS(rec.elapsedSeconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
