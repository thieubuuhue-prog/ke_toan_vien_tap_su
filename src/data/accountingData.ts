import defaultDatasetJson from './defaultDataset.json';
import {
  AccountOption,
  CharacterId,
  DocumentGroup,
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

const RAW_DEFAULT_DATASET = defaultDatasetJson as unknown as TeacherConfig;

const DEFAULT_DAY_1: WorkDayDataset = RAW_DEFAULT_DATASET.workDays[0];

export const DEFAULT_TEACHER_PASSWORD =
  RAW_DEFAULT_DATASET.teacherPassword || 'GV2026';

export const DEFAULT_COMPANY_PROFILE = {
  companyName: RAW_DEFAULT_DATASET.companyName || 'Công ty TNHH Minh Phát',
  companyTaxCode: RAW_DEFAULT_DATASET.companyTaxCode || '0315482910',
  companyIndustry:
    RAW_DEFAULT_DATASET.companyIndustry || 'Thương mại thiết bị văn phòng',
  accountingRegime:
    RAW_DEFAULT_DATASET.accountingRegime ||
    'Thông tư 99/2025/TT-BTC | Thuế GTGT khấu trừ',
  defaultWorkDate: DEFAULT_DAY_1?.workDate || '02/12/2026',
  defaultTopic:
    DEFAULT_DAY_1?.topic || 'Nghiệp vụ cơ bản và quy trình kế toán một ngày',
};

export const OFFICE_ASSETS = {
  heroScene: '/src/assets/images/office_accounting_scene_1796737211724.jpg',
  characters: {
    chief: {
      name: 'Chị Lan Hương',
      role: 'Kế toán trưởng',
      avatar: '/src/assets/images/avatar_chief_accountant_1796737213780.jpg',
    },
    intern: {
      name: 'Kế toán viên tập sự',
      role: 'Nhân viên thử việc',
      avatar: '/src/assets/images/avatar_intern_accountant_1796737214012.jpg',
    },
    colleague: {
      name: 'Anh Hùng',
      role: 'Kế toán tổng hợp',
      avatar: '/src/assets/images/avatar_colleague_office_1796737213321.jpg',
    },
    partner: {
      name: 'Anh Quang',
      role: 'Đối tác & Khách hàng',
      avatar: '/src/assets/images/avatar_business_partner_1796737214341.jpg',
    },
  } as Record<CharacterId, { name: string; role: string; avatar: string }>,
};

export const DOCUMENT_GROUPS: DocumentGroup[] = [
  'Hóa đơn mua hàng',
  'Hóa đơn bán hàng',
  'Phiếu thu',
  'Phiếu chi',
  'Phiếu nhập kho',
  'Phiếu xuất kho',
  'Giấy báo Có ngân hàng',
  'Giấy báo Nợ ngân hàng',
];

export const STAGE_METADATA: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  {
    shortTitle: string;
    fullTitle: string;
    zoneName: string;
    maxPoints: number;
    leadCharacter: CharacterId;
    objective: string;
    briefing: string;
  }
> = {
  1: {
    shortTitle: 'Tiếp nhận chứng từ',
    fullTitle: 'Màn 1: Tiếp nhận chứng từ cuối ngày',
    zoneName: 'Bàn tiếp nhận & Tủ hồ sơ',
    maxPoints: 10,
    leadCharacter: 'colleague',
    objective:
      'Tiếp nhận, phân loại đúng nhóm chứng từ gốc và sàng lọc sớm hồ sơ thiếu tính hợp lệ trước khi hạch toán.',
    briefing:
      'Chào mừng em đến phòng Kế toán! Anh Hùng vừa tập hợp bộ chứng từ điện tử phát sinh trong ngày. Hãy bấm xem từng chứng từ, phân loại đúng nhóm, xác định nghiệp vụ và phát hiện chứng từ thiếu hoặc bất hợp lý.',
  },
  2: {
    shortTitle: 'Kiểm tra chứng từ',
    fullTitle: 'Màn 2: Kiểm tra tính hợp lệ chứng từ',
    zoneName: 'Bàn kiểm soát nội bộ',
    maxPoints: 15,
    leadCharacter: 'chief',
    objective:
      'Kiểm tra chặt chẽ ngày tháng, chữ ký, thông tin thuế và số tiền để ngăn chặn chứng từ sai lệch đi vào sổ sách.',
    briefing:
      'Trước khi định khoản và ghi sổ, kế toán viên phải kiểm tra kỹ ngày tháng, số tiền bằng số và bằng chữ, thông tin đối tác và đủ chữ ký. Hãy thẩm định các bộ hồ sơ quan trọng sau.',
  },
  3: {
    shortTitle: 'Định khoản nghiệp vụ',
    fullTitle: 'Màn 3: Định khoản nghiệp vụ kinh tế',
    zoneName: 'Máy tính nghiệp vụ kế toán',
    maxPoints: 30,
    leadCharacter: 'chief',
    objective:
      'Phân tích bản chất nghiệp vụ kinh tế phát sinh trong ngày và định khoản chính xác quan hệ đối ứng Nợ – Có.',
    briefing:
      'Đây là thử thách trọng tâm! Đọc kỹ phiếu giao dịch, chọn đúng Tài khoản Nợ, Tài khoản Có và số tiền tương ứng (hỗ trợ cả bút toán đơn và bút toán nhiều dòng có thuế GTGT).',
  },
  4: {
    shortTitle: 'Ghi sổ kế toán',
    fullTitle: 'Màn 4: Ghi Sổ Nhật ký chung',
    zoneName: 'Phần mềm kế toán doanh nghiệp',
    maxPoints: 15,
    leadCharacter: 'colleague',
    objective:
      'Chuyển các bút toán đã định khoản vào Sổ Nhật ký chung trên phần mềm kế toán, bảo đảm đầy đủ và cân đối.',
    briefing:
      'Chuyển sang màn hình phần mềm kế toán! Hãy chọn từng nghiệp vụ chờ xử lý, nhập đầy đủ ngày ghi sổ, số chứng từ, diễn giải, tài khoản Nợ/Có và số tiền để cập nhật vào Sổ Nhật ký chung.',
  },
  5: {
    shortTitle: 'Đối chiếu số liệu',
    fullTitle: 'Màn 5: Đối chiếu quỹ & ngân hàng',
    zoneName: 'Khu vực kiểm toán & đối chiếu',
    maxPoints: 15,
    leadCharacter: 'partner',
    objective:
      'Đối chiếu sổ kế toán với quỹ tiền mặt, sổ phụ ngân hàng và kho để phát hiện, xử lý triệt để các khoản chênh lệch.',
    briefing:
      'Cuối ngày có một vài chênh lệch giữa Sổ kế toán, chứng từ thực tế và sổ phụ ngân hàng/quỹ tiền mặt. Hãy tính khoản chênh lệch, tìm nguyên nhân gốc rễ và chọn bút toán/hướng xử lý chuẩn xác.',
  },
  6: {
    shortTitle: 'Lập báo cáo & Bảo vệ',
    fullTitle: 'Màn 6: Lập báo cáo & Bảo vệ trước Kế toán trưởng',
    zoneName: 'Phòng Kế toán trưởng',
    maxPoints: 15,
    leadCharacter: 'chief',
    objective:
      'Tổng hợp chỉ tiêu báo cáo cuối ngày từ sổ sách đã khóa và bảo vệ số liệu, lập luận nghiệp vụ trước Kế toán trưởng.',
    briefing:
      'Rất tốt! Bước cuối cùng: hãy tổng hợp các chỉ tiêu tài chính cuối ngày từ dữ liệu sổ sách đã ghi và trả lời câu hỏi tình huống nghề nghiệp để bảo vệ kết quả của em.',
  },
};

export const DEFAULT_ACCOUNTS: AccountOption[] = RAW_DEFAULT_DATASET.accounts;
export const DEFAULT_STAGE1_DOCS: Stage1Document[] =
  DEFAULT_DAY_1?.stage1Docs || [];
export const DEFAULT_STAGE2_CASES: Stage2Case[] =
  DEFAULT_DAY_1?.stage2Cases || [];
export const DEFAULT_STAGE3_TRANSACTIONS: Stage3Transaction[] =
  DEFAULT_DAY_1?.stage3Transactions || [];
export const DEFAULT_STAGE4_TASKS: Stage4LedgerTask[] =
  DEFAULT_DAY_1?.stage4Tasks || [];
export const DEFAULT_STAGE5_CASES: Stage5ReconciliationCase[] =
  DEFAULT_DAY_1?.stage5Cases || [];
export const DEFAULT_STAGE6_METRICS: Stage6ReportMetric[] =
  DEFAULT_DAY_1?.stage6Metrics || [];
export const DEFAULT_STAGE6_QUESTIONS: Stage6DefenseQuestion[] =
  DEFAULT_DAY_1?.stage6Questions || [];

function cloneDataset<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function syncActiveWorkDayToTopLevel(
  config: TeacherConfig
): TeacherConfig {
  const active =
    config.workDays.find((d) => d.id === config.activeWorkDayId) ||
    config.workDays[0];
  if (!active) return config;

  return {
    ...config,
    activeWorkDayId: active.id,
    workDate: active.workDate,
    topic: active.topic,
    stage1QuestionCount: active.stage1QuestionCount,
    stage3QuestionCount: active.stage3QuestionCount,
    stage5QuestionCount: active.stage5QuestionCount,
    stage1Docs: active.stage1Docs,
    stage2Cases: active.stage2Cases,
    stage3Transactions: active.stage3Transactions,
    stage4Tasks: active.stage4Tasks,
    stage5Cases: active.stage5Cases,
    stage6Metrics: active.stage6Metrics,
    stage6Questions: active.stage6Questions,
  };
}

export function createDefaultTeacherConfig(): TeacherConfig {
  const cloned = cloneDataset(RAW_DEFAULT_DATASET);
  const firstDay = cloned.workDays[0];

  return syncActiveWorkDayToTopLevel({
    ...cloned,
    companyName: cloned.companyName || DEFAULT_COMPANY_PROFILE.companyName,
    companyTaxCode:
      cloned.companyTaxCode || DEFAULT_COMPANY_PROFILE.companyTaxCode,
    companyIndustry:
      cloned.companyIndustry || DEFAULT_COMPANY_PROFILE.companyIndustry,
    accountingRegime:
      cloned.accountingRegime || DEFAULT_COMPANY_PROFILE.accountingRegime,
    timeLimitMinutes:
      typeof cloned.timeLimitMinutes === 'number' && cloned.timeLimitMinutes >= 1
        ? cloned.timeLimitMinutes
        : 30,
    teacherPassword: cloned.teacherPassword || DEFAULT_TEACHER_PASSWORD,
    difficulty: cloned.difficulty || 'standard',
    activeWorkDayId: firstDay?.id || 'day-1',
  });
}

/**
 * 100% backward-compatible normalizer:
 * Safely upgrades old saved configs or old JSON imports missing companyTaxCode,
 * companyIndustry, accountingRegime, workDate, topic, or workDays.
 */
export function normalizeTeacherConfig(
  raw: Partial<TeacherConfig> | null | undefined
): TeacherConfig {
  const defaults = createDefaultTeacherConfig();
  if (!raw || typeof raw !== 'object') return defaults;

  const companyName =
    typeof raw.companyName === 'string' && raw.companyName.trim()
      ? raw.companyName
      : defaults.companyName;
  const companyTaxCode =
    typeof raw.companyTaxCode === 'string' && raw.companyTaxCode.trim()
      ? raw.companyTaxCode
      : defaults.companyTaxCode;
  const companyIndustry =
    typeof raw.companyIndustry === 'string' && raw.companyIndustry.trim()
      ? raw.companyIndustry
      : defaults.companyIndustry;
  const accountingRegime =
    typeof raw.accountingRegime === 'string' && raw.accountingRegime.trim()
      ? raw.accountingRegime
      : defaults.accountingRegime;

  const accounts =
    Array.isArray(raw.accounts) && raw.accounts.length > 0
      ? raw.accounts
      : defaults.accounts;

  let workDays: WorkDayDataset[];
  if (Array.isArray(raw.workDays) && raw.workDays.length > 0) {
    workDays = raw.workDays.map((d, idx) => {
      const s1 = Array.isArray(d.stage1Docs)
        ? d.stage1Docs
        : defaults.stage1Docs;
      const s2 = Array.isArray(d.stage2Cases)
        ? d.stage2Cases
        : defaults.stage2Cases;
      const s3 = Array.isArray(d.stage3Transactions)
        ? d.stage3Transactions
        : defaults.stage3Transactions;
      const s4 = Array.isArray(d.stage4Tasks)
        ? d.stage4Tasks
        : defaults.stage4Tasks;
      const s5 = Array.isArray(d.stage5Cases)
        ? d.stage5Cases
        : defaults.stage5Cases;
      const s6m = Array.isArray(d.stage6Metrics)
        ? d.stage6Metrics
        : defaults.stage6Metrics;
      const s6q = Array.isArray(d.stage6Questions)
        ? d.stage6Questions
        : defaults.stage6Questions;

      return {
        id: d.id || `day-${idx + 1}`,
        label: d.label || `Ngày ${idx + 1}`,
        workDate:
          d.workDate || s1[0]?.date || DEFAULT_COMPANY_PROFILE.defaultWorkDate,
        topic: d.topic || DEFAULT_COMPANY_PROFILE.defaultTopic,
        ...(typeof d.timeLimitMinutes === 'number' && d.timeLimitMinutes >= 1
          ? { timeLimitMinutes: d.timeLimitMinutes }
          : {}),
        stage1QuestionCount:
          typeof d.stage1QuestionCount === 'number'
            ? Math.min(d.stage1QuestionCount, Math.max(1, s1.length))
            : s1.length,
        stage3QuestionCount:
          typeof d.stage3QuestionCount === 'number'
            ? Math.min(d.stage3QuestionCount, Math.max(1, s3.length))
            : Math.min(5, s3.length),
        stage5QuestionCount:
          typeof d.stage5QuestionCount === 'number'
            ? Math.min(d.stage5QuestionCount, Math.max(1, s5.length))
            : s5.length,
        stage1Docs: s1,
        stage2Cases: s2,
        stage3Transactions: s3,
        stage4Tasks: s4,
        stage5Cases: s5,
        stage6Metrics: s6m,
        stage6Questions: s6q,
      };
    });
  } else {
    // Legacy single-day JSON file: wrap its stages into Day 1
    const s1 = Array.isArray(raw.stage1Docs)
      ? raw.stage1Docs
      : defaults.stage1Docs;
    const s2 = Array.isArray(raw.stage2Cases)
      ? raw.stage2Cases
      : defaults.stage2Cases;
    const s3 = Array.isArray(raw.stage3Transactions)
      ? raw.stage3Transactions
      : defaults.stage3Transactions;
    const s4 = Array.isArray(raw.stage4Tasks)
      ? raw.stage4Tasks
      : defaults.stage4Tasks;
    const s5 = Array.isArray(raw.stage5Cases)
      ? raw.stage5Cases
      : defaults.stage5Cases;
    const s6m = Array.isArray(raw.stage6Metrics)
      ? raw.stage6Metrics
      : defaults.stage6Metrics;
    const s6q = Array.isArray(raw.stage6Questions)
      ? raw.stage6Questions
      : defaults.stage6Questions;

    const inferredDate =
      (typeof raw.workDate === 'string' && raw.workDate.trim()) ||
      s1[0]?.date ||
      s3[0]?.date ||
      DEFAULT_COMPANY_PROFILE.defaultWorkDate;

    const legacyDay: WorkDayDataset = {
      id: 'day-1',
      label: 'Ngày 1',
      workDate: inferredDate,
      topic:
        (typeof raw.topic === 'string' && raw.topic.trim()) ||
        DEFAULT_COMPANY_PROFILE.defaultTopic,
      ...(typeof raw.timeLimitMinutes === 'number' && raw.timeLimitMinutes >= 1
        ? { timeLimitMinutes: raw.timeLimitMinutes }
        : {}),
      stage1QuestionCount:
        typeof raw.stage1QuestionCount === 'number'
          ? Math.min(raw.stage1QuestionCount, Math.max(1, s1.length))
          : s1.length,
      stage3QuestionCount:
        typeof raw.stage3QuestionCount === 'number'
          ? Math.min(raw.stage3QuestionCount, Math.max(1, s3.length))
          : Math.min(5, s3.length),
      stage5QuestionCount:
        typeof raw.stage5QuestionCount === 'number'
          ? Math.min(raw.stage5QuestionCount, Math.max(1, s5.length))
          : s5.length,
      stage1Docs: s1,
      stage2Cases: s2,
      stage3Transactions: s3,
      stage4Tasks: s4,
      stage5Cases: s5,
      stage6Metrics: s6m,
      stage6Questions: s6q,
    };

    workDays = [legacyDay];
  }

  const activeWorkDayId =
    raw.activeWorkDayId && workDays.some((d) => d.id === raw.activeWorkDayId)
      ? raw.activeWorkDayId
      : workDays[0].id;

  // Ensure VAT accounts (133, 3331) are available even when loading older saved configs
  const mergedAccounts = [...accounts];
  const vatAccounts: AccountOption[] = [
    { code: '133', name: 'Thuế GTGT được khấu trừ', category: 'Tài sản' },
    { code: '3331', name: 'Thuế GTGT phải nộp', category: 'Nợ phải trả' },
  ];
  for (const vat of vatAccounts) {
    if (!mergedAccounts.some((a) => a.code === vat.code)) {
      mergedAccounts.push(vat);
    }
  }
  mergedAccounts.sort((a, b) => a.code.localeCompare(b.code));

  return syncActiveWorkDayToTopLevel({
    ...defaults,
    companyName,
    companyTaxCode,
    companyIndustry,
    accountingRegime,
    timeLimitMinutes:
      typeof raw.timeLimitMinutes === 'number' && raw.timeLimitMinutes >= 3
        ? raw.timeLimitMinutes
        : defaults.timeLimitMinutes,
    teacherPassword:
      typeof raw.teacherPassword === 'string' && raw.teacherPassword.trim()
        ? raw.teacherPassword.trim()
        : DEFAULT_TEACHER_PASSWORD,
    difficulty: raw.difficulty || defaults.difficulty,
    accounts: mergedAccounts,
    workDays,
    activeWorkDayId,
  });
}
