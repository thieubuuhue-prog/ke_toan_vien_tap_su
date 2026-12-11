import { FileCheck2, ShieldAlert, BookOpenCheck, Scale, CalendarDays } from 'lucide-react';
import { ActiveGameState, WorkDayDataset } from '../types/game';

interface WorkDaySummaryCardProps {
  game: ActiveGameState;
  workDay: WorkDayDataset;
  compact?: boolean;
}

export function WorkDaySummaryCard({ game, workDay, compact = false }: WorkDaySummaryCardProps) {
  const activeStage1Docs = workDay.stage1Docs.slice(0, workDay.stage1QuestionCount);
  const activeStage3Txs = workDay.stage3Transactions.slice(0, workDay.stage3QuestionCount);
  const activeStage5Cases = workDay.stage5Cases.slice(0, workDay.stage5QuestionCount);

  const stage1Processed = activeStage1Docs.filter((d) => Boolean(game.stages[1].items[d.id])).length;

  // Defective vouchers/tax/document errors in Stage 1 + Stage 2
  const defectiveStage1 = activeStage1Docs.filter((d) => !d.isCompleteAndValid);
  const defectiveStage2 = workDay.stage2Cases.filter((c) => !c.isValid);
  const totalErrorItems = defectiveStage1.length + defectiveStage2.length;
  const detectedErrors =
    defectiveStage1.filter((d) => game.stages[1].items[d.id]?.correct).length +
    defectiveStage2.filter((c) => game.stages[2].items[c.id]?.correct).length;

  const stage3Done = activeStage3Txs.filter((tx) => Boolean(game.stages[3].items[tx.id])).length;
  const stage4Done = workDay.stage4Tasks.filter((t) => Boolean(game.stages[4].items[t.id])).length;

  const stage5Done = activeStage5Cases.filter((c) => Boolean(game.stages[5].items[c.id])).length;

  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl soft-3d-surface ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#1D63B8] shrink-0" />
          <h3 className="text-sm sm:text-base font-bold text-[#0F2544]">
            Tóm tắt 1 ngày làm việc
          </h3>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {game.workDayLabel || workDay.label} ({game.workDate || workDay.workDate}) ·{' '}
          {game.topic || workDay.topic}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <FileCheck2 className="w-3.5 h-3.5 text-[#1D63B8] shrink-0" />
            Chứng từ đã xử lý
          </div>
          <div className="text-xl font-mono font-extrabold text-[#0F2544] mt-1 tabular-nums">
            {stage1Processed}
            <span className="text-xs font-normal text-slate-500">/{activeStage1Docs.length} chứng từ</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Tiếp nhận & phân loại Chặng 1</div>
        </div>

        <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            Lỗi chứng từ / thuế phát hiện
          </div>
          <div className="text-xl font-mono font-extrabold text-[#0F2544] mt-1 tabular-nums">
            {detectedErrors}
            <span className="text-xs font-normal text-slate-500">/{totalErrorItems} lỗi</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Kiểm soát Chặng 1 & Chặng 2</div>
        </div>

        <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Nghiệp vụ định khoản – ghi sổ
          </div>
          <div className="text-base font-mono font-extrabold text-[#0F2544] mt-1.5 tabular-nums">
            {stage3Done}/{activeStage3Txs.length} ĐK · {stage4Done}/{workDay.stage4Tasks.length} GS
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Định khoản Chặng 3 & Sổ NKC Chặng 4</div>
        </div>

        <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Scale className="w-3.5 h-3.5 text-[#A87A0E] shrink-0" />
            Chênh lệch đã đối chiếu
          </div>
          <div className="text-xl font-mono font-extrabold text-[#0F2544] mt-1 tabular-nums">
            {stage5Done}
            <span className="text-xs font-normal text-slate-500">/{activeStage5Cases.length} tình huống</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Đối chiếu quỹ, ngân hàng & kho Chặng 5</div>
        </div>
      </div>
    </div>
  );
}
