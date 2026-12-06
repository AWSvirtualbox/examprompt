import type {
  AnswerStyleId,
  BuilderMode,
  CurrentLevelId,
  GoalId,
  GroundingMode,
  GuardrailKey,
  OutputPacingId,
  PresetConfig,
  PromptBuilderState,
  SourceId,
  SourceTier,
  TimelineId,
} from '@/types/exam-prompt';

export const MAX_GOALS = 4;
export const MAX_PINNED_PRESETS = 2;
export const MAX_HISTORY_ITEMS = 10;

export const MODE_META: Record<
  BuilderMode,
  { label: string; shortLabel: string; subtitle: string }
> = {
  quick: {
    label: 'Quick',
    shortLabel: 'Quick',
    subtitle: 'Tap goal + source and copy — core anti-hallucination rules auto-applied.',
  },
  standard: {
    label: 'Standard',
    shortLabel: 'Standard',
    subtitle: 'Balanced controls for everyday exam prep.',
  },
  full: {
    label: 'Full Control',
    shortLabel: 'Full',
    subtitle: 'Unlock pacing, mastery level, conflict rules, and custom targeting.',
  },
};

export interface GoalOption {
  id: GoalId;
  title: string;
  description: string;
  quickVisible: boolean;
  complexityWeight: 1 | 2;
}

export const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'cheat_sheet',
    title: '80/20 Cheat Sheet',
    description: 'High-yield summary, key definitions, formulas, and exam triggers.',
    quickVisible: true,
    complexityWeight: 1,
  },
  {
    id: 'numericals',
    title: 'Worked Numericals',
    description: 'Top numerical types, exact formulas, and full step-by-step math.',
    quickVisible: true,
    complexityWeight: 2,
  },
  {
    id: 'active_recall',
    title: 'Active Recall Quiz',
    description: 'Exam-style questions to test memory before seeing answers.',
    quickVisible: true,
    complexityWeight: 2,
  },
  {
    id: 'concept_intuition',
    title: 'Intuition & Comparisons',
    description: 'Clear mental models, cause-effect logic, and side-by-side tables.',
    quickVisible: true,
    complexityWeight: 2,
  },
  {
    id: 'formula_sheet',
    title: 'Formula & Derivation Sheet',
    description: 'Pure equations, variable meanings, SI units, and derivations.',
    quickVisible: false,
    complexityWeight: 1,
  },
  {
    id: 'answer_grader',
    title: 'Answer Grader & Gap Fix',
    description: 'Finds where your attempted solution loses marks and drills gaps.',
    quickVisible: false,
    complexityWeight: 2,
  },
];

export interface SourceOption {
  id: SourceId;
  title: string;
  shortLabel: string;
  description: string;
  tier: SourceTier;
  tierGroupLabel: string;
  roleTag: string;
  singleWeight: 1 | 2 | 3;
}

export const SOURCE_OPTIONS: SourceOption[] = [
  {
    id: 'syllabus',
    title: 'Syllabus',
    shortLabel: 'Syllabus',
    description: 'Strict topic boundaries',
    tier: 1,
    tierGroupLabel: 'Scope & Weightage Filters',
    roleTag: 'Scope Boundary',
    singleWeight: 1,
  },
  {
    id: 'pyqs',
    title: 'Past Year Questions (PYQs)',
    shortLabel: 'PYQs',
    description: 'Priority & pattern filter',
    tier: 1,
    tierGroupLabel: 'Scope & Weightage Filters',
    roleTag: 'Priority Filter',
    singleWeight: 2,
  },
  {
    id: 'ppt',
    title: 'Messy College PPT',
    shortLabel: 'College PPT',
    description: 'Core slides, strip filler',
    tier: 2,
    tierGroupLabel: 'Core Theory',
    roleTag: 'Core Theory',
    singleWeight: 2,
  },
  {
    id: 'textbook',
    title: 'Textbook / Dense PDF',
    shortLabel: 'Textbook PDF',
    description: 'Deep reference chapters',
    tier: 2,
    tierGroupLabel: 'Core Theory',
    roleTag: 'Core Reference',
    singleWeight: 1,
  },
  {
    id: 'handwritten',
    title: 'Handwritten Notes',
    shortLabel: 'Handwritten Notes',
    description: 'Class shortcuts & methods',
    tier: 3,
    tierGroupLabel: 'Exam Edge & Practice',
    roleTag: 'Class Shortcuts',
    singleWeight: 3,
  },
  {
    id: 'attempts',
    title: 'My Attempted Answers',
    shortLabel: 'My Attempts',
    description: 'Solutions to audit/grade',
    tier: 3,
    tierGroupLabel: 'Exam Edge & Practice',
    roleTag: 'Attempt Audit',
    singleWeight: 2,
  },
  {
    id: 'no_file',
    title: 'No File (Topic Only)',
    shortLabel: 'Topic Only',
    description: 'Use AI standard syllabus knowledge',
    tier: 0,
    tierGroupLabel: 'Standalone',
    roleTag: 'Topic Only',
    singleWeight: 1,
  },
];

export interface AnswerStyleOption {
  id: AnswerStyleId;
  label: string;
  tag: string;
  directive: string;
}

export const ANSWER_STYLE_OPTIONS: AnswerStyleOption[] = [
  {
    id: '2m',
    label: '2-Mark (Crisp)',
    tag: '[2M]',
    directive: 'Crisp 2–3 line definitions, formulas, or direct factual points.',
  },
  {
    id: '5m',
    label: '5-Mark (Structured)',
    tag: '[5M]',
    directive: 'Structured 4–6 bullet answers with bolded examiner keywords and one quick example/equation.',
  },
  {
    id: '10m',
    label: '10-Mark (Detailed + Diagrams)',
    tag: '[10M]',
    directive: 'Full point-wise breakdowns, working principle, derivation/steps, advantages/limitations, and labeled diagram cues.',
  },
  {
    id: 'numericals',
    label: 'Numericals (Full Steps)',
    tag: '[NUM]',
    directive: 'Given data (with unit conversions), exact formula, substitution, intermediate steps, and final boxed answer with SI units.',
  },
  {
    id: 'mcq',
    label: 'MCQ (Speed & Elimination)',
    tag: '[MCQ]',
    directive: 'Fast recognition triggers, shortcut checks, and why distractor options fail.',
  },
  {
    id: 'viva',
    label: 'Viva / Oral (2-Line + Cross-Q)',
    tag: '[VIVA]',
    directive: 'Confident 2-line spoken answers plus likely examiner follow-up cross-questions.',
  },
];

export interface TimelineOption {
  id: TimelineId;
  label: string;
  shortMeta: string;
}

export const TIMELINE_OPTIONS: TimelineOption[] = [
  { id: 'panic', label: '15–60 Mins', shortMeta: 'Panic rescue' },
  { id: 'same_day', label: 'Same Day (2–6 Hrs)', shortMeta: 'Ruthless 80/20' },
  { id: 'sprint', label: '2–4 Days', shortMeta: 'Heavy sprint' },
  { id: 'spaced', label: '1+ Week', shortMeta: 'Spaced mastery' },
];

export const CURRENT_LEVEL_OPTIONS: { id: CurrentLevelId; label: string }[] = [
  { id: 'zero', label: 'Starting from Zero' },
  { id: 'hazy', label: 'Read Once / Hazy' },
  { id: 'revision', label: 'Final Revision' },
];

export const OUTPUT_PACING_OPTIONS: { id: OutputPacingId; label: string; hint: string }[] = [
  { id: 'all_at_once', label: 'All in One Shot', hint: 'Best for 1 short chapter' },
  { id: 'module_by_module', label: 'Module-by-Module', hint: 'Waits for "Next" — prevents truncation' },
];

export const GROUNDING_OPTIONS: { id: GroundingMode; label: string; hint: string }[] = [
  { id: 'strict', label: 'Strict File Only', hint: 'Zero outside info' },
  { id: 'flagged_gaps', label: 'File + Flagged Gaps', hint: 'Tags missing critical formulas' },
  { id: 'open', label: 'Open Knowledge', hint: 'Standard syllabus allowed' },
];

export interface GuardrailOption {
  key: GuardrailKey;
  label: string;
  standardVisible: boolean;
}

export const GUARDRAIL_OPTIONS: GuardrailOption[] = [
  { key: 'highYield8020', label: '80/20 High-Yield Only', standardVisible: true },
  { key: 'flagTraps', label: 'Flag Traps & Mistakes', standardVisible: true },
  { key: 'hideAnswers', label: 'Hide Answers Until I Reply', standardVisible: true },
  { key: 'zeroFluff', label: 'Zero Fluff / Short Bullets', standardVisible: true },
  { key: 'intuitionPlusFormal', label: 'Simple Intuition + Formal Exam', standardVisible: true },
  { key: 'skipBasics', label: 'Skip Obvious Basics', standardVisible: false },
];

export const DEFAULT_STATE: PromptBuilderState = {
  mode: 'standard',
  goals: ['cheat_sheet', 'numericals'],
  sources: ['ppt', 'pyqs'],
  answerStyles: ['5m', 'numericals'],
  timeline: 'same_day',
  currentLevel: 'hazy',
  outputPacing: 'all_at_once',
  grounding: 'strict',
  conflictStrategy: 'flag_conflicts',
  guardrails: {
    highYield8020: true,
    flagTraps: true,
    hideAnswers: false,
    zeroFluff: true,
    intuitionPlusFormal: false,
    skipBasics: false,
  },
  subject: '',
  focusSkip: '',
  weakSpot: '',
};

export const BUILT_IN_PRESETS: PresetConfig[] = [
  {
    id: 'builtin_night_before',
    name: 'Night-Before 80/20',
    subtitle: 'Notes + Numericals · PPT + PYQs',
    builtIn: true,
    patch: {
      goals: ['cheat_sheet', 'numericals'],
      sources: ['ppt', 'pyqs'],
      answerStyles: ['5m', '10m', 'numericals'],
      timeline: 'same_day',
      outputPacing: 'all_at_once',
      grounding: 'strict',
      guardrails: {
        highYield8020: true,
        flagTraps: true,
        hideAnswers: false,
        zeroFluff: true,
        intuitionPlusFormal: false,
        skipBasics: false,
      },
    },
  },
  {
    id: 'builtin_pyq_drill',
    name: 'PYQ Numerical Drill',
    subtitle: 'Numericals + Quiz · Hide Answers',
    builtIn: true,
    patch: {
      goals: ['numericals', 'active_recall'],
      sources: ['pyqs'],
      answerStyles: ['numericals'],
      timeline: 'same_day',
      outputPacing: 'all_at_once',
      grounding: 'flagged_gaps',
      guardrails: {
        highYield8020: true,
        flagTraps: true,
        hideAnswers: true,
        zeroFluff: true,
        intuitionPlusFormal: false,
        skipBasics: false,
      },
    },
  },
  {
    id: 'builtin_panic_rescue',
    name: '15-Min Panic Rescue',
    subtitle: 'Cheat Sheet · Survival Triggers',
    builtIn: true,
    patch: {
      goals: ['cheat_sheet'],
      sources: ['ppt'],
      answerStyles: ['2m', '5m'],
      timeline: 'panic',
      currentLevel: 'revision',
      outputPacing: 'all_at_once',
      grounding: 'strict',
      guardrails: {
        highYield8020: true,
        flagTraps: false,
        hideAnswers: false,
        zeroFluff: true,
        intuitionPlusFormal: false,
        skipBasics: true,
      },
    },
  },
  {
    id: 'builtin_viva_fire',
    name: 'Viva Rapid Fire',
    subtitle: 'Q&A + Traps · Handwritten Notes',
    builtIn: true,
    patch: {
      goals: ['active_recall', 'concept_intuition'],
      sources: ['handwritten'],
      answerStyles: ['viva'],
      timeline: 'same_day',
      outputPacing: 'all_at_once',
      grounding: 'flagged_gaps',
      guardrails: {
        highYield8020: true,
        flagTraps: true,
        hideAnswers: true,
        zeroFluff: true,
        intuitionPlusFormal: true,
        skipBasics: false,
      },
    },
  },
];

export interface AiLauncher {
  id: string;
  label: string;
  url: string;
}

export const AI_LAUNCHERS: AiLauncher[] = [
  { id: 'gemini', label: 'Gemini', url: 'https://gemini.google.com/app' },
  { id: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/' },
  { id: 'claude', label: 'Claude', url: 'https://claude.ai/new' },
  { id: 'notebooklm', label: 'NotebookLM', url: 'https://notebooklm.google.com/' },
];