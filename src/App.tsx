import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Volume2,
  VolumeX,
  Music,
  CheckCircle2,
  Lock,
  RotateCcw,
  Home,
  AlertTriangle,
  Users,
  Award,
  Target,
} from 'lucide-react';
import {
  createDefaultTeacherConfig,
  DEFAULT_TEACHER_PASSWORD,
  normalizeTeacherConfig,
  STAGE_METADATA,
  syncActiveWorkDayToTopLevel,
} from './data/accountingData';
import {
  ActiveGameState,
  AttemptRecord,
  GameMode,
  ItemResult,
  PostedLedgerRow,
  ScreenId,
  StageProgress,
  TeacherConfig,
  WorkDayDataset,
} from './types/game';
import {
  buildAttemptRecord,
  calculateStageScore,
  calculateTotalScore,
  formatTimeMMSS,
} from './utils/scoring';
import { soundEngine } from './utils/sound';
import { LandingScreen } from './components/LandingScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { TeacherPanel } from './components/TeacherPanel';
import { TeacherAuthModal } from './components/TeacherAuthModal';
import { CompanyInfoBar } from './components/CompanyInfoBar';
import { WorkDayDossierDrawer } from './components/WorkDayDossierDrawer';
import { Stage1ReceiveDocs } from './components/stages/Stage1ReceiveDocs';
import { Stage2InspectDocs } from './components/stages/Stage2InspectDocs';
import { Stage3JournalEntry } from './components/stages/Stage3JournalEntry';
import { Stage4LedgerPosting } from './components/stages/Stage4LedgerPosting';
import { Stage5Reconciliation } from './components/stages/Stage5Reconciliation';
import { Stage6ReportDefense } from './components/stages/Stage6ReportDefense';

const STORAGE_CONFIG_KEY = 'vao_teacher_config_v2';
const STORAGE_GAME_KEY = 'vao_active_game_v2';
const STORAGE_HISTORY_KEY = 'vao_attempt_history_v1';

function createFreshGameState(
  config: TeacherConfig,
  selectedDay: WorkDayDataset,
  params: {
    mode: GameMode;
    playerName: string;
    className: string;
    teamAName: string;
    teamBName: string;
  }
): ActiveGameState {
  const effectiveMinutes =
    typeof selectedDay.timeLimitMinutes === 'number' && selectedDay.timeLimitMinutes >= 1
      ? selectedDay.timeLimitMinutes
      : config.timeLimitMinutes;
  const totalSeconds = Math.max(60, effectiveMinutes * 60);
  const emptyStages: Record<1 | 2 | 3 | 4 | 5 | 6, StageProgress> = {
    1: { stageNumber: 1, completed: false, score: 0, maxScore: 10, items: {} },
    2: { stageNumber: 2, completed: false, score: 0, maxScore: 15, items: {} },
    3: { stageNumber: 3, completed: false, score: 0, maxScore: 30, items: {} },
    4: { stageNumber: 4, completed: false, score: 0, maxScore: 15, items: {} },
    5: { stageNumber: 5, completed: false, score: 0, maxScore: 15, items: {} },
    6: { stageNumber: 6, completed: false, score: 0, maxScore: 15, items: {} },
  };

  return {
    sessionId: `sess-${Date.now()}`,
    workDayId: selectedDay.id,
    workDayLabel: selectedDay.label,
    workDate: selectedDay.workDate,
    topic: selectedDay.topic,
    mode: params.mode,
    playerName: params.playerName,
    className: params.className,
    teamAName: params.teamAName,
    teamBName: params.teamBName,
    activeTeam: 'A',
    teamAScore: 0,
    teamBScore: 0,
    currentStage: 1,
    highestUnlockedStage: 1,
    remainingSeconds: totalSeconds,
    totalSeconds,
    startedAt: new Date().toISOString(),
    timedOut: false,
    stages: emptyStages,
    postedLedgerRows: [],
  };
}

export default function App() {
  const [config, setConfig] = useState<TeacherConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (raw) return normalizeTeacherConfig(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
    return createDefaultTeacherConfig();
  });

  const [history, setHistory] = useState<AttemptRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw) return JSON.parse(raw) as AttemptRecord[];
    } catch {
      // ignore
    }
    return [];
  });

  const [game, setGame] = useState<ActiveGameState | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_GAME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ActiveGameState>;
        const fallbackDay = config.workDays[0];
        return {
          ...(parsed as ActiveGameState),
          workDayId: parsed.workDayId || fallbackDay.id,
          workDayLabel: parsed.workDayLabel || fallbackDay.label,
          workDate: parsed.workDate || fallbackDay.workDate,
          topic: parsed.topic || fallbackDay.topic,
        };
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [screen, setScreen] = useState<ScreenId>('landing');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('landing');
  const [showTeacherAuthModal, setShowTeacherAuthModal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bgmEnabled, setBgmEnabled] = useState(false);

  const recordedSessionsRef = useRef<Set<string>>(new Set());

  // Persist active game progress automatically
  useEffect(() => {
    try {
      if (game) {
        localStorage.setItem(STORAGE_GAME_KEY, JSON.stringify(game));
      } else {
        localStorage.removeItem(STORAGE_GAME_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [game]);

  // Persist history
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  const finalizeAndArchive = useCallback(
    (finalGame: ActiveGameState) => {
      if (!recordedSessionsRef.current.has(finalGame.sessionId)) {
        recordedSessionsRef.current.add(finalGame.sessionId);
        const rec = buildAttemptRecord(finalGame, config);
        setHistory((prev) => [rec, ...prev]);
      }
      setScreen('summary');
    },
    [config]
  );

  // Accurate 1-second countdown timer while on active game screen
  useEffect(() => {
    if (screen !== 'game' || !game || game.finishedAt || game.timedOut) return;

    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (!prev || prev.finishedAt || prev.timedOut) return prev;
        if (prev.remainingSeconds <= 1) {
          const timedOutGame: ActiveGameState = {
            ...prev,
            remainingSeconds: 0,
            timedOut: true,
            finishedAt: new Date().toISOString(),
          };
          soundEngine.playWrong();
          window.setTimeout(() => finalizeAndArchive(timedOutGame), 50);
          return timedOutGame;
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, game?.finishedAt, game?.timedOut, finalizeAndArchive]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (!next) setBgmEnabled(false);
  };

  const handleToggleBgm = () => {
    if (!soundEnabled) {
      setSoundEnabled(true);
      soundEngine.setEnabled(true);
    }
    const next = !bgmEnabled;
    setBgmEnabled(next);
    soundEngine.setBgmEnabled(next);
  };

  const handleSaveConfig = (nextConfig: TeacherConfig) => {
    const normalized = normalizeTeacherConfig(nextConfig);
    setConfig(normalized);
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(normalized));
    } catch {
      // ignore
    }
  };

  const handleStartNewGame = (params: {
    mode: GameMode;
    playerName: string;
    className: string;
    teamAName: string;
    teamBName: string;
    workDayId: string;
  }) => {
    const selectedDay =
      config.workDays.find((d) => d.id === params.workDayId) || config.workDays[0];
    if (selectedDay.id !== config.activeWorkDayId) {
      const syncedConfig = syncActiveWorkDayToTopLevel({
        ...config,
        activeWorkDayId: selectedDay.id,
      });
      handleSaveConfig(syncedConfig);
    }
    const fresh = createFreshGameState(config, selectedDay, params);
    setGame(fresh);
    setScreen('game');
    soundEngine.playDocumentOpen();
  };

  const handleResumeGame = () => {
    if (!game) return;
    setScreen(game.finishedAt ? 'summary' : 'game');
    soundEngine.playDocumentOpen();
  };

  const handleReplay = () => {
    soundEngine.stopBgm();
    setBgmEnabled(false);
    setGame(null);
    setScreen('landing');
  };

  const handleOpenTeacher = () => {
    setShowTeacherAuthModal(true);
  };

  const handleTeacherAuthSuccess = () => {
    setShowTeacherAuthModal(false);
    setPreviousScreen(screen);
    setScreen('teacher');
  };

  const handleRecordStageResult = (stageNum: 1 | 2 | 3 | 4 | 5 | 6, result: ItemResult) => {
    setGame((prev) => {
      if (!prev || prev.timedOut || prev.finishedAt) return prev;
      const targetStage = prev.stages[stageNum];
      const nextItems = { ...targetStage.items, [result.itemId]: result };
      const updatedStage: StageProgress = {
        ...targetStage,
        items: nextItems,
      };
      updatedStage.score = calculateStageScore(updatedStage);

      let nextTeamA = prev.teamAScore;
      let nextTeamB = prev.teamBScore;
      let nextActiveTeam = prev.activeTeam;
      if (prev.mode === 'team') {
        if (prev.activeTeam === 'A') {
          nextTeamA = Math.round((nextTeamA + result.pointsEarned) * 100) / 100;
          nextActiveTeam = 'B';
        } else {
          nextTeamB = Math.round((nextTeamB + result.pointsEarned) * 100) / 100;
          nextActiveTeam = 'A';
        }
      }

      return {
        ...prev,
        teamAScore: nextTeamA,
        teamBScore: nextTeamB,
        activeTeam: nextActiveTeam,
        stages: {
          ...prev.stages,
          [stageNum]: updatedStage,
        },
      };
    });
  };

  const handlePostLedgerRow = (result: ItemResult, row: PostedLedgerRow) => {
    setGame((prev) => {
      if (!prev || prev.timedOut || prev.finishedAt) return prev;
      const targetStage = prev.stages[4];
      const nextItems = { ...targetStage.items, [result.itemId]: result };
      const updatedStage: StageProgress = {
        ...targetStage,
        items: nextItems,
      };
      updatedStage.score = calculateStageScore(updatedStage);

      let nextTeamA = prev.teamAScore;
      let nextTeamB = prev.teamBScore;
      let nextActiveTeam = prev.activeTeam;
      if (prev.mode === 'team') {
        if (prev.activeTeam === 'A') {
          nextTeamA = Math.round((nextTeamA + result.pointsEarned) * 100) / 100;
          nextActiveTeam = 'B';
        } else {
          nextTeamB = Math.round((nextTeamB + result.pointsEarned) * 100) / 100;
          nextActiveTeam = 'A';
        }
      }

      return {
        ...prev,
        teamAScore: nextTeamA,
        teamBScore: nextTeamB,
        activeTeam: nextActiveTeam,
        postedLedgerRows: [...prev.postedLedgerRows, row],
        stages: {
          ...prev.stages,
          4: updatedStage,
        },
      };
    });
  };

  const handleCompleteStage = (stageNum: 1 | 2 | 3 | 4 | 5) => {
    soundEngine.playStageComplete();
    const nextStage = (stageNum + 1) as 2 | 3 | 4 | 5 | 6;
    setGame((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        currentStage: nextStage,
        highestUnlockedStage: Math.max(prev.highestUnlockedStage, nextStage) as
          | 1
          | 2
          | 3
          | 4
          | 5
          | 6,
        stages: {
          ...prev.stages,
          [stageNum]: {
            ...prev.stages[stageNum],
            completed: true,
          },
        },
      };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishGame = () => {
    if (!game) return;
    soundEngine.playGrandVictory();
    const finishedGame: ActiveGameState = {
      ...game,
      finishedAt: new Date().toISOString(),
      stages: {
        ...game.stages,
        6: {
          ...game.stages[6],
          completed: true,
        },
      },
    };
    setGame(finishedGame);
    finalizeAndArchive(finishedGame);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Active Work Day dataset for the current game session
  const activeWorkDay = useMemo(() => {
    if (game?.workDayId) {
      const match = config.workDays.find((d) => d.id === game.workDayId);
      if (match) return match;
    }
    return (
      config.workDays.find((d) => d.id === config.activeWorkDayId) || config.workDays[0]
    );
  }, [config.workDays, config.activeWorkDayId, game?.workDayId]);

  const stage1Docs = useMemo(
    () => activeWorkDay.stage1Docs.slice(0, activeWorkDay.stage1QuestionCount),
    [activeWorkDay]
  );

  const stage3Transactions = useMemo(
    () => activeWorkDay.stage3Transactions.slice(0, activeWorkDay.stage3QuestionCount),
    [activeWorkDay]
  );

  const stage5Cases = useMemo(
    () => activeWorkDay.stage5Cases.slice(0, activeWorkDay.stage5QuestionCount),
    [activeWorkDay]
  );

  const teacherAuthModal = (
    <TeacherAuthModal
      open={showTeacherAuthModal}
      expectedPassword={config.teacherPassword || DEFAULT_TEACHER_PASSWORD}
      onSuccess={handleTeacherAuthSuccess}
      onClose={() => setShowTeacherAuthModal(false)}
    />
  );

  if (screen === 'teacher') {
    return (
      <TeacherPanel
        config={config}
        history={history}
        onSaveConfig={handleSaveConfig}
        onClearHistory={() => setHistory([])}
        onBack={() => setScreen(previousScreen)}
      />
    );
  }

  if (screen === 'landing' || !game) {
    return (
      <>
        <LandingScreen
          config={config}
          savedGame={game}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onStartNewGame={handleStartNewGame}
          onResumeGame={handleResumeGame}
          onOpenTeacher={handleOpenTeacher}
        />
        {teacherAuthModal}
      </>
    );
  }

  if (screen === 'summary') {
    return (
      <>
        <SummaryScreen
          game={game}
          config={config}
          workDay={activeWorkDay}
          onReplay={handleReplay}
          onOpenTeacher={handleOpenTeacher}
        />
        {teacherAuthModal}
      </>
    );
  }

  const currentScore = calculateTotalScore(game.stages);
  const isWarningTime = game.remainingSeconds <= 120;
  const activeStageMeta = STAGE_METADATA[game.currentStage];
  const isInputDisabled = game.timedOut || Boolean(game.finishedAt);

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0F2544] flex flex-col">
      {/* Compact Workspace Top Header */}
      <header className="bg-[#0F2544] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setScreen('landing')}
              title="Về màn hình chính"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold truncate">
                {config.companyName}
              </div>
              <div className="text-xs text-slate-300 truncate">
                {game.mode === 'team'
                  ? `Thi đua: ${game.teamAName} vs ${game.teamBName}`
                  : `${game.playerName} · ${game.className}`}
              </div>
            </div>
          </div>

          {/* Center-Right: Large Prominent Countdown Clock + Score */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            <div
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono tabular-nums ${
                isWarningTime
                  ? 'bg-rose-600/25 border-rose-400 text-rose-100'
                  : 'bg-white/10 border-white/15 text-white'
              }`}
            >
              {isWarningTime ? (
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-[#E2B13C] shrink-0" />
              )}
              <span className="text-lg sm:text-xl font-extrabold tracking-tight">
                {formatTimeMMSS(game.remainingSeconds)}
              </span>
              {isWarningTime && (
                <span className="hidden sm:inline font-sans text-xs font-semibold text-amber-200">
                  Sắp hết giờ
                </span>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-1.5 font-mono text-sm font-bold text-[#E2B13C] tabular-nums">
              <Award className="w-4 h-4" />
              {currentScore}/100đ
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleBgm}
                title={bgmEnabled ? 'Tắt nhạc nền văn phòng' : 'Bật nhạc nền văn phòng'}
                className={`p-2 rounded-lg transition-colors ${
                  bgmEnabled ? 'bg-[#1D63B8] text-white' : 'bg-white/10 hover:bg-white/20 text-slate-300'
                }`}
              >
                <Music className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                title="Làm lại từ đầu"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Pinned Collapsible Company Information Bar (Stages 1 to 6) */}
      <CompanyInfoBar
        companyName={config.companyName}
        companyTaxCode={config.companyTaxCode}
        companyIndustry={config.companyIndustry}
        accountingRegime={config.accountingRegime}
        workDayLabel={game.workDayLabel || activeWorkDay.label}
        workDate={game.workDate || activeWorkDay.workDate}
        topic={game.topic || activeWorkDay.topic}
      />

      {/* 6-Stage Interactive Progress Rail */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {([1, 2, 3, 4, 5, 6] as const).map((num) => {
              const meta = STAGE_METADATA[num];
              const st = game.stages[num];
              const unlocked = num <= game.highestUnlockedStage;
              const isCurrent = num === game.currentStage;
              return (
                <button
                  key={num}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) {
                      setGame((prev) => (prev ? { ...prev, currentStage: num } : prev));
                    }
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors ${
                    isCurrent
                      ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                      : st.completed
                        ? 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-50'
                        : unlocked
                          ? 'bg-slate-50 text-[#0F2544] border-slate-200 hover:bg-slate-100'
                          : 'bg-slate-50/60 text-slate-400 border-slate-100 cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[11px] font-mono ${
                        isCurrent ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      Màn {num} · {calculateStageScore(st)}/{st.maxScore}đ
                    </div>
                    <div className="text-xs font-semibold truncate">{meta.shortTitle}</div>
                  </div>
                  <div className="shrink-0">
                    {st.completed ? (
                      <CheckCircle2
                        className={`w-4 h-4 ${isCurrent ? 'text-emerald-200' : 'text-emerald-600'}`}
                      />
                    ) : !unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-slate-300" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Team Competition Live Turn Strip */}
      {game.mode === 'team' && (
        <div className="bg-slate-100 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#0F2544]">
              <Users className="w-4 h-4 text-[#1D63B8]" />
              <span>
                Lượt hiện tại:{' '}
                <strong className="text-[#1D63B8]">
                  {game.activeTeam === 'A' ? game.teamAName : game.teamBName}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums">
              <button
                type="button"
                onClick={() => setGame((p) => (p ? { ...p, activeTeam: 'A' } : p))}
                className={`px-2.5 py-1 rounded-md border font-semibold ${
                  game.activeTeam === 'A'
                    ? 'bg-[#1D63B8] text-white border-[#1D63B8]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {game.teamAName}: {Math.round(game.teamAScore * 10) / 10}đ
              </button>
              <button
                type="button"
                onClick={() => setGame((p) => (p ? { ...p, activeTeam: 'B' } : p))}
                className={`px-2.5 py-1 rounded-md border font-semibold ${
                  game.activeTeam === 'B'
                    ? 'bg-[#A87A0E] text-white border-[#A87A0E]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {game.teamBName}: {Math.round(game.teamBScore * 10) / 10}đ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Stage Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-20 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500">
            Khu vực: {activeStageMeta.zoneName} · Điểm tối đa màn này: {activeStageMeta.maxPoints} điểm
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2544]">
            {activeStageMeta.fullTitle}
          </h1>
          <p className="flex items-start gap-1.5 text-xs sm:text-sm text-slate-600">
            <Target className="w-4 h-4 text-[#1D63B8] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#0F2544] font-semibold">Mục tiêu chặng:</strong>{' '}
              {activeStageMeta.objective}
            </span>
          </p>
        </div>

        {game.currentStage === 1 && (
          <Stage1ReceiveDocs
            docs={stage1Docs}
            companyName={config.companyName}
            results={game.stages[1].items}
            disabled={isInputDisabled}
            onRecordResult={(res) => handleRecordStageResult(1, res)}
            onCompleteStage={() => handleCompleteStage(1)}
          />
        )}

        {game.currentStage === 2 && (
          <Stage2InspectDocs
            cases={activeWorkDay.stage2Cases}
            companyName={config.companyName}
            results={game.stages[2].items}
            disabled={isInputDisabled}
            onRecordResult={(res) => handleRecordStageResult(2, res)}
            onCompleteStage={() => handleCompleteStage(2)}
          />
        )}

        {game.currentStage === 3 && (
          <Stage3JournalEntry
            transactions={stage3Transactions}
            accounts={config.accounts}
            companyName={config.companyName}
            results={game.stages[3].items}
            disabled={isInputDisabled}
            onRecordResult={(res) => handleRecordStageResult(3, res)}
            onCompleteStage={() => handleCompleteStage(3)}
          />
        )}

        {game.currentStage === 4 && (
          <Stage4LedgerPosting
            tasks={activeWorkDay.stage4Tasks}
            accounts={config.accounts}
            companyName={config.companyName}
            results={game.stages[4].items}
            postedRows={game.postedLedgerRows}
            disabled={isInputDisabled}
            onPostLedger={handlePostLedgerRow}
            onCompleteStage={() => handleCompleteStage(4)}
          />
        )}

        {game.currentStage === 5 && (
          <Stage5Reconciliation
            cases={stage5Cases}
            companyName={config.companyName}
            results={game.stages[5].items}
            disabled={isInputDisabled}
            onRecordResult={(res) => handleRecordStageResult(5, res)}
            onCompleteStage={() => handleCompleteStage(5)}
          />
        )}

        {game.currentStage === 6 && (
          <Stage6ReportDefense
            metrics={activeWorkDay.stage6Metrics}
            questions={activeWorkDay.stage6Questions}
            stage4Tasks={activeWorkDay.stage4Tasks}
            stage5Cases={stage5Cases}
            companyName={config.companyName}
            workDate={game.workDate || activeWorkDay.workDate}
            topic={game.topic || activeWorkDay.topic}
            game={game}
            workDay={activeWorkDay}
            results={game.stages[6].items}
            disabled={isInputDisabled}
            onRecordResult={(res) => handleRecordStageResult(6, res)}
            onFinishGame={handleFinishGame}
          />
        )}
      </main>

      {/* Floating Work Day Reference Dossier Drawer (Stages 2 to 6) */}
      <WorkDayDossierDrawer
        currentStage={game.currentStage}
        workDayLabel={game.workDayLabel || activeWorkDay.label}
        workDate={game.workDate || activeWorkDay.workDate}
        topic={game.topic || activeWorkDay.topic}
        stage1Docs={stage1Docs}
        stage3Transactions={stage3Transactions}
        stage3Results={game.stages[3].items}
        stage5Cases={stage5Cases}
        stage5Results={game.stages[5].items}
      />
      {teacherAuthModal}
    </div>
  );
}
