import {
  ActiveGameState,
  AttemptRecord,
  StageProgress,
  TeacherConfig,
} from '../types/game';
import { STAGE_METADATA } from '../data/accountingData';

export function formatCurrencyVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' đ';
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function calculateItemPoints(
  maxPoints: number,
  isCorrect: boolean,
  hintUsed: boolean
): number {
  if (!isCorrect) return 0;
  const raw = hintUsed ? maxPoints * 0.5 : maxPoints;
  return Math.round(raw * 100) / 100;
}

export function calculateStageScore(stage: StageProgress): number {
  const sum = Object.values(stage.items).reduce((acc, item) => acc + item.pointsEarned, 0);
  return Math.min(stage.maxScore, Math.round(sum * 10) / 10);
}

export function calculateTotalScore(
  stages: Record<1 | 2 | 3 | 4 | 5 | 6, StageProgress>
): number {
  const raw = ([1, 2, 3, 4, 5, 6] as const).reduce(
    (sum, s) => sum + calculateStageScore(stages[s]),
    0
  );
  return Math.min(100, Math.round(raw * 10) / 10);
}

export function getCompetencyRating(score: number): {
  label: string;
  tier: 'excellent' | 'good' | 'fair' | 'needs_practice' | 'remedial';
  summary: string;
} {
  if (score >= 90) {
    return {
      label: 'Kế toán viên xuất sắc',
      tier: 'excellent',
      summary: 'Thành thạo toàn bộ quy trình kế toán cuối ngày, xử lý chuẩn xác và cẩn trọng.',
    };
  }
  if (score >= 80) {
    return {
      label: 'Kế toán viên giỏi',
      tier: 'good',
      summary: 'Nắm vững nghiệp vụ cốt lõi, chỉ còn một vài chi tiết nhỏ cần trau dồi thêm.',
    };
  }
  if (score >= 65) {
    return {
      label: 'Kế toán viên khá',
      tier: 'fair',
      summary: 'Hiểu quy trình cơ bản và hạch toán tương đối ổn, cần rèn thêm độ chính xác khi kiểm tra.',
    };
  }
  if (score >= 50) {
    return {
      label: 'Kế toán viên cần rèn luyện thêm',
      tier: 'needs_practice',
      summary: 'Đã làm quen quy trình nhưng còn nhầm lẫn ở định khoản hoặc đối chiếu số liệu.',
    };
  }
  return {
    label: 'Cần thực hành nghiệp vụ nhiều hơn',
    tier: 'remedial',
    summary: 'Cần ôn tập lại hệ thống tài khoản, nguyên tắc Nợ/Có và quy trình kiểm tra chứng từ.',
  };
}

export function analyzeSkills(stages: Record<1 | 2 | 3 | 4 | 5 | 6, StageProgress>): {
  achieved: string[];
  toImprove: string[];
  chiefFeedback: string;
} {
  const skillNames: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
    1: 'Tiếp nhận và phân loại chứng từ điện tử',
    2: 'Kiểm soát tính hợp lệ, hợp pháp của chứng từ',
    3: 'Phân tích nghiệp vụ và định khoản Nợ/Có',
    4: 'Thực hành ghi Sổ Nhật ký chung trên phần mềm',
    5: 'Đối chiếu quỹ tiền mặt, sổ phụ ngân hàng và xử lý chênh lệch',
    6: 'Tổng hợp báo cáo và bảo vệ số liệu kế toán',
  };

  const achieved: string[] = [];
  const toImprove: string[] = [];

  ([1, 2, 3, 4, 5, 6] as const).forEach((num) => {
    const st = stages[num];
    const ratio = st.maxScore > 0 ? calculateStageScore(st) / st.maxScore : 0;
    if (st.completed && ratio >= 0.7) {
      achieved.push(`${skillNames[num]} (${calculateStageScore(st)}/${st.maxScore} điểm)`);
    } else {
      toImprove.push(
        `${skillNames[num]} (${calculateStageScore(st)}/${st.maxScore} điểm${
          !st.completed ? ' – chưa hoàn thành' : ''
        })`
      );
    }
  });

  const totalScore = calculateTotalScore(stages);
  let chiefFeedback = '';
  if (totalScore >= 90) {
    chiefFeedback =
      'Xuất sắc! Em thể hiện tác phong của một kế toán viên chuyên nghiệp: kiểm soát chứng từ chặt chẽ, định khoản vững vàng và đối chiếu sổ sách sắc bén. Chị hoàn toàn tin tưởng đề xuất tuyển dụng chính thức cho em!';
  } else if (totalScore >= 80) {
    chiefFeedback =
      'Rất đáng khen! Em đã xử lý tốt phần lớn quy trình cuối ngày của công ty. Chỉ cần rà soát kỹ thêm một vài chi tiết nhỏ trước khi khóa sổ là em sẽ đạt chuẩn kế toán viên xuất sắc.';
  } else if (totalScore >= 65) {
    chiefFeedback =
      'Em đã nắm được khung quy trình làm việc của phòng Kế toán. Hãy dành thêm thời gian luyện tập những kỹ năng ở mục cần cải thiện để hạn chế dùng gợi ý và nâng cao độ chính xác nhé.';
  } else {
    chiefFeedback =
      'Chị ghi nhận tinh thần nỗ lực của em trong buổi thử việc hôm nay. Nghề kế toán đòi hỏi sự cẩn trọng tuyệt đối với từng con số và chữ ký—hãy xem lại phần đáp án chi tiết và thực hành lại vòng mô phỏng này!';
  }

  return { achieved, toImprove, chiefFeedback };
}

export function buildAttemptRecord(
  game: ActiveGameState,
  config: TeacherConfig
): AttemptRecord {
  const totalScore = calculateTotalScore(game.stages);
  const rating = getCompetencyRating(totalScore);
  const elapsedSeconds = Math.max(0, game.totalSeconds - game.remainingSeconds);

  const stageScores: Record<1 | 2 | 3 | 4 | 5 | 6, number> = {
    1: calculateStageScore(game.stages[1]),
    2: calculateStageScore(game.stages[2]),
    3: calculateStageScore(game.stages[3]),
    4: calculateStageScore(game.stages[4]),
    5: calculateStageScore(game.stages[5]),
    6: calculateStageScore(game.stages[6]),
  };

  const completedStagesList = ([1, 2, 3, 4, 5, 6] as const).filter(
    (n) => game.stages[n].completed
  );
  const incompleteStages = ([1, 2, 3, 4, 5, 6] as const).filter(
    (n) => !game.stages[n].completed
  );

  let correctCount = 0;
  let totalItems = 0;
  ([1, 2, 3, 4, 5, 6] as const).forEach((n) => {
    const items = Object.values(game.stages[n].items);
    totalItems += items.length;
    correctCount += items.filter((i) => i.correct).length;
  });

  const allCompleted = completedStagesList.length === 6;
  const speedBadge = allCompleted && !game.timedOut && game.remainingSeconds > 0;

  return {
    id: game.sessionId,
    completedAt: new Date().toLocaleString('vi-VN'),
    workDayLabel: game.workDayLabel,
    workDate: game.workDate,
    topic: game.topic,
    mode: game.mode,
    playerName:
      game.mode === 'team'
        ? `${game.teamAName} vs ${game.teamBName}`
        : game.playerName.trim() || 'Sinh viên thực tập',
    className: game.className.trim() || 'Lớp Kế toán thực hành',
    teamSummary:
      game.mode === 'team'
        ? `${game.teamAName}: ${Math.round(game.teamAScore * 10) / 10}đ | ${game.teamBName}: ${Math.round(game.teamBScore * 10) / 10}đ`
        : undefined,
    companyName: config.companyName,
    difficulty: config.difficulty,
    totalScore,
    maxScore: 100,
    ratingLabel: rating.label,
    speedBadge,
    elapsedSeconds,
    timeLimitSeconds: game.totalSeconds,
    completedStages: completedStagesList.length,
    incompleteStages,
    correctCount,
    totalItems,
    timedOut: game.timedOut,
    stageScores,
  };
}

export function exportAttemptsToCSV(records: AttemptRecord[]): void {
  const headers = [
    'Thời điểm hoàn thành',
    'Ngày bộ đề / Chủ đề',
    'Chế độ',
    'Sinh viên / Đội chơi',
    'Lớp',
    'Doanh nghiệp giả lập',
    'Mức độ',
    'Tổng điểm (/100)',
    'Xếp loại',
    'Huy hiệu tốc độ',
    'Thời gian làm bài',
    'Số màn hoàn thành (/6)',
    'Màn chưa hoàn thành',
    'Số câu đúng',
    'Màn 1 (/10)',
    'Màn 2 (/15)',
    'Màn 3 (/30)',
    'Màn 4 (/15)',
    'Màn 5 (/15)',
    'Màn 6 (/15)',
    'Chi tiết đội',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) => [
    r.completedAt,
    [r.workDayLabel, r.workDate, r.topic].filter(Boolean).join(' - ') || 'Ngày 1',
    r.mode === 'team' ? 'Thi đua 2 đội' : 'Cá nhân',
    r.playerName,
    r.className,
    r.companyName,
    r.difficulty === 'basic' ? 'Cơ bản' : r.difficulty === 'advanced' ? 'Nâng cao' : 'Tiêu chuẩn',
    r.totalScore,
    r.ratingLabel,
    r.speedBadge ? 'Đạt' : 'Không',
    formatTimeMMSS(r.elapsedSeconds),
    r.completedStages,
    r.incompleteStages.length > 0
      ? r.incompleteStages.map((n) => `Màn ${n}: ${STAGE_METADATA[n as 1 | 2 | 3 | 4 | 5 | 6].shortTitle}`).join('; ')
      : 'Không',
    `${r.correctCount}/${r.totalItems}`,
    r.stageScores[1],
    r.stageScores[2],
    r.stageScores[3],
    r.stageScores[4],
    r.stageScores[5],
    r.stageScores[6],
    r.teamSummary || '',
  ]);

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ket-qua-ke-toan-tap-su-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
