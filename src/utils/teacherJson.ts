import {
  DEFAULT_COMPANY_PROFILE,
} from '../data/accountingData';
import {
  Stage1Document,
  Stage2Case,
  Stage3Transaction,
  Stage4LedgerTask,
  Stage5ReconciliationCase,
  Stage6DefenseQuestion,
  Stage6ReportMetric,
  TeacherConfig,
  WorkDayDataset,
} from '../types/game';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface Stage6Payload {
  metrics: Stage6ReportMetric[];
  questions: Stage6DefenseQuestion[];
}

export function createBlankStage1Doc(
  index: number,
  companyName: string,
  workDate = DEFAULT_COMPANY_PROFILE.defaultWorkDate
): Stage1Document {
  return {
    id: `doc-custom-${Date.now()}-${index}`,
    voucherNo: `CT-05/${String(index).padStart(2, '0')}`,
    date: workDate,
    title: `Chứng từ mới số ${index}`,
    issuer: companyName,
    receiver: 'Đơn vị / Cá nhân giao dịch',
    description: 'Nhập nội dung nghiệp vụ kinh tế trên chứng từ...',
    amount: 10000000,
    amountInWords: 'Mười triệu đồng chẵn',
    signatures: ['Người lập phiếu', 'Kế toán trưởng', 'Giám đốc'],
    correctGroup: 'Phiếu thu',
    relatedTransactionOptions: [
      'Thu tiền mặt nhập quỹ doanh nghiệp',
      'Chi tiền mặt thanh toán chi phí',
      'Mua hàng hóa nhập kho',
    ],
    correctRelatedTransaction: 'Thu tiền mặt nhập quỹ doanh nghiệp',
    isCompleteAndValid: true,
    defectNote: '',
    hint: 'Kiểm tra tên chứng từ, đơn vị phát hành và mục chữ ký.',
    explanation: 'Giải thích lý do phân loại chứng từ này.',
  };
}

export function createBlankStage2Case(
  index: number,
  workDate = DEFAULT_COMPANY_PROFILE.defaultWorkDate
): Stage2Case {
  return {
    id: `check-custom-${Date.now()}-${index}`,
    voucherNo: `PC-05/${String(30 + index).padStart(2, '0')}`,
    voucherType: 'Phiếu chi tiền mặt',
    date: workDate,
    partnerName: 'Công ty TNHH Đối tác mới',
    partnerTaxCode: '0310001122',
    description: 'Nhập nội dung chứng từ cần thẩm định tính hợp lệ...',
    amountNumber: 5000000,
    amountText: 'Năm triệu đồng chẵn',
    preparedBy: 'Nhân viên kế toán (Đã ký)',
    chiefAccountantSign: 'Kế toán trưởng (Đã ký)',
    directorSign: 'Giám đốc (Đã ký)',
    isValid: true,
    errorTypeOptions: [
      'Chứng từ hoàn toàn hợp lệ',
      'Sai lệch số tiền bằng số và bằng chữ',
      'Thiếu chữ ký Kế toán trưởng',
    ],
    correctErrorType: 'Chứng từ hoàn toàn hợp lệ',
    actionOptions: [
      'Phê duyệt hợp lệ và chuyển sang định khoản, ghi sổ',
      'Từ chối ghi sổ và yêu cầu lập lại / bổ sung chứng từ',
    ],
    correctAction: 'Phê duyệt hợp lệ và chuyển sang định khoản, ghi sổ',
    hint: 'Đối chiếu ngày tháng, số tiền bằng số/chữ, MST và chữ ký.',
    explanation: 'Giải thích kết luận kiểm tra tính hợp lệ của chứng từ.',
  };
}

export function createBlankStage3Tx(
  index: number,
  difficulty: TeacherConfig['difficulty'],
  workDate = DEFAULT_COMPANY_PROFILE.defaultWorkDate
): Stage3Transaction {
  return {
    id: `tx-custom-${Date.now()}-${index}`,
    voucherNo: `NV-05/${String(index).padStart(2, '0')}`,
    date: workDate,
    partner: 'Đối tác giao dịch',
    title: `Nghiệp vụ ${index}: Nhập tên nghiệp vụ`,
    description: 'Nhập chi tiết nghiệp vụ kinh tế phát sinh và số tiền (VD: 15.000.000 đồng).',
    amount: 15000000,
    amountChoices: [15000000, 1500000, 18000000],
    correctDebit: '111',
    correctCredit: '511',
    difficulty,
    hint: 'Xác định đối tượng kế toán tăng/giảm để chọn đúng tài khoản Nợ và Có.',
    explanation: 'Nợ TK 111 / Có TK 511: 15.000.000đ.',
  };
}

export function createBlankStage4Task(
  index: number,
  workDate = DEFAULT_COMPANY_PROFILE.defaultWorkDate
): Stage4LedgerTask {
  return {
    id: `led-custom-${Date.now()}-${index}`,
    voucherNo: `GS-05/${String(index).padStart(2, '0')}`,
    date: workDate,
    summary: `Diễn giải nghiệp vụ ghi sổ số ${index}`,
    hintText: 'Ghi Nợ TK 111 / Có TK 131 – 10.000.000đ.',
    correctDebit: '111',
    correctCredit: '131',
    correctAmount: 10000000,
    explanation: 'Đã ghi sổ nghiệp vụ vào Sổ Nhật ký chung.',
  };
}

export function createBlankStage5Case(index: number): Stage5ReconciliationCase {
  return {
    id: `rec-custom-${Date.now()}-${index}`,
    title: `Tình huống ${index}: Đối chiếu số liệu`,
    context: 'Mô tả tình huống chênh lệch giữa sổ kế toán và số liệu thực tế/ngân hàng.',
    accountLabel: 'TK 111 – Tiền mặt',
    ledgerBalance: 50000000,
    voucherTotal: 48000000,
    externalBalance: 48000000,
    externalSourceLabel: 'Biên bản kiểm kê thực tế',
    comparisonRows: [
      { label: 'Số dư đầu ngày', ledgerValue: '50.000.000đ', externalValue: '50.000.000đ' },
      {
        label: 'Khoản mục gây chênh lệch',
        ledgerValue: 'Chưa ghi sổ (0đ)',
        externalValue: '-2.000.000đ',
        note: 'Cần đối chiếu và xử lý',
      },
      { label: 'Số dư cuối ngày', ledgerValue: '50.000.000đ', externalValue: '48.000.000đ' },
    ],
    correctDifference: 2000000,
    causeOptions: [
      'Bỏ sót chưa ghi sổ chứng từ chi 2.000.000đ',
      'Sai số dư đầu ngày trên sổ kế toán',
    ],
    correctCause: 'Bỏ sót chưa ghi sổ chứng từ chi 2.000.000đ',
    resolutionOptions: [
      'Ghi bổ sung bút toán 2.000.000đ theo chứng từ hợp lệ',
      'Giữ nguyên sổ kế toán không cần điều chỉnh',
    ],
    correctResolution: 'Ghi bổ sung bút toán 2.000.000đ theo chứng từ hợp lệ',
    hint: 'Tính hiệu số giữa Số dư Sổ kế toán và Số liệu đối chiếu thực tế.',
    explanation: 'Giải thích nguyên nhân chênh lệch và cách xử lý đúng.',
  };
}

export function createBlankStage6Metric(index: number): Stage6ReportMetric {
  return {
    id: `rep-custom-${Date.now()}-${index}`,
    label: `Chỉ tiêu tổng hợp số ${index}`,
    formulaHint: 'Gợi ý cách cộng/trừ chỉ tiêu từ sổ sách cuối ngày',
    options: [50000000, 40000000, 60000000],
    correctValue: 50000000,
    explanation: 'Giải thích cách tính giá trị đúng của chỉ tiêu báo cáo.',
  };
}

export function createBlankStage6Question(index: number): Stage6DefenseQuestion {
  return {
    id: `def-custom-${Date.now()}-${index}`,
    question: `Kế toán trưởng hỏi câu ${index}: "Nhập câu hỏi tình huống bảo vệ tại đây?"`,
    contextNote: 'Câu hỏi kiểm tra nghiệp vụ và trách nhiệm nghề nghiệp',
    options: ['Phương án trả lời đúng', 'Phương án nhiễu 1', 'Phương án nhiễu 2'],
    correctIndex: 0,
    hint: 'Gợi ý giúp sinh viên phân tích tình huống.',
    explanation: 'Giải thích đáp án chuẩn.',
  };
}

export function createNewWorkDayDataset(
  dayNumber: number,
  companyName: string,
  difficulty: TeacherConfig['difficulty']
): WorkDayDataset {
  const workDate = `${String(Math.min(28, 14 + dayNumber)).padStart(2, '0')}/05/2026`;
  return {
    id: `day-${Date.now()}-${dayNumber}`,
    label: `Ngày ${dayNumber}`,
    workDate,
    topic: `Chủ đề nghiệp vụ ngày ${dayNumber} (Chỉnh sửa hoặc nạp JSON)`,
    stage1QuestionCount: 1,
    stage3QuestionCount: 1,
    stage5QuestionCount: 1,
    stage1Docs: [createBlankStage1Doc(1, companyName, workDate)],
    stage2Cases: [createBlankStage2Case(1, workDate)],
    stage3Transactions: [createBlankStage3Tx(1, difficulty, workDate)],
    stage4Tasks: [createBlankStage4Task(1, workDate)],
    stage5Cases: [createBlankStage5Case(1)],
    stage6Metrics: [createBlankStage6Metric(1)],
    stage6Questions: [createBlankStage6Question(1)],
  };
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportWorkDayJson(day: WorkDayDataset, config: TeacherConfig): void {
  const safeSlug = day.label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  downloadJsonFile(
    {
      companyName: config.companyName,
      companyTaxCode: config.companyTaxCode,
      companyIndustry: config.companyIndustry,
      accountingRegime: config.accountingRegime,
      label: day.label,
      workDate: day.workDate,
      topic: day.topic,
      timeLimitMinutes: day.timeLimitMinutes ?? config.timeLimitMinutes,
      stage1QuestionCount: day.stage1QuestionCount,
      stage3QuestionCount: day.stage3QuestionCount,
      stage5QuestionCount: day.stage5QuestionCount,
      stage1Docs: day.stage1Docs,
      stage2Cases: day.stage2Cases,
      stage3Transactions: day.stage3Transactions,
      stage4Tasks: day.stage4Tasks,
      stage5Cases: day.stage5Cases,
      stage6Metrics: day.stage6Metrics,
      stage6Questions: day.stage6Questions,
    },
    `bo-de-${safeSlug || 'ngay'}-${day.workDate.replace(/\//g, '-')}.json`
  );
}

export function exportStageJson(day: WorkDayDataset, stage: StageNumber): void {
  const dateTag = day.workDate.replace(/\//g, '-');
  if (stage === 1) {
    downloadJsonFile(
      { stage: 1, stageName: 'Tiếp nhận chứng từ', workDate: day.workDate, items: day.stage1Docs },
      `man-1-chung-tu-${dateTag}.json`
    );
  } else if (stage === 2) {
    downloadJsonFile(
      { stage: 2, stageName: 'Kiểm tra chứng từ', workDate: day.workDate, items: day.stage2Cases },
      `man-2-kiem-tra-${dateTag}.json`
    );
  } else if (stage === 3) {
    downloadJsonFile(
      {
        stage: 3,
        stageName: 'Định khoản nghiệp vụ',
        workDate: day.workDate,
        items: day.stage3Transactions,
      },
      `man-3-dinh-khoan-${dateTag}.json`
    );
  } else if (stage === 4) {
    downloadJsonFile(
      { stage: 4, stageName: 'Ghi sổ kế toán', workDate: day.workDate, items: day.stage4Tasks },
      `man-4-ghi-so-${dateTag}.json`
    );
  } else if (stage === 5) {
    downloadJsonFile(
      { stage: 5, stageName: 'Đối chiếu số liệu', workDate: day.workDate, items: day.stage5Cases },
      `man-5-doi-chieu-${dateTag}.json`
    );
  } else {
    downloadJsonFile(
      {
        stage: 6,
        stageName: 'Lập báo cáo & Bảo vệ',
        workDate: day.workDate,
        metrics: day.stage6Metrics,
        questions: day.stage6Questions,
      },
      `man-6-bao-cao-${dateTag}.json`
    );
  }
}

/**
 * Parses a JSON file into a WorkDayDataset (100% compatible with both legacy single-day
 * full-bundle JSONs AND new WorkDay JSONs).
 */
export function parseWorkDayImport(
  raw: unknown,
  currentDay: WorkDayDataset
):
  | {
      ok: true;
      day: WorkDayDataset;
      companyUpdates?: Partial<
        Pick<
          TeacherConfig,
          'companyName' | 'companyTaxCode' | 'companyIndustry' | 'accountingRegime'
        >
      >;
    }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error: 'Tệp JSON bộ đề ngày phải là đối tượng JSON chứa dữ liệu các chặng (stage1Docs...stage6Questions).',
    };
  }

  const obj = raw as Record<string, unknown>;
  // If user uploaded a multi-day bundle into a single day slot, grab its first workDay cleanly
  const source: Record<string, unknown> =
    Array.isArray(obj.workDays) && obj.workDays.length > 0
      ? (obj.workDays[0] as Record<string, unknown>)
      : obj;

  const hasAnyStage =
    Array.isArray(source.stage1Docs) ||
    Array.isArray(source.stage2Cases) ||
    Array.isArray(source.stage3Transactions) ||
    Array.isArray(source.stage4Tasks) ||
    Array.isArray(source.stage5Cases) ||
    Array.isArray(source.stage6Metrics) ||
    Array.isArray(source.stage6Questions);

  if (!hasAnyStage) {
    return {
      ok: false,
      error:
        'Không tìm thấy dữ liệu câu hỏi các chặng trong tệp JSON. Nếu đây là tệp của 1 chặng lẻ, hãy dùng nút "Nhập JSON Màn X".',
    };
  }

  const s1 = Array.isArray(source.stage1Docs)
    ? (source.stage1Docs as Stage1Document[])
    : currentDay.stage1Docs;
  const s2 = Array.isArray(source.stage2Cases)
    ? (source.stage2Cases as Stage2Case[])
    : currentDay.stage2Cases;
  const s3 = Array.isArray(source.stage3Transactions)
    ? (source.stage3Transactions as Stage3Transaction[])
    : currentDay.stage3Transactions;
  const s4 = Array.isArray(source.stage4Tasks)
    ? (source.stage4Tasks as Stage4LedgerTask[])
    : currentDay.stage4Tasks;
  const s5 = Array.isArray(source.stage5Cases)
    ? (source.stage5Cases as Stage5ReconciliationCase[])
    : currentDay.stage5Cases;
  const s6m = Array.isArray(source.stage6Metrics)
    ? (source.stage6Metrics as Stage6ReportMetric[])
    : currentDay.stage6Metrics;
  const s6q = Array.isArray(source.stage6Questions)
    ? (source.stage6Questions as Stage6DefenseQuestion[])
    : currentDay.stage6Questions;

  const inferredWorkDate =
    (typeof source.workDate === 'string' && source.workDate.trim()) ||
    (typeof obj.workDate === 'string' && obj.workDate.trim()) ||
    s1[0]?.date ||
    s3[0]?.date ||
    currentDay.workDate ||
    DEFAULT_COMPANY_PROFILE.defaultWorkDate;

  const inferredTopic =
    (typeof source.topic === 'string' && source.topic.trim()) ||
    (typeof obj.topic === 'string' && obj.topic.trim()) ||
    currentDay.topic ||
    DEFAULT_COMPANY_PROFILE.defaultTopic;

  const inferredLabel =
    (typeof source.label === 'string' && source.label.trim()) || currentDay.label;

  const inferredTimeLimit =
    typeof source.timeLimitMinutes === 'number' && source.timeLimitMinutes >= 1
      ? source.timeLimitMinutes
      : typeof obj.timeLimitMinutes === 'number' && obj.timeLimitMinutes >= 1
        ? obj.timeLimitMinutes
        : currentDay.timeLimitMinutes;

  const nextDay: WorkDayDataset = {
    id: currentDay.id,
    label: inferredLabel,
    workDate: inferredWorkDate,
    topic: inferredTopic,
    ...(typeof inferredTimeLimit === 'number' ? { timeLimitMinutes: inferredTimeLimit } : {}),
    stage1QuestionCount:
      typeof source.stage1QuestionCount === 'number'
        ? Math.min(source.stage1QuestionCount, Math.max(1, s1.length))
        : s1.length,
    stage3QuestionCount:
      typeof source.stage3QuestionCount === 'number'
        ? Math.min(source.stage3QuestionCount, Math.max(1, s3.length))
        : s3.length,
    stage5QuestionCount:
      typeof source.stage5QuestionCount === 'number'
        ? Math.min(source.stage5QuestionCount, Math.max(1, s5.length))
        : s5.length,
    stage1Docs: s1,
    stage2Cases: s2,
    stage3Transactions: s3,
    stage4Tasks: s4,
    stage5Cases: s5,
    stage6Metrics: s6m,
    stage6Questions: s6q,
  };

  const companyUpdates: Partial<
    Pick<TeacherConfig, 'companyName' | 'companyTaxCode' | 'companyIndustry' | 'accountingRegime'>
  > = {};
  if (typeof obj.companyName === 'string' && obj.companyName.trim()) {
    companyUpdates.companyName = obj.companyName.trim();
  }
  if (typeof obj.companyTaxCode === 'string' && obj.companyTaxCode.trim()) {
    companyUpdates.companyTaxCode = obj.companyTaxCode.trim();
  }
  if (typeof obj.companyIndustry === 'string' && obj.companyIndustry.trim()) {
    companyUpdates.companyIndustry = obj.companyIndustry.trim();
  }
  if (typeof obj.accountingRegime === 'string' && obj.accountingRegime.trim()) {
    companyUpdates.accountingRegime = obj.accountingRegime.trim();
  }

  return { ok: true, day: nextDay, companyUpdates };
}

export function parseStageImport(
  raw: unknown,
  stage: StageNumber
): { ok: true; data: unknown } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Tệp JSON không hợp lệ hoặc bị rỗng.' };
  }

  const obj = raw as Record<string, unknown>;

  if (stage === 6) {
    const metrics = Array.isArray(obj.metrics)
      ? obj.metrics
      : Array.isArray(obj.stage6Metrics)
        ? obj.stage6Metrics
        : null;
    const questions = Array.isArray(obj.questions)
      ? obj.questions
      : Array.isArray(obj.stage6Questions)
        ? obj.stage6Questions
        : null;

    if (!metrics && !questions) {
      return {
        ok: false,
        error:
          'Tệp JSON Màn 6 cần chứa mảng "metrics" (chỉ tiêu báo cáo) và/hoặc "questions" (câu hỏi bảo vệ).',
      };
    }

    return {
      ok: true,
      data: {
        metrics: metrics || [],
        questions: questions || [],
      } as Stage6Payload,
    };
  }

  const stageFieldMap: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: 'stage1Docs',
    2: 'stage2Cases',
    3: 'stage3Transactions',
    4: 'stage4Tasks',
    5: 'stage5Cases',
  };

  let list: unknown[] | null = null;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (Array.isArray(obj.items)) {
    if (typeof obj.stage === 'number' && obj.stage !== stage) {
      return {
        ok: false,
        error: `Tệp JSON này thuộc Màn ${obj.stage}, không khớp với Màn ${stage} đang chọn.`,
      };
    }
    list = obj.items;
  } else if (Array.isArray(obj[stageFieldMap[stage]])) {
    list = obj[stageFieldMap[stage]] as unknown[];
  }

  if (!list || list.length === 0) {
    return {
      ok: false,
      error: `Không tìm thấy danh sách câu hỏi hợp lệ cho Màn ${stage} trong tệp JSON.`,
    };
  }

  const sample = list[0] as Record<string, unknown>;
  if (!sample || typeof sample !== 'object') {
    return { ok: false, error: 'Định dạng phần tử câu hỏi trong tệp JSON không hợp lệ.' };
  }

  const isStageValid = (st: 1 | 2 | 3 | 4 | 5, item: Record<string, unknown>): boolean => {
    if (st === 1) return 'correctGroup' in item;
    if (st === 2) return 'voucherType' in item;
    if (st === 3) {
      return (
        'correctDebit' in item ||
        Array.isArray(item.entries) ||
        Array.isArray(item.debitLines) ||
        Array.isArray(item.creditLines)
      );
    }
    if (st === 4) {
      return (
        'correctAmount' in item ||
        'correctDebit' in item ||
        Array.isArray(item.entries) ||
        Array.isArray(item.debitLines) ||
        Array.isArray(item.creditLines)
      );
    }
    return 'correctDifference' in item;
  };

  if (!isStageValid(stage, sample)) {
    return {
      ok: false,
      error: `Cấu trúc câu hỏi trong tệp JSON không khớp với Màn ${stage}. Gợi ý: bấm "Xuất JSON Màn ${stage}" để lấy đúng tệp mẫu.`,
    };
  }

  return { ok: true, data: list };
}
