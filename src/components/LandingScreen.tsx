import { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Users,
  User,
  Clock,
  Award,
  Building2,
  Volume2,
  VolumeX,
  CalendarDays,
  CheckCircle2,
  Shuffle,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { OFFICE_ASSETS, STAGE_METADATA } from '../data/accountingData';
import { ActiveGameState, GameMode, TeacherConfig } from '../types/game';
import { formatTimeMMSS } from '../utils/scoring';

const STAGE_CARD_SUMMARIES: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: 'Tiếp nhận, phân loại đúng nhóm chứng từ gốc và sàng lọc sớm hồ sơ thiếu thông tin.',
  2: 'Kiểm tra ngày tháng, mã số thuế, số tiền và chữ ký để chặn chứng từ sai lệch.',
  3: 'Phân tích nghiệp vụ kinh tế phát sinh để định khoản đúng tài khoản Nợ, Có và số tiền.',
  4: 'Nhập liệu đầy đủ ngày ghi sổ, chứng từ và bút toán Nợ – Có lên Sổ Nhật ký chung.',
  5: 'Đối chiếu sổ kế toán với quỹ tiền mặt, ngân hàng và kho để xử lý chênh lệch cuối ngày.',
  6: 'Tổng hợp chỉ tiêu báo cáo cuối ngày và bảo vệ kết quả, số liệu trước Kế toán trưởng.',
};

interface LandingScreenProps {
  config: TeacherConfig;
  savedGame: ActiveGameState | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartNewGame: (params: {
    workDayId: string;
    mode: GameMode;
    playerName: string;
    className: string;
    teamAName: string;
    teamBName: string;
  }) => void;
  onResumeGame: () => void;
  onOpenTeacher: () => void;
}

export function LandingScreen({
  config,
  savedGame,
  soundEnabled,
  onToggleSound,
  onStartNewGame,
  onResumeGame,
  onOpenTeacher,
}: LandingScreenProps) {
  const [selectedWorkDayId, setSelectedWorkDayId] = useState<string>(
    config.activeWorkDayId || config.workDays[0]?.id || 'day-1'
  );
  const [mode, setMode] = useState<GameMode>('individual');
  const [playerName, setPlayerName] = useState('');
  const [nameError, setNameError] = useState('');
  const [className, setClassName] = useState('');
  const [teamAName, setTeamAName] = useState('Đội A – Sổ Cái');
  const [teamBName, setTeamBName] = useState('Đội B – Kiểm Toán');
  const [heroImgError, setHeroImgError] = useState(false);
  const playerNameInputRef = useRef<HTMLInputElement>(null);

  // Keep selected work day synced if teacher adds/removes work days
  useEffect(() => {
    if (!config.workDays.some((d) => d.id === selectedWorkDayId)) {
      setSelectedWorkDayId(config.workDays[0]?.id || 'day-1');
    }
  }, [config.workDays, selectedWorkDayId]);

  const activeWorkDay =
    config.workDays.find((d) => d.id === selectedWorkDayId) || config.workDays[0];

  const activeTimeLimitMinutes =
    typeof activeWorkDay?.timeLimitMinutes === 'number' && activeWorkDay.timeLimitMinutes >= 1
      ? activeWorkDay.timeLimitMinutes
      : config.timeLimitMinutes;

  const validateBeforeStart = (): boolean => {
    if (mode === 'individual' && !playerName.trim()) {
      setNameError('Vui lòng nhập họ tên sinh viên trước khi bắt đầu làm bài để lưu bảng điểm và giấy chứng nhận.');
      playerNameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => playerNameInputRef.current?.focus(), 180);
      return false;
    }
    setNameError('');
    return true;
  };

  const triggerStartWithDay = (workDayId: string) => {
    if (!validateBeforeStart()) return;
    onStartNewGame({
      workDayId,
      mode,
      playerName: playerName.trim(),
      className: className.trim() || 'Lớp Kế toán thực hành',
      teamAName: teamAName.trim() || 'Đội A',
      teamBName: teamBName.trim() || 'Đội B',
    });
  };

  const triggerStart = () => {
    triggerStartWithDay(activeWorkDay?.id || config.activeWorkDayId);
  };

  const handleRandomExamStart = () => {
    if (config.workDays.length === 0) return;
    if (!validateBeforeStart()) return;
    const randomIndex = Math.floor(Math.random() * config.workDays.length);
    const pickedDay = config.workDays[randomIndex];
    setSelectedWorkDayId(pickedDay.id);
    onStartNewGame({
      workDayId: pickedDay.id,
      mode,
      playerName: playerName.trim(),
      className: className.trim() || 'Lớp Kế toán thực hành',
      teamAName: teamAName.trim() || 'Đội A',
      teamBName: teamBName.trim() || 'Đội B',
    });
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    triggerStart();
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0F2544]">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-extrabold tracking-tight text-[#0F2544] whitespace-nowrap shrink-0"
          >
            Kế Toán Viên Tập Sự
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#ngay-lam-viec"
              className="hover:text-[#0F2544] transition-colors whitespace-nowrap shrink-0"
            >
              Ngày làm việc
            </a>
            <a
              href="#lo-trinh"
              className="hover:text-[#0F2544] transition-colors whitespace-nowrap shrink-0"
            >
              Quy trình 6 màn
            </a>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex items-center gap-1.5 hover:text-[#0F2544] transition-colors whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#1D63B8]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              {soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={triggerStart}
              className="px-4 py-2 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Vào làm bài
            </button>
            <button
              type="button"
              onClick={onOpenTeacher}
              title="Khu vực Giảng viên (yêu cầu mật khẩu)"
              aria-label="Khu vực Giảng viên"
              className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-[#0F2544] transition-colors shrink-0"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Mission & Start Form */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 soft-3d-surface flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span>Virtual Accounting Office</span>
                <span aria-hidden="true">·</span>
                <span>{config.companyName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">MST: {config.companyTaxCode}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2544] leading-tight [text-wrap:balance]">
                Thử thách trở thành Kế toán viên chính thức
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Em vừa được nhận vào thực tập tại <strong>{config.companyName}</strong> ({config.companyIndustry}).
                Chọn một <strong>Ngày làm việc / Chủ đề</strong> bên dưới và hoàn tất trọn vẹn 6 bước nghiệp vụ kế toán cuối ngày.
              </p>

              <div className="text-xs text-slate-500 pt-1">
                Chế độ áp dụng: <span className="font-medium text-[#0F2544]">{config.accountingRegime}</span>
              </div>
            </div>

            <form onSubmit={handleStart} className="space-y-4 pt-4 border-t border-slate-100">
              {/* Mode Segmented Selector */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('individual')}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'individual'
                      ? 'bg-white text-[#0F2544] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2544]'
                  }`}
                >
                  <User className="w-4 h-4" />
                  Chế độ cá nhân
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('team');
                    setNameError('');
                  }}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'team'
                      ? 'bg-white text-[#0F2544] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2544]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Thi đua hai đội
                </button>
              </div>

              {mode === 'individual' ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="player-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Họ tên sinh viên <span className="text-rose-600">*</span>{' '}
                        <span className="font-normal text-slate-500">(bắt buộc)</span>
                      </label>
                      <input
                        ref={playerNameInputRef}
                        id="player-name"
                        type="text"
                        placeholder="VD: Nguyễn Minh Anh"
                        value={playerName}
                        onChange={(e) => {
                          setPlayerName(e.target.value);
                          if (nameError && e.target.value.trim()) setNameError('');
                        }}
                        aria-invalid={Boolean(nameError)}
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 ${
                          nameError
                            ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                            : 'border-slate-300 focus:ring-[#1D63B8]'
                        }`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="class-name"
                        className="block text-xs font-semibold text-slate-600 mb-1"
                      >
                        Lớp / Nhóm học phần{' '}
                        <span className="font-normal text-slate-500">(khuyến khích nhập)</span>
                      </label>
                      <input
                        id="class-name"
                        type="text"
                        placeholder="VD: CĐ Kế toán K24A"
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Nhập đầy đủ Họ tên (và Lớp) để lưu bảng điểm CSV và in Giấy chứng nhận điện tử cuối buổi.
                  </p>
                  {nameError && (
                    <p
                      role="alert"
                      className="flex items-start gap-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{nameError}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="team-a"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Tên Đội 1
                    </label>
                    <input
                      id="team-a"
                      type="text"
                      value={teamAName}
                      onChange={(e) => setTeamAName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-b"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Tên Đội 2
                    </label>
                    <input
                      id="team-b"
                      type="text"
                      value={teamBName}
                      onChange={(e) => setTeamBName(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-[#0F2544] focus:outline-none focus:ring-2 focus:ring-[#1D63B8]"
                    />
                  </div>
                </div>
              )}

              {activeWorkDay && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Bộ đề đang chọn:{' '}
                    <strong className="text-[#0F2544]">
                      {activeWorkDay.label} ({activeWorkDay.workDate})
                    </strong>{' '}
                    – {activeWorkDay.topic}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D63B8] hover:bg-[#16529A] text-white text-sm font-bold transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Bắt đầu công việc
                </button>

                {savedGame && !savedGame.finishedAt && (
                  <button
                    type="button"
                    onClick={onResumeGame}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#0F2544] bg-white hover:bg-slate-50 text-[#0F2544] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Tiếp tục Màn {savedGame.currentStage} ({formatTimeMMSS(savedGame.remainingSeconds)})
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right 3D Office Diorama Visual */}
          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0F2544] soft-3d-surface min-h-[340px]">
            {!heroImgError ? (
              <img
                src={OFFICE_ASSETS.heroScene}
                alt={`Không gian văn phòng kế toán 3D ${config.companyName}`}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white">
                <Building2 className="w-12 h-12 text-[#E2B13C] mb-3" />
                <p className="font-bold text-lg">{config.companyName}</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#09172B]/90 via-[#09172B]/55 to-transparent p-6 text-white">
              <p className="text-xs font-medium text-[#E2B13C]">
                Không gian mô phỏng phòng Kế toán thực tế
              </p>
              <p className="text-base font-bold mt-1">
                Bàn làm việc · Phần mềm kế toán · Tủ chứng từ · Phòng Kế toán trưởng
              </p>
            </div>
          </div>
        </section>

        {/* Dynamic Work Day / Topic Selector Cards */}
        <section id="ngay-lam-viec" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F2544]">
                Chọn Ngày làm việc / Chủ đề ({config.workDays.length} bộ đề)
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Sinh viên tự chọn theo chủ đề bên dưới hoặc dùng chế độ kiểm tra bốc ngẫu nhiên 1 bộ đề trong danh sách hiện có.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRandomExamStart}
                disabled={config.workDays.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2544] hover:bg-[#183866] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shadow-xs"
              >
                <Shuffle className="w-4 h-4 text-[#E2B13C] shrink-0" />
                Chế độ kiểm tra: Bốc ngẫu nhiên 1 ngày làm việc
              </button>
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              config.workDays.length === 1
                ? 'md:grid-cols-1'
                : config.workDays.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {config.workDays.map((day) => {
              const isSelected = day.id === (activeWorkDay?.id || selectedWorkDayId);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setSelectedWorkDayId(day.id)}
                  className={`text-left rounded-xl p-5 border transition-all soft-3d-surface flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#0F2544] text-white border-[#0F2544]'
                      : 'bg-white hover:bg-slate-50 text-[#0F2544] border-slate-200'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <CalendarDays
                          className={`w-4 h-4 ${isSelected ? 'text-[#E2B13C]' : 'text-[#1D63B8]'}`}
                        />
                        <span className="font-bold">{day.label}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`tabular-nums ${
                            isSelected ? 'text-[#E2B13C] font-semibold' : 'text-slate-600'
                          }`}
                        >
                          Ngày {day.workDate}
                        </span>
                      </div>
                      {isSelected && <CheckCircle2 className="w-5 h-5 text-[#E2B13C] shrink-0" />}
                    </div>

                    <h3 className="text-base font-bold leading-snug">{day.topic}</h3>
                  </div>

                  <div
                    className={`pt-3 border-t text-xs flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums ${
                      isSelected
                        ? 'border-white/15 text-slate-300'
                        : 'border-slate-100 text-slate-500'
                    }`}
                  >
                    <span>{Math.min(day.stage1QuestionCount, day.stage1Docs.length)} chứng từ</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {Math.min(day.stage3QuestionCount, day.stage3Transactions.length)} định khoản
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{day.stage4Tasks.length} bút toán ghi sổ</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {Math.min(day.stage5QuestionCount, day.stage5Cases.length)} đối chiếu
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Full-Width 4-Column Key Rules Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Award className="w-4 h-4 text-[#C69214]" />
              Thang điểm đánh giá
            </div>
            <div className="text-2xl font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
              100 điểm
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Đúng nhận đủ điểm · Dùng gợi ý nhận 50% điểm · Sai 0 điểm
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Clock className="w-4 h-4 text-[#1D63B8]" />
              Thời gian đếm ngược
            </div>
            <div className="text-2xl font-mono font-bold text-[#0F2544] mt-1 tabular-nums">
              {activeTimeLimitMinutes}:00 phút
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Cảnh báo khi còn 2 phút · Hoàn thành sớm nhận Huy hiệu tốc độ
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Building2 className="w-4 h-4 text-[#0F2544]" />
              Doanh nghiệp giả lập
            </div>
            <div className="text-lg font-bold text-[#0F2544] mt-1 truncate">
              {config.companyName}
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              MST: {config.companyTaxCode}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Users className="w-4 h-4 text-emerald-700" />
              Sẵn sàng cho lớp học
            </div>
            <div className="text-lg font-bold text-[#0F2544] mt-1">
              Cá nhân & Thi đua 2 đội
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Không cần đăng nhập · Xuất bảng điểm CSV & in Giấy chứng nhận
            </p>
          </div>
        </section>

        {/* 6-Stage Workflow Roadmap */}
        <section id="lo-trinh" className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F2544]">
              Quy trình 6 thử thách nghiệp vụ kế toán
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Hoàn thành từng nhiệm vụ để mở khóa giai đoạn tiếp theo trong chu trình kế toán cuối ngày.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {([1, 2, 3, 4, 5, 6] as const).map((num) => {
              const meta = STAGE_METADATA[num];
              return (
                <div
                  key={num}
                  className="bg-white border border-slate-200 rounded-xl p-5 soft-3d-surface flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-mono font-bold text-[#1D63B8]">
                        0{num}. {meta.zoneName}
                      </span>
                      <span className="font-mono font-semibold text-[#0F2544] tabular-nums">
                        {meta.maxPoints} điểm
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0F2544]">{meta.shortTitle}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {STAGE_CARD_SUMMARIES[num]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Office Characters Showcase */}
        <section id="nhan-su" className="space-y-4 pb-8">
          <h2 className="text-xl font-bold text-[#0F2544]">
            Đội ngũ đồng hành trong văn phòng ảo
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['chief', 'intern', 'colleague', 'partner'] as const).map((key) => {
              const char = OFFICE_ASSETS.characters[key];
              const descriptions: Record<typeof key, string> = {
                chief: 'Giao nhiệm vụ, kiểm tra định khoản và phỏng vấn bảo vệ báo cáo cuối ngày.',
                intern: 'Vai trò của người chơi – xử lý chứng từ, sổ sách và bảo vệ kết quả.',
                colleague: 'Chuyển giao tập chứng từ đầu ca và hướng dẫn thao tác trên phần mềm.',
                partner: 'Cung cấp hóa đơn, chứng từ giao dịch và biên bản đối chiếu công nợ.',
              };
              return (
                <div
                  key={key}
                  className="bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface flex items-center gap-3.5"
                >
                  <img
                    src={char.avatar}
                    alt={char.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#0F2544] truncate">{char.name}</div>
                    <div className="text-xs font-medium text-[#1D63B8]">{char.role}</div>
                    <p className="text-xs text-slate-500 mt-1 leading-snug">{descriptions[key]}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Kế Toán Viên Tập Sự – Virtual Accounting Office · Học liệu mô phỏng thực hành cho sinh viên Trung cấp &amp; Cao đẳng Kế toán
          </span>
          <button
            type="button"
            onClick={onOpenTeacher}
            title="Khu vực Giảng viên (yêu cầu mật khẩu)"
            aria-label="Mở khóa khu vực Giảng viên"
            className="inline-flex items-center gap-1 text-slate-400 hover:text-[#0F2544] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
