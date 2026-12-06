import {
  ANSWER_STYLE_OPTIONS,
  GOAL_OPTIONS,
  MAX_GOALS,
  SOURCE_OPTIONS,
} from '@/lib/catalog';
import type {
  AnswerStyleId,
  AutoRoleItem,
  EffectiveConfig,
  GoalId,
  GroundingMode,
  HealthFixId,
  HealthWarning,
  ModelTierRecommendation,
  PromptBuilderState,
  SourceId,
} from '@/types/exam-prompt';

const GOAL_MAP = new Map(GOAL_OPTIONS.map((g) => [g.id, g]));
const SOURCE_MAP = new Map(SOURCE_OPTIONS.map((s) => [s.id, s]));
const STYLE_MAP = new Map(ANSWER_STYLE_OPTIONS.map((s) => [s.id, s]));

/**
 * Resolves effective prompt configuration for the active mode
 * WITHOUT mutating or wiping hidden Full/Standard user selections.
 */
export function resolveEffectiveConfig(state: PromptBuilderState): EffectiveConfig {
  const isNoFile = state.sources.includes('no_file');
  const activeSources: SourceId[] =
    state.sources.length > 0 ? state.sources : ['no_file'];
  const activeGoals: GoalId[] =
    state.goals.length > 0 ? state.goals : ['cheat_sheet'];

  if (state.mode === 'quick') {
    return {
      mode: 'quick',
      goals: activeGoals,
      sources: activeSources,
      isNoFile,
      answerStyles: [], // Auto balanced written + numericals
      timeline: 'same_day',
      currentLevel: null,
      outputPacing: 'all_at_once',
      grounding: isNoFile ? 'open' : 'strict',
      conflictStrategy: 'flag_conflicts',
      guardrails: {
        highYield8020: true,
        flagTraps: false,
        hideAnswers: false,
        zeroFluff: true,
        intuitionPlusFormal: false,
        skipBasics: false,
      },
      subject: isNoFile ? state.subject.trim() : '',
      focusSkip: '',
      weakSpot: '',
    };
  }

  if (state.mode === 'standard') {
    const standardGrounding: GroundingMode = isNoFile
      ? 'open'
      : state.grounding === 'open'
        ? 'open'
        : 'strict';

    return {
      mode: 'standard',
      goals: activeGoals,
      sources: activeSources,
      isNoFile,
      answerStyles: state.answerStyles,
      timeline: state.timeline,
      currentLevel: null,
      outputPacing: state.outputPacing, // Preserves 1-click Health Fix if applied
      grounding: standardGrounding,
      conflictStrategy: 'flag_conflicts',
      guardrails: {
        highYield8020: state.guardrails.highYield8020,
        flagTraps: state.guardrails.flagTraps,
        hideAnswers: state.guardrails.hideAnswers,
        zeroFluff: state.guardrails.zeroFluff,
        intuitionPlusFormal: state.guardrails.intuitionPlusFormal,
        skipBasics: false,
      },
      subject: state.subject.trim(),
      focusSkip: state.focusSkip.trim(),
      weakSpot: '',
    };
  }

  // Full Control
  return {
    mode: 'full',
    goals: activeGoals,
    sources: activeSources,
    isNoFile,
    answerStyles: state.answerStyles,
    timeline: state.timeline,
    currentLevel: state.currentLevel,
    outputPacing: state.outputPacing,
    grounding: isNoFile ? 'open' : state.grounding,
    conflictStrategy: state.conflictStrategy,
    guardrails: { ...state.guardrails },
    subject: state.subject.trim(),
    focusSkip: state.focusSkip.trim(),
    weakSpot: state.weakSpot.trim(),
  };
}

/**
 * Pure state transitions so UI stays bug-free across mobile & desktop.
 */
export function toggleGoalInState(
  state: PromptBuilderState,
  goalId: GoalId
): PromptBuilderState {
  const exists = state.goals.includes(goalId);
  if (exists) {
    if (state.goals.length <= 1) return state; // Always keep at least 1 active goal
    return { ...state, goals: state.goals.filter((id) => id !== goalId) };
  }
  if (state.goals.length >= MAX_GOALS) return state;
  return { ...state, goals: [...state.goals, goalId] };
}

export function toggleSourceInState(
  state: PromptBuilderState,
  sourceId: SourceId
): PromptBuilderState {
  if (sourceId === 'no_file') {
    if (state.sources.includes('no_file') && state.sources.length === 1) {
      return state;
    }
    return {
      ...state,
      sources: ['no_file'],
      grounding: 'open',
    };
  }

  const withoutNoFile = state.sources.filter((id) => id !== 'no_file');
  const exists = withoutNoFile.includes(sourceId);
  let nextSources: SourceId[];

  if (exists) {
    if (withoutNoFile.length <= 1) return state; // Keep at least 1 active source
    nextSources = withoutNoFile.filter((id) => id !== sourceId);
  } else {
    nextSources = [...withoutNoFile, sourceId];
  }

  const wasNoFile = state.sources.includes('no_file');
  return {
    ...state,
    sources: nextSources,
    grounding: wasNoFile ? 'strict' : state.grounding,
  };
}

export function toggleAnswerStyleInState(
  state: PromptBuilderState,
  styleId: AnswerStyleId
): PromptBuilderState {
  const exists = state.answerStyles.includes(styleId);
  const nextStyles = exists
    ? state.answerStyles.filter((id) => id !== styleId)
    : [...state.answerStyles, styleId];
  return { ...state, answerStyles: nextStyles };
}

/**
 * Returns ranked Auto-Role items whenever 2+ real file sources are selected.
 */
export function getAutoRolePriority(sources: SourceId[]): AutoRoleItem[] {
  const fileSources = sources.filter((id) => id !== 'no_file');
  if (fileSources.length < 2) return [];

  return fileSources
    .map((id) => SOURCE_MAP.get(id)!)
    .filter(Boolean)
    .sort((a, b) => a.tier - b.tier)
    .map((s) => ({
      sourceId: s.id,
      shortLabel: s.shortLabel,
      roleTag: s.roleTag,
      tier: s.tier,
    }));
}

/**
 * Exact client-side 3-tier AI model recommendation point scorer.
 */
export function computeModelTier(
  state: PromptBuilderState
): ModelTierRecommendation {
  const cfg = resolveEffectiveConfig(state);
  const reasons: string[] = [];

  // 1. Goals weight (max single goal weight + stacking bonus)
  const maxGoalWeight = cfg.goals.reduce<number>((acc, id) => {
    const w = GOAL_MAP.get(id)?.complexityWeight ?? 1;
    return Math.max(acc, w);
  }, 1);
  const stackBonus = cfg.goals.length >= 2 ? 1 : 0;
  const goalPoints = maxGoalWeight + stackBonus;

  if (cfg.goals.includes('numericals')) reasons.push('numericals');
  else if (cfg.goals.includes('answer_grader')) reasons.push('solution grading');
  else if (cfg.goals.length >= 2) reasons.push(`${cfg.goals.length} stacked goals`);

  // 2. Sources weight
  const fileSources = cfg.sources.filter((id) => id !== 'no_file');
  let sourcePoints = 1;
  if (fileSources.length >= 2) {
    sourcePoints = 3;
    reasons.unshift('multi-source synthesis');
  } else if (fileSources.length === 1) {
    const single = SOURCE_MAP.get(fileSources[0]);
    sourcePoints = single?.singleWeight ?? 1;
    if (fileSources[0] === 'handwritten') reasons.unshift('handwritten OCR');
    else if (fileSources[0] === 'ppt' || fileSources[0] === 'pyqs') {
      reasons.unshift(single?.shortLabel.toLowerCase() ?? 'source filtering');
    }
  } else {
    reasons.unshift('topic-only');
  }

  // 3. Strictness / traps weight
  const strictnessPoints =
    cfg.grounding === 'strict' ||
    cfg.grounding === 'flagged_gaps' ||
    cfg.guardrails.flagTraps
      ? 1
      : 0;

  const points = goalPoints + sourcePoints + strictnessPoints;
  const reason = reasons.slice(0, 2).join(' + ') || 'standard study prep';

  if (points <= 3) {
    return {
      tier: 1,
      label: 'Tier 1: Fast / Standard',
      models: 'Gemini Fast, ChatGPT Fast, Claude Haiku',
      points,
      reason,
    };
  }
  if (points <= 5) {
    return {
      tier: 2,
      label: 'Tier 2: Balanced + Thinking',
      models: 'Gemini Thinking, ChatGPT Thinking, Claude Sonnet',
      points,
      reason,
    };
  }
  return {
    tier: 3,
    label: 'Tier 3: Deep Reasoning',
    models: 'Gemini Pro / Deep, ChatGPT Deep Thinking, Claude Opus',
    points,
    reason,
  };
}

/**
 * Detects real prompt conflicts and returns actionable 1-click fixes.
 */
export function detectHealthWarnings(
  state: PromptBuilderState
): HealthWarning[] {
  const cfg = resolveEffectiveConfig(state);
  const warnings: HealthWarning[] = [];

  // 1. Panic timeline + heavy goal stacking
  if (
    cfg.timeline === 'panic' &&
    cfg.goals.length >= 3 &&
    cfg.outputPacing !== 'module_by_module'
  ) {
    warnings.push({
      id: 'panic_overload',
      message: `${cfg.goals.length} goals is heavy for a 15–60 min panic window.`,
      primaryFix: {
        id: 'cap_goals_panic',
        label: 'Keep Top 2 Goals',
      },
      secondaryFix: {
        id: 'switch_module_by_module',
        label: 'Use Module-by-Module',
      },
    });
  }

  // 2. Hide Answers enabled without any quiz/problem goal
  const hasDrillGoal =
    cfg.goals.includes('active_recall') || cfg.goals.includes('numericals');
  if (cfg.guardrails.hideAnswers && !hasDrillGoal) {
    warnings.push({
      id: 'hide_answers_unused',
      message: '"Hide Answers" only applies to quizzes or practice drills.',
      primaryFix: {
        id: 'add_active_recall_goal',
        label: 'Add Active Recall Quiz',
      },
      secondaryFix: {
        id: 'disable_hide_answers',
        label: 'Turn Off Hide Answers',
      },
    });
  }

  // 3. Heavy multi-source + 3+ goals without module pacing
  const fileCount = cfg.sources.filter((s) => s !== 'no_file').length;
  if (
    cfg.timeline !== 'panic' &&
    fileCount >= 3 &&
    cfg.goals.length >= 3 &&
    cfg.outputPacing === 'all_at_once'
  ) {
    warnings.push({
      id: 'truncation_risk',
      message: '3+ files and 3+ goals can cause AI output truncation in one shot.',
      primaryFix: {
        id: 'switch_module_by_module',
        label: 'Switch to Module-by-Module',
      },
    });
  }

  return warnings;
}

export function applyHealthFix(
  state: PromptBuilderState,
  fixId: HealthFixId
): PromptBuilderState {
  switch (fixId) {
    case 'switch_module_by_module':
      return { ...state, outputPacing: 'module_by_module' };
    case 'cap_goals_panic':
      return { ...state, goals: state.goals.slice(0, 2) };
    case 'add_active_recall_goal': {
      if (state.goals.includes('active_recall')) return state;
      const next =
        state.goals.length >= MAX_GOALS
          ? [...state.goals.slice(0, MAX_GOALS - 1), 'active_recall' as GoalId]
          : [...state.goals, 'active_recall' as GoalId];
      return { ...state, goals: next };
    }
    case 'disable_hide_answers':
      return {
        ...state,
        guardrails: { ...state.guardrails, hideAnswers: false },
      };
  }
}

/**
 * Dynamic one-line attachment hint shown above Copy Prompt.
 */
export function getAttachmentHint(sources: SourceId[]): string {
  const files = sources.filter((id) => id !== 'no_file');
  if (files.length === 0) {
    return 'No file needed — paste this prompt directly into your AI chat.';
  }
  const labels = files
    .map((id) => SOURCE_MAP.get(id)?.shortLabel ?? id)
    .join(' + ');
  return `Attach your ${labels} in your AI chat, then paste this prompt.`;
}

function renderGoalSection(goalId: GoalId, index: number, cfg: EffectiveConfig): string {
  const num = index + 1;
  switch (goalId) {
    case 'cheat_sheet':
      return `${num}. **80/20 Exam Cheat Sheet:** Extract only high-yield concepts, crisp exam-ready definitions, key equations, and quick memory triggers. Strip background history and low-yield filler.`;
    case 'numericals':
      return `${num}. **Important Worked Numericals & Problems:** Identify the highest-probability numerical problem types from the material. For each, list the exact formula, unit conversions, and a complete step-by-step worked solution.`;
    case 'active_recall':
      return cfg.guardrails.hideAnswers
        ? `${num}. **Active Recall Quiz (Answers Withheld):** Generate exam-realistic questions ranked by frequency/importance. Do NOT show answers yet—wait for my replies, then grade strictly and explain mistakes.`
        : `${num}. **Active Recall Quiz:** Generate exam-realistic questions ranked by frequency/importance, followed by a concise answer key at the bottom of this section.`;
    case 'concept_intuition':
      return `${num}. **Concept Intuition & Comparisons:** Explain core mechanisms using clear cause-effect logic and build compact side-by-side comparison tables for closely related or easily confused concepts.`;
    case 'formula_sheet':
      return `${num}. **Formula, Derivation & Unit Sheet:** Compile a clean reference of every testable equation, exact symbol definitions, SI units, validity conditions, and concise derivation steps where examinable.`;
    case 'answer_grader':
      return `${num}. **Answer Grader & Mistake Audit:** Audit my attempted answers against standard exam marking schemes. Point out exact missing keywords, sign/unit errors, or logic jumps, give an estimated score, and show the corrected scoring version.`;
  }
}

function renderSourceBlock(cfg: EffectiveConfig): string[] {
  if (cfg.isNoFile) {
    return [
      '- **Source Mode:** No files attached. Use standard university/board exam syllabus knowledge.',
    ];
  }

//i made correction here in const files
const files = cfg.sources.filter(
  (s): s is Exclude<SourceId, 'no_file'> => s !== 'no_file'
);
  const lines: string[] = [];

  if (files.length === 1) {
    const single = files[0];
    const singleRules: Record<Exclude<SourceId, 'no_file'>, string> = {
      syllabus:
        '- **Attached Source (Syllabus):** Use the uploaded syllabus as strict scope boundaries; cover only listed modules and weightage.',
      pyqs: '- **Attached Source (Past Year Questions):** Cluster repeated themes, prioritize high-frequency questions first, and map exact expected marking depth.',
      ppt: '- **Attached Source (Messy College PPT):** Strip slide titles, decorative bullets, repeated headers, and filler. Reconstruct clean, connected exam notes.',
      textbook:
        '- **Attached Source (Textbook / Dense PDF):** Compress dense prose into scannable exam-scoring points without losing technical precision or formulas.',
      handwritten:
        '- **Attached Source (Handwritten Notes):** Extract every formula, shortcut, and class method faithfully. If any word or equation is smudged or ambiguous, mark it `[VERIFY]` instead of guessing.',
      attempts:
        '- **Attached Source (My Attempted Answers):** Treat my uploaded work as the primary submission to inspect, grade, and fix step-by-step.',
    };
    lines.push(singleRules[single]);
  } else {
    const ranked = getAutoRolePriority(files);
    const priorityChain = ranked
      .map((item) => `${item.shortLabel} (${item.roleTag})`)
      .join(' -> ');

    lines.push(`- **Multi-Source Priority Hierarchy:** ${priorityChain}`);
    lines.push(
      '- **Auto-Classification:** First inspect all attached files/images (even if combined into one PDF or dropped as photos) and self-classify each by role before answering:'
    );

    if (files.includes('syllabus') || files.includes('pyqs')) {
      lines.push(
        '  - *Tier 1 (Scope & Priority Filter):* Use Syllabus/PYQs to decide what gets deep coverage and what gets compressed or skipped.'
      );
    }
    if (files.includes('ppt') || files.includes('textbook')) {
      lines.push(
        '  - *Tier 2 (Core Theory):* Extract structured technical content from PPT/Textbook only through the Tier 1 priority lens; remove slide fluff.'
      );
    }
    if (files.includes('handwritten') || files.includes('attempts')) {
      lines.push(
        '  - *Tier 3 (Class Edge & Attempts):* Inject class shortcuts/methods from handwritten notes (mark illegible text `[VERIFY]`) and audit attempted answers where present.'
      );
    }

    if (cfg.conflictStrategy === 'trust_my_notes') {
      lines.push(
        '- **Conflict Resolution:** If my handwritten/class notes use a different method, sign convention, or approximation than the textbook/PPT, follow my class notes first and add a 1-line note of the difference.'
      );
    } else {
      lines.push(
        '- **Conflict Resolution:** If two sources disagree on a formula, sign convention, or value, explicitly flag `[SOURCE CONFLICT]` and show both briefly.'
      );
    }
  }

  // Grounding directive
  if (cfg.grounding === 'strict') {
    lines.push(
      '- **Strict Source Grounding:** Rely ONLY on the attached materials. Do NOT invent outside-syllabus formulas or extra theory. If a requested detail is missing from the files, state "Not covered in attached notes."'
    );
  } else if (cfg.grounding === 'flagged_gaps') {
    lines.push(
      '- **File + Flagged Gaps:** Anchor strictly to the attached materials. If a critical exam formula, unit, or intermediate step is missing or cut off, supply it clearly tagged `[ADDED FOR EXAM COMPLETENESS]`.'
    );
  } else {
    lines.push(
      '- **Knowledge Scope:** Use the attached materials as your base, and freely supplement with standard syllabus knowledge where helpful.'
    );
  }

  return lines;
}

function renderAnswerStyleBlock(cfg: EffectiveConfig): string {
  if (cfg.answerStyles.length === 0) {
    return '- Match each concept to standard exam scoring format: concise bulleted theory with bolded keywords, plus full step-by-step worked math wherever numericals apply.';
  }

  if (cfg.answerStyles.length === 1) {
    const style = STYLE_MAP.get(cfg.answerStyles[0]);
    if (!style) return '';
    return `- **Locked Format — ${style.label} ${style.tag}:** Format every answer strictly in this style: ${style.directive}`;
  }

  const chosen = cfg.answerStyles
    .map((id) => STYLE_MAP.get(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const names = chosen.map((s) => `${s.label} ${s.tag}`).join(', ');
  const breakdown = chosen
    .map((s) => `  - ${s.tag} ${s.label}: ${s.directive}`)
    .join('\n');

  return `- **Mixed-Paper Mapping Rule:** My exam combines ${names}. Do NOT force every topic into one format. Automatically match each concept to how examiners actually test it and tag every block clearly:\n${breakdown}`;
}

function renderTimelineAndPacing(cfg: EffectiveConfig): string[] {
  const lines: string[] = [];

  const timelineDirectives: Record<EffectiveConfig['timeline'], string> = {
    panic:
      '- **Timeline (15–60 Mins — Panic Rescue):** Survival triggers only. Zero theory paragraphs. Deliver only guaranteed-mark formulas, 2-line definitions, and must-remember keywords.',
    same_day:
      '- **Timeline (Same Day / 2–6 Hrs):** Ruthless 80/20 triage in short, low-fatigue blocks. Prioritize high-probability exam questions and cut low-yield fluff.',
    sprint:
      '- **Timeline (2–4 Days — Heavy Sprint):** High-fatigue marathon structure: chunked modules covering core mechanisms + top numericals, explicitly skipping low-yield filler.',
    spaced:
      '- **Timeline (1+ Week — Spaced Mastery):** High-retention mode: clear underlying intuition, varied problem sets, edge cases, and active-recall checkpoints.',
  };
  lines.push(timelineDirectives[cfg.timeline]);

  if (cfg.currentLevel === 'zero') {
    lines.push(
      '- **Current Mastery (Starting from Zero):** Assume no prior familiarity. Briefly explain every symbol and jargon term the first time it appears.'
    );
  } else if (cfg.currentLevel === 'hazy') {
    lines.push(
      '- **Current Mastery (Read Once / Hazy):** Give a tight recap before jumping into exam-grade structuring and problem drills.'
    );
  } else if (cfg.currentLevel === 'revision') {
    lines.push(
      '- **Current Mastery (Final Revision):** Skip introductory explanations completely. Output only high-yield triggers, edge cases, and exam traps.'
    );
  }

  if (cfg.outputPacing === 'module_by_module') {
    lines.push(
      '- **Output Pacing (Module-by-Module):** Do NOT rush or truncate. First show a brief 1-line module roadmap, then deliver **Module 1 ONLY** in full exam quality and stop with: "Reply `Next` for Module 2."'
    );
  } else {
    lines.push(
      '- **Output Pacing (All in One Shot):** Deliver the complete response cleanly in one turn without skipping topics or truncating formulas.'
    );
  }

  return lines;
}

function renderGuardrails(cfg: EffectiveConfig): string[] {
  const lines: string[] = [];

  if (cfg.guardrails.highYield8020) {
    lines.push(
      '- **80/20 Triage:** Tag critical high-probability concepts `[MUST-KNOW]` and low-yield tangents `[SKIP IF LOW TIME]`.'
    );
  }
  if (cfg.guardrails.flagTraps) {
    lines.push(
      '- **Exam Traps:** Call out frequent sign errors, unit-conversion traps, limiting assumptions, and tricky examiner wording under a brief `Trap:` note.'
    );
  }
  if (cfg.guardrails.hideAnswers) {
    lines.push(
      '- **Smart Answer Lock:** For Active Recall Quiz and unsolved practice drills ONLY, hide all answers/solutions until I reply with my attempt. Do NOT hide cheat-sheet notes, formulas, or worked reference examples.'
    );
  }
  if (cfg.guardrails.zeroFluff) {
    lines.push(
      '- **Zero Fluff:** No intro greetings, no motivational closing, no filler transitions. Use compact bullets, bold examiner keywords, and tables where helpful.'
    );
  }
  if (cfg.guardrails.intuitionPlusFormal) {
    lines.push(
      '- **Dual Layer (Intuition + Formal):** For major concepts, give a 1–2 line plain-English intuition first, then the formal exam-scorable wording directly underneath.'
    );
  }
  if (cfg.guardrails.skipBasics) {
    lines.push(
      '- **Skip Obvious Basics:** Omit elementary definitions and jump straight to testable medium-to-hard exam material.'
    );
  }

  return lines;
}

/**
 * Compiles the complete, structured, copy-ready exam study prompt.
 */
export function buildPrompt(state: PromptBuilderState): string {
  const cfg = resolveEffectiveConfig(state);
  const sections: string[] = [];

  // 1. Objective & Context
  const headerLines: string[] = [
    'Prepare structured, exam-scorable study material strictly following every section below.',
  ];
  if (cfg.subject) {
    headerLines.push(`- **Subject / Topic:** ${cfg.subject}`);
  } else if (cfg.isNoFile) {
    headerLines.push('- **Subject / Topic:** [Insert Subject / Chapter Name Here]');
  }
  if (cfg.focusSkip) {
    headerLines.push(`- **Focus / Skip Scope:** ${cfg.focusSkip}`);
  }
  if (cfg.weakSpot) {
    headerLines.push(`- **Weak Spot / Custom Rule:** ${cfg.weakSpot}`);
  }
  sections.push(`### 1. Exam Scope\n${headerLines.join('\n')}`);

  // 2. Source Handling & Grounding
  const sourceLines = renderSourceBlock(cfg);
  sections.push(`### 2. Source Rules & Grounding\n${sourceLines.join('\n')}`);

  // 3. Ordered Deliverables
  const goalLines = cfg.goals.map((g, i) => renderGoalSection(g, i, cfg));
  sections.push(
    `### 3. Deliverables (Follow This Exact Order)\n${goalLines.join('\n')}`
  );

  // 4. Answer Style & Marks
  const styleLine = renderAnswerStyleBlock(cfg);
  if (styleLine) {
    sections.push(`### 4. Answer Format & Marking Depth\n${styleLine}`);
  }

  // 5. Timeline & Pacing
  const pacingLines = renderTimelineAndPacing(cfg);
  sections.push(`### 5. Timeline & Pacing\n${pacingLines.join('\n')}`);

  // 6. Guardrails (only include if any active)
  const guardrailLines = renderGuardrails(cfg);
  if (guardrailLines.length > 0) {
    sections.push(`### 6. Precision Guardrails\n${guardrailLines.join('\n')}`);
  }

  return sections.join('\n\n');
}

export function getPromptWordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}