'use client';

import { BuilderSections } from '@/components/BuilderSections';
import { LibraryDrawer } from '@/components/LibraryDrawer';
import { PromptPreviewPanel } from '@/components/PromptPreviewPanel';
import {
  BUILT_IN_PRESETS,
  DEFAULT_STATE,
  GOAL_OPTIONS,
  MODE_META,
} from '@/lib/catalog';
import {
  applyHealthFix,
  buildPrompt,
  computeModelTier,
  detectHealthWarnings,
  getAttachmentHint,
  toggleAnswerStyleInState,
  toggleGoalInState,
  toggleSourceInState,
} from '@/lib/engine';
import {
  appendHistoryEntry,
  clearHistoryStorage,
  loadHistory,
  loadSavedPresets,
  loadWorkspaceState,
  saveHistory,
  saveUserPresets,
  saveWorkspaceState,
  togglePresetPin,
} from '@/lib/storage';
import type {
  AnswerStyleId,
  BuilderMode,
  ConflictStrategy,
  CurrentLevelId,
  GoalId,
  GroundingMode,
  GuardrailKey,
  HealthFixId,
  HistoryEntry,
  OutputPacingId,
  PresetConfig,
  PromptBuilderState,
  SourceId,
  TimelineId,
} from '@/types/exam-prompt';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  Eye,
  Pin,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const MODES: BuilderMode[] = ['quick', 'standard', 'full'];

async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function ExamPromptBuilder() {
  const [state, setState] = useState<PromptBuilderState>(DEFAULT_STATE);
  const [savedPresets, setSavedPresets] = useState<PresetConfig[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Manual edit protection
  const [isManuallyEdited, setIsManuallyEdited] = useState(false);
  const [manualPrompt, setManualPrompt] = useState('');

  // UI overlays & feedback
  const [copied, setCopied] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    setState(loadWorkspaceState());
    setSavedPresets(loadSavedPresets());
    setHistory(loadHistory());
    setHydrated(true);
  }, []);

  // Persist workspace changes
  useEffect(() => {
    if (!hydrated) return;
    saveWorkspaceState(state);
  }, [state, hydrated]);

  // Derived engine outputs
  const compiledPrompt = useMemo(() => buildPrompt(state), [state]);
  const modelTier = useMemo(() => computeModelTier(state), [state]);
  const warnings = useMemo(() => detectHealthWarnings(state), [state]);
  const attachmentHint = useMemo(
    () => getAttachmentHint(state.sources),
    [state.sources]
  );

  const displayPrompt = isManuallyEdited ? manualPrompt : compiledPrompt;
  const hasUnsyncedAutoChanges =
    isManuallyEdited && manualPrompt !== compiledPrompt;

  const pinnedUserPresets = useMemo(
    () => savedPresets.filter((p) => p.pinned).slice(0, 2),
    [savedPresets]
  );

  const activeCount = useMemo(() => {
    const base = state.goals.length + state.sources.length;
    if (state.mode === 'quick') return base;
    const guardrailsOn = Object.values(state.guardrails).filter(Boolean).length;
    return base + state.answerStyles.length + guardrailsOn;
  }, [state]);

  // Handlers
  const handleModeChange = (mode: BuilderMode) => {
    setState((prev) => ({ ...prev, mode }));
  };

  const handleToggleGoal = (id: GoalId) => {
    setState((prev) => toggleGoalInState(prev, id));
  };

  const handleToggleSource = (id: SourceId) => {
    setState((prev) => toggleSourceInState(prev, id));
  };

  const handleToggleAnswerStyle = (id: AnswerStyleId) => {
    setState((prev) => toggleAnswerStyleInState(prev, id));
  };

  const handleSetTimeline = (timeline: TimelineId) => {
    setState((prev) => ({ ...prev, timeline }));
  };

  const handleSetCurrentLevel = (currentLevel: CurrentLevelId) => {
    setState((prev) => ({ ...prev, currentLevel }));
  };

  const handleSetOutputPacing = (outputPacing: OutputPacingId) => {
    setState((prev) => ({ ...prev, outputPacing }));
  };

  const handleSetGrounding = (grounding: GroundingMode) => {
    setState((prev) => ({ ...prev, grounding }));
  };

  const handleSetConflictStrategy = (conflictStrategy: ConflictStrategy) => {
    setState((prev) => ({ ...prev, conflictStrategy }));
  };

  const handleToggleGuardrail = (key: GuardrailKey) => {
    setState((prev) => ({
      ...prev,
      guardrails: {
        ...prev.guardrails,
        [key]: !prev.guardrails[key],
      },
    }));
  };

  const handleUpdateField = (
    field: 'subject' | 'focusSkip' | 'weakSpot',
    value: string
  ) => {
    setState((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyHealthFix = (fixId: HealthFixId) => {
    setState((prev) => applyHealthFix(prev, fixId));
  };

  const handleApplyPreset = (preset: PresetConfig) => {
    setState((prev) => ({
      ...prev,
      ...preset.patch,
      guardrails: {
        ...prev.guardrails,
        ...(preset.patch.guardrails ?? {}),
      },
    }));
    setIsManuallyEdited(false);
    setManualPrompt('');
  };

  const handleResetAll = () => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      mode: prev.mode,
    }));
    setIsManuallyEdited(false);
    setManualPrompt('');
  };

  const recordCopyToHistory = (promptText: string) => {
    const goalNames = state.goals
      .slice(0, 2)
      .map((id) => GOAL_OPTIONS.find((g) => g.id === id)?.title ?? id)
      .join(' + ');
    const summary = state.subject.trim()
      ? `${state.subject.trim()} · ${goalNames}`
      : goalNames;

    setHistory((prev) =>
      appendHistoryEntry(prev, {
        summary,
        mode: state.mode,
        prompt: promptText,
        stateSnapshot: state,
      })
    );
  };

  const handleCopyPrompt = async () => {
    const ok = await copyTextReliable(displayPrompt);
    if (ok) {
      recordCopyToHistory(displayPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleCopyAndOpen = async (url: string) => {
    await handleCopyPrompt();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Preset & History callbacks for Phase 3 LibraryDrawer
  const handleSavePreset = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const patch: PresetConfig['patch'] = {
      goals: state.goals,
      sources: state.sources,
      answerStyles: state.answerStyles,
      timeline: state.timeline,
      currentLevel: state.currentLevel,
      outputPacing: state.outputPacing,
      grounding: state.grounding,
      conflictStrategy: state.conflictStrategy,
      guardrails: { ...state.guardrails },
      subject: state.subject,
      focusSkip: state.focusSkip,
      weakSpot: state.weakSpot,
    };
    const goalTitles = state.goals
      .slice(0, 2)
      .map((id) => GOAL_OPTIONS.find((g) => g.id === id)?.title ?? id)
      .join(' + ');

    const newPreset: PresetConfig = {
      id: `user_${Date.now()}`,
      name: trimmed,
      subtitle: goalTitles,
      pinned: false,
      createdAt: Date.now(),
      patch,
    };
    const next = [newPreset, ...savedPresets];
    setSavedPresets(next);
    saveUserPresets(next);
  };

  const handleTogglePinPreset = (id: string) => {
    const next = togglePresetPin(savedPresets, id);
    setSavedPresets(next);
    saveUserPresets(next);
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter((p) => p.id !== id);
    setSavedPresets(next);
    saveUserPresets(next);
  };

  const handleRestoreHistory = (entry: HistoryEntry) => {
    setState(entry.stateSnapshot);
    setIsManuallyEdited(false);
    setManualPrompt('');
    setLibraryOpen(false);
  };

  const handleClearHistory = () => {
    clearHistoryStorage();
    setHistory([]);
  };

  const handleImportBackup = (
    workspace: PromptBuilderState,
    presets: PresetConfig[],
    importedHistory: HistoryEntry[]
  ) => {
    setState(workspace);
    setSavedPresets(presets);
    saveUserPresets(presets);
    setHistory(importedHistory);
    saveHistory(importedHistory);
    setIsManuallyEdited(false);
    setManualPrompt('');
  };

  const isNoFile = state.sources.includes('no_file');

  return (
    <div className="min-h-screen pb-28 lg:pb-12">
      {/* Top Identity Header */}
      <header className="border-b border-neutral-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
              ExamPrompt
            </h1>
            <p className="truncate text-xs text-neutral-500">
              Build exam-ready study prompts in seconds.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLibraryOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Saved</span>
              {savedPresets.length > 0 && (
                <span className="rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">
                  {savedPresets.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              title="Reset selections"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-400 hover:text-neutral-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sticky 3-Mode Switcher (Level 1) */}
      <div className="sticky top-0 z-30 border-b border-neutral-200/80 bg-neutral-50/95 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Builder complexity mode"
              className="grid w-full grid-cols-3 rounded-xl border border-neutral-200 bg-white p-1 sm:w-auto sm:min-w-[330px]"
            >
              {MODES.map((m) => {
                const active = state.mode === m;
                return (
                  <button
                    key={m}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => handleModeChange(m)}
                    className={[
                      'min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-all',
                      active
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-600 hover:text-neutral-950',
                    ].join(' ')}
                  >
                    {MODE_META[m].label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-neutral-500">
              {MODE_META[state.mode].subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        {/* 1-Tap Presets Bar (Horizontal rail on mobile, wrap on desktop) */}
        <section aria-label="Quick presets" className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              1-Tap Presets
            </span>
          </div>

          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {BUILT_IN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="flex shrink-0 flex-col rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-left transition-colors hover:border-neutral-900 active:scale-[0.98]"
              >
                <span className="text-xs font-semibold text-neutral-900">
                  {preset.name}
                </span>
                <span className="text-[11px] text-neutral-500">
                  {preset.subtitle}
                </span>
              </button>
            ))}

            {pinnedUserPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className="flex shrink-0 flex-col rounded-xl border border-neutral-300 bg-neutral-100/80 px-3.5 py-2 text-left transition-colors hover:border-neutral-900 active:scale-[0.98]"
              >
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-900">
                  <Pin className="h-3 w-3 text-neutral-500" />
                  {preset.name}
                </span>
                <span className="text-[11px] text-neutral-500">
                  {preset.subtitle}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Desktop 58% / 42% Split; Mobile Single Column */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <BuilderSections
              state={state}
              onToggleGoal={handleToggleGoal}
              onToggleSource={handleToggleSource}
              onToggleAnswerStyle={handleToggleAnswerStyle}
              onSetTimeline={handleSetTimeline}
              onSetCurrentLevel={handleSetCurrentLevel}
              onSetOutputPacing={handleSetOutputPacing}
              onSetGrounding={handleSetGrounding}
              onSetConflictStrategy={handleSetConflictStrategy}
              onToggleGuardrail={handleToggleGuardrail}
              onUpdateField={handleUpdateField}
            />
          </div>

          {/* Desktop Sticky Right Panel */}
          <aside className="hidden lg:sticky lg:top-[84px] lg:col-span-5 lg:block">
            <PromptPreviewPanel
              mode={state.mode}
              isNoFile={isNoFile}
              displayPrompt={displayPrompt}
              isManuallyEdited={isManuallyEdited}
              hasUnsyncedAutoChanges={hasUnsyncedAutoChanges}
              modelTier={modelTier}
              warnings={warnings}
              attachmentHint={attachmentHint}
              copied={copied}
              onManualEdit={(val) => {
                setIsManuallyEdited(true);
                setManualPrompt(val);
              }}
              onResetManualEdit={() => {
                setIsManuallyEdited(false);
                setManualPrompt('');
              }}
              onApplyHealthFix={handleApplyHealthFix}
              onCopyPrompt={handleCopyPrompt}
              onCopyAndOpen={handleCopyAndOpen}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900">
              <span>Tier {modelTier.tier}</span>
              <span className="text-neutral-300">·</span>
              <span className="font-normal text-neutral-500">
                {activeCount} active
              </span>
              {warnings.length > 0 && (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              )}
            </div>
            <p className="truncate text-[11px] text-neutral-500">
              {modelTier.reason}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-800 active:scale-[0.98]"
            >
              <Eye className="h-4 w-4" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className={[
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-colors active:scale-[0.98]',
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-neutral-950 text-white',
              ].join(' ')}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.5]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Prompt</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Preview Bottom Sheet */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-neutral-950/50 backdrop-blur-[1px] lg:hidden">
          <div className="flex max-h-[90vh] flex-col rounded-t-2xl bg-neutral-50">
            <div className="flex items-center justify-between rounded-t-2xl border-b border-neutral-200 bg-white px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold text-neutral-950">
                  Prompt Preview &amp; Launch
                </h2>
                <p className="text-[11px] text-neutral-500">
                  Tap text to tweak before copying
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                aria-label="Close preview"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 pb-8">
              <PromptPreviewPanel
                mode={state.mode}
                isNoFile={isNoFile}
                displayPrompt={displayPrompt}
                isManuallyEdited={isManuallyEdited}
                hasUnsyncedAutoChanges={hasUnsyncedAutoChanges}
                modelTier={modelTier}
                warnings={warnings}
                attachmentHint={attachmentHint}
                copied={copied}
                onManualEdit={(val) => {
                  setIsManuallyEdited(true);
                  setManualPrompt(val);
                }}
                onResetManualEdit={() => {
                  setIsManuallyEdited(false);
                  setManualPrompt('');
                }}
                onApplyHealthFix={handleApplyHealthFix}
                onCopyPrompt={handleCopyPrompt}
                onCopyAndOpen={handleCopyAndOpen}
              />
            </div>
          </div>
        </div>
      )}

      {/* Saved Presets & History Drawer */}
      <LibraryDrawer
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        currentState={state}
        savedPresets={savedPresets}
        history={history}
        onSavePreset={handleSavePreset}
        onApplyPreset={(preset) => {
          handleApplyPreset(preset);
          setLibraryOpen(false);
        }}
        onTogglePinPreset={handleTogglePinPreset}
        onDeletePreset={handleDeletePreset}
        onRestoreHistory={handleRestoreHistory}
        onClearHistory={handleClearHistory}
        onImportBackup={handleImportBackup}
      />
    </div>
  );
}