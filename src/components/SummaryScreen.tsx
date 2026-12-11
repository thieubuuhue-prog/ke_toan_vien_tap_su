import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Printer,
  RotateCcw,
  BookOpenCheck,
  MessageSquareText,
  Zap,
  AlertTriangle,
  Trophy,
  Lock,
} from 'lucide-react';
import { OFFICE_ASSETS, STAGE_METADATA } from '../data/accountingData';
import { ActiveGameState, TeacherConfig, WorkDayDataset } from '../types/game';
import {
  analyzeSkills,
  calculateStageScore,
  calculateTotalScore,
  formatTimeMMSS,
  getCompetencyRating,
} from '../utils/scoring';
import { ConfettiOverlay } from './ConfettiOverlay';
import { CharacterDialog } from './CharacterDialog';
import { WorkDaySummaryCard } from './WorkDaySummaryCard';

interface SummaryScreenProps {
  game: ActiveGameState;
  config: TeacherConfig;
  workDay: WorkDayDataset;
  onReplay: () => void;
  onOpenTeacher: () => void;
}

export function SummaryScreen({
  game,
  config,
  workDay,
  onReplay,
  onOpenTeacher,
}: SummaryScreenProps) {
  const [activeTab, setActiveTab] = useState<'certificate' | 'feedback' | 'answers'>('certificate');

  const totalScore = calculateTotalScore(game.stages);
  const rating = getCompetencyRating(totalScore);
  const skills = analyzeSkills(game.stages);
  const elapsedSeconds = Math.max(0, game.totalSeconds - game.remainingSeconds);

  const completedStagesList = ([1, 2, 3, 4, 5, 6] as const).filter(
    (s) => game.stages[s].completed
  );
  const incompleteStages = ([1, 2, 3, 4, 5, 6] as const).filter(
    (s) => !game.stages[s].completed
  );
  const allCompleted = completedStagesList.length === 6;
  const speedBadge = allCompleted && !game.timedOut && game.remainingSeconds > 0;

  let correctItems = 0;
  let totalItems = 0;
  ([1, 2, 3, 4, 5, 6] as const).forEach((s) => {
    const arr = Object.values(game.stages[s].items);
    totalItems += arr.length;
    correctItems += arr.filter((i) => i.correct).length;
  });

  const workDateDisplay = game.workDate || config.workDate;

  const displayName =
    game.mode === 'team'
      ? `${game.teamAName} & ${game.teamBName}`
      : game.playerName || 'Sinh viên thực tập';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0F2544] py-8 px-4 sm:px-6">
      <ConfettiOverlay active={allCompleted && !game.timedOut} />

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Banner */}
        <div className="bg-[#0F2544] text-white rounded-2xl p-6 sm:p-8 soft-3d-surface no-print">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-semibold text-[#E2B13C]">
                {config.companyName} · {game.workDayLabel} ({workDateDisplay}) · {game.topic}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {allCompleted && !game.timedOut
                  ? 'CHÚC MỪNG! BẠN ĐÃ HOÀN THÀNH KỲ THỰC TẬP KẾ TOÁN!'
                  : 'HẾT GIỜ LÀM VIỆC – TỔNG KẾT KẾT QUẢ THỰC TẬP'}
              </h1>
              <p className="text-sm text-slate-300">{rating.summary}</p>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-xl px-5 py-4 text-center min-w-[160px]">
              <div className="text-xs text-slate-300">Tổng điểm đạt được</div>
              <div className="text-4xl font-mono font-extrabold text-[#E2B13C] mt-1 tabular-nums">
                {totalScore}
                <span className="text-lg text-slate-300">/100</span>
              </div>
              <div className="text-xs font-semibold text-white mt-1">{rating.label}</div>
            </div>
          </div>

          {speedBadge && (
            <div className="mt-4 pt-4 border-t border-white/15 flex items-center gap-2 text-sm text-[#FFE28A] font-semibold">
              <Zap className="w-4 h-4 fill-current" />
              Huy hiệu Tốc độ: Hoàn thành toàn bộ 6 thử thách sớm hơn{' '}
              <span className="font-mono tabular-nums">{formatTimeMMSS(game.remainingSeconds)}</span>!
            </div>
          )}

          {incompleteStages.length > 0 && (
            <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Nhiệm vụ chưa hoàn thành (hiển thị cho giảng viên):{' '}
                {incompleteStages
                  .map((s) => `Màn ${s} (${STAGE_METADATA[s].shortTitle})`)
                  .join(', ')}
              </span>
            </div>
          )}
        </div>

        {/* 1-Day Accounting Workflow Summary Box */}
        <div className="no-print">
          <WorkDaySummaryCard game={game} workDay={workDay} />
        </div>

        {/* Team Mode Scoreboard */}
        {game.mode === 'team' && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface no-print">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-5 h-5 text-[#C69214]" />
              <h2 className="text-base font-bold text-[#0F2544]">Kết quả thi đua hai đội</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-xl border ${
                  game.teamAScore >= game.teamBScore
                    ? 'bg-blue-50/60 border-[#1D63B8]'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs text-slate-500">Đội 1</div>
                <div className="text-lg font-bold text-[#0F2544]">{game.teamAName}</div>
                <div className="text-2xl font-mono font-bold text-[#1D63B8] mt-1 tabular-nums">
                  {Math.round(game.teamAScore * 10) / 10} điểm
                </div>
              </div>
              <div
                className={`p-4 rounded-xl border ${
                  game.teamBScore >= game.teamAScore
                    ? 'bg-amber-50/60 border-[#C69214]'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs text-slate-500">Đội 2</div>
                <div className="text-lg font-bold text-[#0F2544]">{game.teamBName}</div>
                <div className="text-2xl font-mono font-bold text-[#A87A0E] mt-1 tabular-nums">
                  {Math.round(game.teamBScore * 10) / 10} điểm
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="text-xs text-slate-500">Thời gian hoàn thành</div>
            <div className="text-2xl font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
              {formatTimeMMSS(elapsedSeconds)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Giới hạn {formatTimeMMSS(game.totalSeconds)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="text-xs text-slate-500">Số nhiệm vụ hoàn thành</div>
            <div className="text-2xl font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
              {completedStagesList.length}/6
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Chu trình kế toán cuối ngày</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="text-xs text-slate-500">Số câu trả lời đúng</div>
            <div className="text-2xl font-mono font-bold text-emerald-700 mt-1 tabular-nums">
              {correctItems}/{totalItems}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Tỷ lệ {totalItems > 0 ? Math.round((correctItems / totalItems) * 100) : 0}%
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="text-xs text-slate-500">Xếp loại năng lực</div>
            <div className="text-base font-bold text-[#1D63B8] mt-1.5 leading-snug">
              {rating.label}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">{displayName}</div>
          </div>
        </div>

        {/* Action & Tab Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'certificate'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Award className="w-4 h-4" />
              Giấy chứng nhận
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('feedback')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'feedback'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquareText className="w-4 h-4" />
              Xem nhận xét
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('answers')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'answers'
                  ? 'bg-[#0F2544] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpenCheck className="w-4 h-4" />
              Xem đáp án
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-[#0F2544] whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              In kết quả
            </button>
            <button
              type="button"
              onClick={onOpenTeacher}
              title="Chỉ dành cho Giảng viên (yêu cầu mật khẩu)"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-600 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              Bảng điểm giảng viên
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D63B8] hover:bg-[#16529A] text-white text-sm font-semibold whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
          </div>
        </div>

        {/* TAB 1: ELECTRONIC CERTIFICATE */}
        {activeTab === 'certificate' && (
          <div className="space-y-5">
            <div className="no-print">
              <CharacterDialog
                character="chief"
                mood={totalScore >= 65 ? 'happy' : 'alert'}
                message={skills.chiefFeedback}
                sublabel="Nhận xét của Kế toán trưởng"
                companyName={config.companyName}
              />
            </div>

            <div className="print-only-area bg-white border-2 border-[#0F2544] rounded-2xl p-3 soft-3d-surface">
              <div className="border border-[#C69214] rounded-xl p-8 sm:p-12 text-center space-y-6 bg-gradient-to-b from-white via-[#FCFBF7] to-white">
                <div className="space-y-1">
                  <p className="text-xs font-bold tracking-widest text-[#A87A0E] uppercase">
                    {config.companyName} · MST: {config.companyTaxCode}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {config.companyIndustry} · {config.accountingRegime}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2544] tracking-tight pt-1">
                    CHỨNG NHẬN HOÀN THÀNH THỬ THÁCH KẾ TOÁN VIÊN TẬP SỰ
                  </h2>
                </div>

                <div className="w-24 h-0.5 bg-[#C69214] mx-auto" />

                <div className="space-y-2">
                  <p className="text-sm text-slate-600">Chứng nhận sinh viên / đội thực hành:</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#1D63B8]">
                    {displayName}
                  </p>
                  {game.className && (
                    <p className="text-sm text-slate-500">Đơn vị / Lớp: {game.className}</p>
                  )}
                  <p className="text-xs font-semibold text-[#0F2544]">
                    {game.workDayLabel} · Chủ đề: {game.topic}
                  </p>
                </div>

                <p className="text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
                  Đã tham gia và thực hiện quy trình nghiệp vụ kế toán thực hành cuối ngày gồm:
                  Tiếp nhận chứng từ, Kiểm tra chứng từ, Định khoản nghiệp vụ, Ghi Sổ Nhật ký chung,
                  Đối chiếu số liệu và Lập báo cáo tổng hợp.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto pt-2">
                  <div className="border border-slate-200 rounded-xl p-3 bg-white">
                    <div className="text-xs text-slate-500">Điểm tổng kết</div>
                    <div className="text-xl font-mono font-extrabold text-[#0F2544] tabular-nums mt-0.5">
                      {totalScore} / 100
                    </div>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3 bg-white">
                    <div className="text-xs text-slate-500">Xếp loại năng lực</div>
                    <div className="text-sm font-bold text-[#1D63B8] mt-1">{rating.label}</div>
                  </div>
                  <div className="border border-slate-200 rounded-xl p-3 bg-white">
                    <div className="text-xs text-slate-500">Ngày làm việc</div>
                    <div className="text-sm font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
                      {workDateDisplay}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-8 max-w-2xl mx-auto text-sm">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-full border-2 border-[#C69214] bg-[#FEF9E7] text-[#A87A0E] flex flex-col items-center justify-center mx-auto font-bold text-[10px]">
                      <Award className="w-6 h-6 mb-0.5" />
                      ĐẠT CHUẨN
                    </div>
                    {speedBadge && (
                      <div className="text-xs font-semibold text-[#A87A0E] mt-1.5">
                        Kèm Huy hiệu Tốc độ
                      </div>
                    )}
                  </div>

                  <div className="text-center space-y-1">
                    <div className="text-xs text-slate-500">Xác nhận của Kế toán trưởng</div>
                    <div className="font-bold text-[#0F2544] text-base">
                      {OFFICE_ASSETS.characters.chief.name}
                    </div>
                    <div className="text-xs text-slate-500">{config.companyName}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SKILLS & DETAILED FEEDBACK */}
        {activeTab === 'feedback' && (
          <div className="space-y-5 no-print">
            <CharacterDialog
              character="chief"
              mood={totalScore >= 65 ? 'happy' : 'alert'}
              message={skills.chiefFeedback}
              sublabel="Đánh giá chuyên môn chi tiết"
              companyName={config.companyName}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-3">
                <h3 className="text-base font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  Những kỹ năng đã đạt
                </h3>
                {skills.achieved.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Chưa có kỹ năng nào đạt ngưỡng từ 70% trở lên. Hãy xem lại đáp án và thử lại nhé!
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-slate-700">
                    {skills.achieved.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-3">
                <h3 className="text-base font-bold text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Những kỹ năng cần cải thiện
                </h3>
                {skills.toImprove.length === 0 ? (
                  <p className="text-sm text-emerald-700 font-medium">
                    Tuyệt vời! Tất cả 6 nhóm kỹ năng kế toán của em đều đạt mức tốt trở lên.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm text-slate-700">
                    {skills.toImprove.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Stage Breakdown Table */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface">
              <h3 className="text-base font-bold text-[#0F2544] mb-3">
                Bảng tổng hợp điểm chi tiết 6 thử thách
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                      <th className="py-2.5 px-3 font-semibold">Thử thách</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Điểm đạt</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Điểm tối đa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {([1, 2, 3, 4, 5, 6] as const).map((s) => {
                      const st = game.stages[s];
                      return (
                        <tr key={s}>
                          <td className="py-2.5 px-3 font-medium text-[#0F2544]">
                            Màn {s}: {STAGE_METADATA[s].shortTitle}
                          </td>
                          <td className="py-2.5 px-3 text-xs">
                            {st.completed ? (
                              <span className="text-emerald-700 font-semibold">Hoàn thành</span>
                            ) : (
                              <span className="text-amber-700 font-semibold">Chưa hoàn thành</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-right text-[#1D63B8] tabular-nums">
                            {calculateStageScore(st)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-right text-slate-500 tabular-nums">
                            {st.maxScore}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FULL ANSWER KEY REVIEW */}
        {activeTab === 'answers' && (
          <div className="space-y-4 no-print">
            {([1, 2, 3, 4, 5, 6] as const).map((s) => {
              const items = Object.values(game.stages[s].items);
              return (
                <div
                  key={s}
                  className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-[#0F2544]">
                      Màn {s}: {STAGE_METADATA[s].shortTitle}
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#1D63B8] tabular-nums">
                      {calculateStageScore(game.stages[s])}/{game.stages[s].maxScore} điểm
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      Chưa thực hiện nhiệm vụ nào trong màn này.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {items.map((item, idx) => (
                        <div key={item.itemId} className="py-2.5 flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 font-semibold text-[#0F2544]">
                              {item.correct ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                              <span>
                                Mục {idx + 1}{' '}
                                {item.hintUsed ? '(có dùng gợi ý -50%)' : ''}
                              </span>
                            </div>
                            <p className="text-slate-600">
                              <span className="font-semibold">Câu trả lời của em:</span>{' '}
                              {item.userAnswerSummary}
                            </p>
                            <p className="text-emerald-800">
                              <span className="font-semibold">Đáp án chuẩn:</span>{' '}
                              {item.correctAnswerSummary}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-slate-700 shrink-0 tabular-nums">
                            +{item.pointsEarned}/{item.maxPoints}đ
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
