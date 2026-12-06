export type BuilderMode = 'quick' | 'standard' | 'full';

export type GoalId =
  | 'cheat_sheet'
  | 'numericals'
  | 'active_recall'
  | 'concept_intuition'
  | 'formula_sheet'
  | 'answer_grader';

export type SourceId =
  | 'syllabus'
  | 'pyqs'
  | 'ppt'
  | 'textbook'
  | 'handwritten'
  | 'attempts'
  | 'no_file';

export type SourceTier = 1 | 2 | 3 | 0; // 0 = standalone (no_file)

export type AnswerStyleId = '2m' | '5m' | '10m' | 'numericals' | 'mcq' | 'viva';

export type TimelineId = 'panic' | 'same_day' | 'sprint' | 'spaced';

export type CurrentLevelId = 'zero' | 'hazy' | 'revision';

export type OutputPacingId = 'all_at_once' | 'module_by_module';

export type GroundingMode = 'strict' | 'flagged_gaps' | 'open';

export type ConflictStrategy = 'flag_conflicts' | 'trust_my_notes';

export type GuardrailKey =
  | 'highYield8020'
  | 'flagTraps'
  | 'hideAnswers'
  | 'zeroFluff'
  | 'intuitionPlusFormal'
  | 'skipBasics';

export interface GuardrailsState {
  highYield8020: boolean;
  flagTraps: boolean;
  hideAnswers: boolean;
  zeroFluff: boolean;
  intuitionPlusFormal: boolean;
  skipBasics: boolean;
}

export interface PromptBuilderState {
  mode: BuilderMode;
  goals: GoalId[]; // Ordered array in the sequence tapped (max 4)
  sources: SourceId[];
  answerStyles: AnswerStyleId[];
  timeline: TimelineId;
  currentLevel: CurrentLevelId;
  outputPacing: OutputPacingId;
  grounding: GroundingMode;
  conflictStrategy: ConflictStrategy;
  guardrails: GuardrailsState;
  subject: string;
  focusSkip: string;
  weakSpot: string;
}

export interface EffectiveConfig {
  mode: BuilderMode;
  goals: GoalId[];
  sources: SourceId[];
  isNoFile: boolean;
  answerStyles: AnswerStyleId[]; // Empty means auto-balanced in Quick mode
  timeline: TimelineId;
  currentLevel: CurrentLevelId | null;
  outputPacing: OutputPacingId;
  grounding: GroundingMode;
  conflictStrategy: ConflictStrategy;
  guardrails: GuardrailsState;
  subject: string;
  focusSkip: string;
  weakSpot: string;
}

export type ModelTierNumber = 1 | 2 | 3;

export interface ModelTierRecommendation {
  tier: ModelTierNumber;
  label: string;
  models: string;
  points: number;
  reason: string;
}

export type HealthFixId =
  | 'switch_module_by_module'
  | 'cap_goals_panic'
  | 'add_active_recall_goal'
  | 'disable_hide_answers';

export interface HealthWarning {
  id: string;
  message: string;
  primaryFix: {
    id: HealthFixId;
    label: string;
  };
  secondaryFix?: {
    id: HealthFixId;
    label: string;
  };
}

export interface AutoRoleItem {
  sourceId: SourceId;
  shortLabel: string;
  roleTag: string;
  tier: SourceTier;
}

export interface PresetConfig {
  id: string;
  name: string;
  subtitle: string;
  builtIn?: boolean;
  pinned?: boolean;
  createdAt?: number;
  patch: Partial<Omit<PromptBuilderState, 'mode'>>;
}

export interface HistoryEntry {
  id: string;
  createdAt: number;
  summary: string;
  mode: BuilderMode;
  prompt: string;
  stateSnapshot: PromptBuilderState;
}

export interface AppStoragePayload {
  version: 2;
  exportedAt: string;
  workspace: PromptBuilderState;
  savedPresets: PresetConfig[];
  history: HistoryEntry[];
}