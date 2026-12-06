'use client';

import {
  ANSWER_STYLE_OPTIONS,
  CURRENT_LEVEL_OPTIONS,
  GOAL_OPTIONS,
  GROUNDING_OPTIONS,
  GUARDRAIL_OPTIONS,
  MAX_GOALS,
  OUTPUT_PACING_OPTIONS,
  SOURCE_OPTIONS,
  TIMELINE_OPTIONS,
} from '@/lib/catalog';
import { getAutoRolePriority } from '@/lib/engine';
import type {
  AnswerStyleId,
  ConflictStrategy,
  CurrentLevelId,
  GoalId,
  GroundingMode,
  GuardrailKey,
  OutputPacingId,
  PromptBuilderState,
  SourceId,
  TimelineId,
} from '@/types/exam-prompt';
import { ArrowRight, Check, Lock } from 'lucide-react';

interface BuilderSectionsProps {
  state: PromptBuilderState;
  onToggleGoal: (id: GoalId) => void;
  onToggleSource: (id: SourceId) => void;
  onToggleAnswerStyle: (id: AnswerStyleId) => void;
  onSetTimeline: (id: TimelineId) => void;
  onSetCurrentLevel: (id: CurrentLevelId) => void;
  onSetOutputPacing: (id: OutputPacingId) => void;
  onSetGrounding: (mode: GroundingMode) => void;
  onSetConflictStrategy: (strategy: ConflictStrategy) => void;
  onToggleGuardrail: (key: GuardrailKey) => void;
  onUpdateField: (field: 'subject' | 'focusSkip' | 'weakSpot', value: string) => void;
}

const SOURCE_GROUPS: { tier: 1 | 2 | 3 | 0; label: string }[] = [
  { tier: 1, label: 'Scope & Weightage Filters' },
  { tier: 2, label: 'Core Theory' },
  { tier: 3, label: 'Exam Edge & Practice' },
  { tier: 0, label: 'Standalone' },
];

export function BuilderSections({
  state,
  onToggleGoal,
  onToggleSource,
  onToggleAnswerStyle,
  onSetTimeline,
  onSetCurrentLevel,
  onSetOutputPacing,
  onSetGrounding,
  onSetConflictStrategy,
  onToggleGuardrail,
  onUpdateField,
}: BuilderSectionsProps) {
  const { mode } = state;
  const isQuick = mode === 'quick';
  const isStandard = mode === 'standard';
  const isFull = mode === 'full';
  const isNoFile = state.sources.includes('no_file');

  const visibleGoals = isQuick
    ? GOAL_OPTIONS.filter((g) => g.quickVisible)
    : GOAL_OPTIONS;

  const visibleGuardrails = isFull
    ? GUARDRAIL_OPTIONS
    : GUARDRAIL_OPTIONS.filter((g) => g.standardVisible);

  const autoRoles = getAutoRolePriority(state.sources);
  const showQuickNoFileSubject = isQuick && isNoFile;

  return (
    <div className="space-y-7">
      {/* STEP 01 — STUDY GOALS (LEVEL 2: HIGH WEIGHT) */}
      <section aria-labelledby="step-01-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              01 · Study Goals
            </p>
            <h2
              id="step-01-heading"
              className="text-sm font-semibold text-neutral-900"
            >
              What do you need back?
            </h2>
          </div>
          <span className="text-xs text-neutral-500">
            {state.goals.length}/{MAX_GOALS} ordered
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {visibleGoals.map((goal) => {
            const orderIndex = state.goals.indexOf(goal.id);
            const selected = orderIndex !== -1;
            const limitReached = !selected && state.goals.length >= MAX_GOALS;

            return (
              <button
                key={goal.id}
                type="button"
                disabled={limitReached}
                onClick={() => onToggleGoal(goal.id)}
                className={[
                  'group relative flex min-h-[76px] flex-col justify-between rounded-xl border p-3.5 text-left transition-all',
                  selected
                    ? 'border-neutral-950 bg-neutral-950 text-white ring-1 ring-neutral-950'
                    : limitReached
                      ? 'cursor-not-allowed border-neutral-200 bg-neutral-100/70 text-neutral-400'
                      : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-400 active:scale-[0.99]',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold leading-snug">
                    {goal.title}
                  </span>
                  <span
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                      selected
                        ? 'bg-white text-neutral-950'
                        : 'border border-neutral-300 bg-neutral-50 text-neutral-400',
                    ].join(' ')}
                  >
                    {selected ? orderIndex + 1 : ''}
                  </span>
                </div>
                <p
                  className={[
                    'mt-1.5 text-xs leading-relaxed',
                    selected ? 'text-neutral-300' : 'text-neutral-500',
                  ].join(' ')}
                >
                  {goal.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* STEP 02 — SOURCE MATERIALS (LEVEL 2: HIGH WEIGHT) */}
      <section aria-labelledby="step-02-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              02 · Source Materials
            </p>
            <h2
              id="step-02-heading"
              className="text-sm font-semibold text-neutral-900"
            >
              What files are you attaching?
            </h2>
          </div>
          <span className="text-xs text-neutral-500">Multi-select</span>
        </div>

        <div className="space-y-3">
          {SOURCE_GROUPS.map((group) => {
            const items = SOURCE_OPTIONS.filter((s) => s.tier === group.tier);
            return (
              <div key={group.tier} className="space-y-1.5">
                <p className="text-[11px] font-medium text-neutral-500">
                  {group.label}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((source) => {
                    const selected = state.sources.includes(source.id);
                    return (
                      <button
                        key={source.id}
                        type="button"
                        onClick={() => onToggleSource(source.id)}
                        className={[
                          'flex min-h-[58px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                          selected
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-400 active:scale-[0.99]',
                        ].join(' ')}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold leading-tight">
                            {source.title}
                          </div>
                          <div
                            className={[
                              'mt-0.5 truncate text-xs',
                              selected ? 'text-neutral-300' : 'text-neutral-500',
                            ].join(' ')}
                          >
                            {source.description}
                          </div>
                        </div>
                        <span
                          className={[
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                            selected
                              ? 'border-white bg-white text-neutral-950'
                              : 'border-neutral-300 bg-neutral-50 text-transparent',
                          ].join(' ')}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Auto-Role Priority Strip (Standard & Full when 2+ file sources active) */}
        {!isQuick && autoRoles.length >= 2 && (
          <div className="rounded-xl border border-neutral-200 bg-neutral-100/70 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-600">
              <span className="font-semibold text-neutral-800">
                Auto-Priority:
              </span>
              {autoRoles.map((item, idx) => (
                <span
                  key={item.sourceId}
                  className="inline-flex items-center gap-1"
                >
                  <span className="rounded-md bg-white px-2 py-0.5 font-medium text-neutral-800 ring-1 ring-neutral-200">
                    {item.shortLabel}{' '}
                    <span className="text-neutral-500">({item.roleTag})</span>
                  </span>
                  {idx < autoRoles.length - 1 && (
                    <ArrowRight className="h-3 w-3 text-neutral-400" />
                  )}
                </span>
              ))}
            </div>

            {/* 1-Tap Conflict Toggle (Full Control only) */}
            {isFull && (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 pt-2.5">
                <span className="text-xs font-medium text-neutral-600">
                  If sources conflict:
                </span>
                <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => onSetConflictStrategy('flag_conflicts')}
                    className={[
                      'min-h-[32px] rounded-md px-2.5 text-xs font-medium transition-colors',
                      state.conflictStrategy === 'flag_conflicts'
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:text-neutral-900',
                    ].join(' ')}
                  >
                    Flag conflicts
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetConflictStrategy('trust_my_notes')}
                    className={[
                      'min-h-[32px] rounded-md px-2.5 text-xs font-medium transition-colors',
                      state.conflictStrategy === 'trust_my_notes'
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:text-neutral-900',
                    ].join(' ')}
                  >
                    Trust my notes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Mode Smart Edge Case: No File auto-exposes Subject input */}
        {showQuickNoFileSubject && (
          <div className="rounded-xl border border-neutral-300 bg-white p-3.5">
            <label
              htmlFor="quick-subject-input"
              className="block text-xs font-semibold text-neutral-800"
            >
              Subject / Topic (Required for Topic-Only mode)
            </label>
            <input
              id="quick-subject-input"
              type="text"
              value={state.subject}
              onChange={(e) => onUpdateField('subject', e.target.value)}
              placeholder="e.g., Power System Protection — Differential Relays"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
          </div>
        )}
      </section>

      {/* STEP 03 — ANSWER STYLE & MARKS (LEVEL 3: COMPACT CHIPS) */}
      {!isQuick && (
        <section aria-labelledby="step-03-heading" className="space-y-2.5 border-t border-neutral-200/80 pt-6">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                03 · Answer Style &amp; Marks
              </p>
              <h2
                id="step-03-heading"
                className="text-sm font-semibold text-neutral-900"
              >
                How are marks awarded?
              </h2>
            </div>
            <span className="text-xs text-neutral-500">
              {state.answerStyles.length >= 2
                ? 'Mixed-paper auto-mapping'
                : 'Pick 1 or mix'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {ANSWER_STYLE_OPTIONS.map((style) => {
              const selected = state.answerStyles.includes(style.id);
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onToggleAnswerStyle(style.id)}
                  className={[
                    'inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                    selected
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400',
                  ].join(' ')}
                >
                  <span>{style.label}</span>
                  <span
                    className={[
                      'text-[10px] font-semibold',
                      selected ? 'text-neutral-300' : 'text-neutral-400',
                    ].join(' ')}
                  >
                    {style.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 04 — TIMELINE, LEVEL & PACING (LEVEL 3) */}
      {!isQuick && (
        <section aria-labelledby="step-04-heading" className="space-y-3.5 border-t border-neutral-200/80 pt-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              04 · Timeline {isFull ? '& Pacing' : ''}
            </p>
            <h2
              id="step-04-heading"
              className="text-sm font-semibold text-neutral-900"
            >
              How much time is left?
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TIMELINE_OPTIONS.map((item) => {
              const selected = state.timeline === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSetTimeline(item.id)}
                  className={[
                    'flex min-h-[54px] flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors',
                    selected
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400',
                  ].join(' ')}
                >
                  <span className="text-xs font-semibold leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={[
                      'mt-0.5 text-[11px]',
                      selected ? 'text-neutral-300' : 'text-neutral-500',
                    ].join(' ')}
                  >
                    {item.shortMeta}
                  </span>
                </button>
              );
            })}
          </div>

          {isFull && (
            <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-neutral-600">
                  Current Mastery Level
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CURRENT_LEVEL_OPTIONS.map((lvl) => {
                    const selected = state.currentLevel === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onSetCurrentLevel(lvl.id)}
                        className={[
                          'min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors',
                          selected
                            ? 'border-neutral-900 bg-neutral-900 text-white'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400',
                        ].join(' ')}
                      >
                        {lvl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-neutral-600">
                  Output Pacing
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {OUTPUT_PACING_OPTIONS.map((opt) => {
                    const selected = state.outputPacing === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.hint}
                        onClick={() => onSetOutputPacing(opt.id)}
                        className={[
                          'min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors',
                          selected
                            ? 'border-neutral-900 bg-neutral-900 text-white'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400',
                        ].join(' ')}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* STEP 05 — PRECISION GUARDRAILS (LEVEL 3) */}
      {!isQuick && (
        <section aria-labelledby="step-05-heading" className="space-y-3.5 border-t border-neutral-200/80 pt-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              05 · Precision Guardrails
            </p>
            <h2
              id="step-05-heading"
              className="text-sm font-semibold text-neutral-900"
            >
              Strictness &amp; output rules
            </h2>
          </div>

          {/* Grounding Control */}
          {!isNoFile && (
            <div className="space-y-1.5">
              {isFull ? (
                <>
                  <p className="text-xs font-medium text-neutral-600">
                    Source Grounding
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {GROUNDING_OPTIONS.map((opt) => {
                      const selected = state.grounding === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSetGrounding(opt.id)}
                          className={[
                            'flex min-h-[48px] flex-col justify-center rounded-xl border px-3 py-2 text-left transition-colors',
                            selected
                              ? 'border-neutral-900 bg-neutral-900 text-white'
                              : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400',
                          ].join(' ')}
                        >
                          <span className="text-xs font-semibold">
                            {opt.label}
                          </span>
                          <span
                            className={[
                              'text-[11px]',
                              selected ? 'text-neutral-300' : 'text-neutral-500',
                            ].join(' ')}
                          >
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                isStandard && (
                  <button
                    type="button"
                    onClick={() =>
                      onSetGrounding(
                        state.grounding === 'open' ? 'strict' : 'open'
                      )
                    }
                    className={[
                      'inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors',
                      state.grounding !== 'open'
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400',
                    ].join(' ')}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Strict File Only (Zero Outside Info)</span>
                  </button>
                )
              )}
            </div>
          )}

          {/* Guardrail Toggle Chips */}
          <div className="flex flex-wrap gap-2">
            {visibleGuardrails.map((item) => {
              const active = state.guardrails[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onToggleGuardrail(item.key)}
                  className={[
                    'inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400',
                  ].join(' ')}
                >
                  <Check
                    className={[
                      'h-3.5 w-3.5',
                      active ? 'opacity-100' : 'opacity-25',
                    ].join(' ')}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* STEP 06 — SUBJECT, SCOPE & WEAK SPOT (LEVEL 3) */}
      {!isQuick && (
        <section aria-labelledby="step-06-heading" className="space-y-3 border-t border-neutral-200/80 pt-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              06 · Subject, Scope {isFull ? '& Weak Spot' : ''}
            </p>
            <h2
              id="step-06-heading"
              className="text-sm font-semibold text-neutral-900"
            >
              Optional targeting (doubles precision)
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-subject"
                className="block text-xs font-medium text-neutral-600"
              >
                Subject / Topic
              </label>
              <input
                id="field-subject"
                type="text"
                value={state.subject}
                onChange={(e) => onUpdateField('subject', e.target.value)}
                placeholder="e.g., Power System Protection — Module 4"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="field-focus-skip"
                className="block text-xs font-medium text-neutral-600"
              >
                Focus Only On / Skip
              </label>
              <input
                id="field-focus-skip"
                type="text"
                value={state.focusSkip}
                onChange={(e) => onUpdateField('focusSkip', e.target.value)}
                placeholder="e.g., Focus ESE 80% · Skip MSE Module 1–2"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          {isFull && (
            <div>
              <label
                htmlFor="field-weak-spot"
                className="block text-xs font-medium text-neutral-600"
              >
                Weak Spot / Custom Rule
              </label>
              <input
                id="field-weak-spot"
                type="text"
                value={state.weakSpot}
                onChange={(e) => onUpdateField('weakSpot', e.target.value)}
                placeholder="e.g., I mix up REF vs Earth Fault; include numericals wherever possible"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}