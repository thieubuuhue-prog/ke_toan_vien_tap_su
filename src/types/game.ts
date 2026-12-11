export type DifficultyLevel = 'basic' | 'standard' | 'advanced';
export type GameMode = 'individual' | 'team';
export type ScreenId = 'landing' | 'game' | 'summary' | 'teacher';

export type CharacterId = 'chief' | 'intern' | 'colleague' | 'partner';

export type DocumentGroup =
  | 'Hóa đơn mua hàng'
  | 'Hóa đơn bán hàng'
  | 'Phiếu thu'
  | 'Phiếu chi'
  | 'Phiếu nhập kho'
  | 'Phiếu xuất kho'
  | 'Giấy báo Có ngân hàng'
  | 'Giấy báo Nợ ngân hàng';

export interface AccountOption {
  code: string;
  name: string;
  category: 'Tài sản' | 'Nợ phải trả' | 'Vốn chủ sở hữu' | 'Doanh thu' | 'Chi phí';
}

export interface Stage1Document {
  id: string;
  voucherNo: string;
  date: string;
  title: string;
  issuer: string;
  receiver: string;
  description: string;
  amount: number;
  amountInWords: string;
  signatures: string[];
  correctGroup: DocumentGroup;
  relatedTransactionOptions: string[];
  correctRelatedTransaction: string;
  isCompleteAndValid: boolean;
  defectNote?: string;
  hint: string;
  explanation: string;
}

export interface Stage2Case {
  id: string;
  voucherNo: string;
  voucherType: string;
  date: string;
  partnerName: string;
  partnerTaxCode: string;
  description: string;
  amountNumber: number;
  amountText: string;
  preparedBy: string;
  chiefAccountantSign: string;
  directorSign: string;
  isValid: boolean;
  errorTypeOptions: string[];
  correctErrorType: string;
  actionOptions: string[];
  correctAction: string;
  hint: string;
  explanation: string;
}

export interface JournalLine {
  accountCode: string;
  amount: number;
  account?: string;
}

export interface JournalEntryItem {
  side?: 'debit' | 'credit' | 'Nợ' | 'Có' | 'no' | 'co' | string;
  type?: 'debit' | 'credit' | 'Nợ' | 'Có' | 'no' | 'co' | string;
  accountCode?: string;
  account?: string;
  debit?: string;
  credit?: string;
  amount?: number;
  debitAmount?: number;
  creditAmount?: number;
}

export interface Stage3Transaction {
  id: string;
  voucherNo: string;
  date: string;
  partner: string;
  title: string;
  description: string;
  amount: number;
  amountChoices: number[];
  correctDebit: string;
  correctCredit: string;
  entries?: JournalEntryItem[];
  debitLines?: JournalLine[];
  creditLines?: JournalLine[];
  difficulty: DifficultyLevel;
  hint: string;
  explanation: string;
  assumptionNote?: string;
}

export interface Stage4LedgerTask {
  id: string;
  voucherNo: string;
  date: string;
  summary: string;
  hintText: string;
  correctDebit: string;
  correctCredit: string;
  correctAmount: number;
  entries?: JournalEntryItem[];
  debitLines?: JournalLine[];
  creditLines?: JournalLine[];
  explanation: string;
}

export interface Stage5ReconciliationCase {
  id: string;
  title: string;
  context: string;
  accountLabel: string;
  ledgerBalance: number;
  voucherTotal: number;
  externalBalance: number;
  externalSourceLabel: string;
  comparisonRows: {
    label: string;
    ledgerValue: string;
    externalValue: string;
    note?: string;
  }[];
  correctDifference: number;
  causeOptions: string[];
  correctCause: string;
  resolutionOptions: string[];
  correctResolution: string;
  hint: string;
  explanation: string;
}

export interface Stage6ReportMetric {
  id: string;
  label: string;
  formulaHint: string;
  options: number[];
  correctValue: number;
  explanation: string;
}

export interface Stage6DefenseQuestion {
  id: string;
  question: string;
  contextNote: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface WorkDayDataset {
  id: string;
  label: string;
  workDate: string;
  topic: string;
  timeLimitMinutes?: number;
  stage1QuestionCount: number;
  stage3QuestionCount: number;
  stage5QuestionCount: number;
  stage1Docs: Stage1Document[];
  stage2Cases: Stage2Case[];
  stage3Transactions: Stage3Transaction[];
  stage4Tasks: Stage4LedgerTask[];
  stage5Cases: Stage5ReconciliationCase[];
  stage6Metrics: Stage6ReportMetric[];
  stage6Questions: Stage6DefenseQuestion[];
}

export interface TeacherConfig {
  companyName: string;
  companyTaxCode: string;
  companyIndustry: string;
  accountingRegime: string;
  workDate: string;
  topic: string;
  timeLimitMinutes: number;
  teacherPassword?: string;
  difficulty: DifficultyLevel;
  stage1QuestionCount: number;
  stage3QuestionCount: number;
  stage5QuestionCount: number;
  accounts: AccountOption[];
  stage1Docs: Stage1Document[];
  stage2Cases: Stage2Case[];
  stage3Transactions: Stage3Transaction[];
  stage4Tasks: Stage4LedgerTask[];
  stage5Cases: Stage5ReconciliationCase[];
  stage6Metrics: Stage6ReportMetric[];
  stage6Questions: Stage6DefenseQuestion[];
  workDays: WorkDayDataset[];
  activeWorkDayId: string;
}

export interface ItemResult {
  itemId: string;
  correct: boolean;
  hintUsed: boolean;
  pointsEarned: number;
  maxPoints: number;
  userAnswerSummary: string;
  correctAnswerSummary: string;
}

export interface StageProgress {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  completed: boolean;
  score: number;
  maxScore: number;
  items: Record<string, ItemResult>;
}

export interface PostedLedgerRow {
  taskId: string;
  date: string;
  voucherNo: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  debitLines?: JournalLine[];
  creditLines?: JournalLine[];
  isCorrect: boolean;
}

export interface ActiveGameState {
  sessionId: string;
  workDayId: string;
  workDayLabel: string;
  workDate: string;
  topic: string;
  mode: GameMode;
  playerName: string;
  className: string;
  teamAName: string;
  teamBName: string;
  activeTeam: 'A' | 'B';
  teamAScore: number;
  teamBScore: number;
  currentStage: 1 | 2 | 3 | 4 | 5 | 6;
  highestUnlockedStage: 1 | 2 | 3 | 4 | 5 | 6;
  remainingSeconds: number;
  totalSeconds: number;
  startedAt: string;
  finishedAt?: string;
  timedOut: boolean;
  stages: Record<1 | 2 | 3 | 4 | 5 | 6, StageProgress>;
  postedLedgerRows: PostedLedgerRow[];
}

export interface AttemptRecord {
  id: string;
  completedAt: string;
  workDayLabel?: string;
  workDate?: string;
  topic?: string;
  mode: GameMode;
  playerName: string;
  className: string;
  teamSummary?: string;
  companyName: string;
  difficulty: DifficultyLevel;
  totalScore: number;
  maxScore: number;
  ratingLabel: string;
  speedBadge: boolean;
  elapsedSeconds: number;
  timeLimitSeconds: number;
  completedStages: number;
  incompleteStages: number[];
  correctCount: number;
  totalItems: number;
  timedOut: boolean;
  stageScores: Record<1 | 2 | 3 | 4 | 5 | 6, number>;
}
