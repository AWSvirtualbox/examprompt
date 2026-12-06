'use client';

import { AI_LAUNCHERS } from '@/lib/catalog';
import { getPromptWordCount } from '@/lib/engine';
import type {
  BuilderMode,
  HealthFixId,
  HealthWarning,
  ModelTierRecommendation,
} from '@/types/exam-prompt';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface PromptPreviewPanelProps {
  mode: BuilderMode;
  isNoFile: boolean;
  displayPrompt: string;
  isManuallyEdited: boolean;
  hasUnsyncedAutoChanges: boolean;
  modelTier: ModelTierRecommendation;
  warnings: HealthWarning[];
  attachmentHint: string;
  copied: boolean;
  onManualEdit: (value: string) => void;
  onResetManualEdit: () => void;
  onApplyHealthFix: (fixId: HealthFixId) => void;
  onCopyPrompt: () => void;
  onCopyAndOpen: (url: string) => void;
}

export function PromptPreviewPanel({
  mode,
  isNoFile,
  displayPrompt,
  isManuallyEdited,
  hasUnsyncedAutoChanges,
  modelTier,
  warnings,
  attachmentHint,
  copied,
  onManualEdit,
  onResetManualEdit,
  onApplyHealthFix,
  onCopyPrompt,
  onCopyAndOpen,
}: PromptPreviewPanelProps) {
  const wordCount = getPromptWordCount(displayPrompt);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Conflict / Health Warnings (Amber only when needed) */}
      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((warning) => (
            <div
              key={warning.id}
              className="rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-950"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="flex-1 space-y-2">
                  <p className="font-medium leading-snug">{warning.message}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApplyHealthFix(warning.primaryFix.id)}
                      className="min-h-[32px] rounded-lg bg-amber-950 px-2.5 text-[11px] font-semibold text-white hover:bg-amber-900"
                    >
                      {warning.primaryFix.label}
                    </button>
                    {warning.secondaryFix && (
                      <button
                        type="button"
                        onClick={() =>
                          onApplyHealthFix(warning.secondaryFix!.id)
                        }
                        className="min-h-[32px] rounded-lg border border-amber-300 bg-white px-2.5 text-[11px] font-medium text-amber-900 hover:bg-amber-100/70"
                      >
                        {warning.secondaryFix.label}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Editable Prompt Card */}
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-neutral-50/70 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              Compiled Prompt
            </span>
            <span className="text-[11px] text-neutral-400">
              · {wordCount} words
            </span>
          </div>

          {isManuallyEdited && (
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                Edited manually
              </span>
              <button
                type="button"
                onClick={onResetManualEdit}
                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-700 hover:border-neutral-400"
              >
                <RotateCcw className="h-3 w-3" />
                {hasUnsyncedAutoChanges ? 'Sync latest' : 'Reset to auto'}
              </button>
            </div>
          )}
        </div>

        <textarea
          value={displayPrompt}
          onChange={(e) => onManualEdit(e.target.value)}
          spellCheck={false}
          aria-label="Compiled study prompt"
          className="h-[260px] w-full resize-y bg-white p-3.5 font-mono text-[12.5px] leading-relaxed text-neutral-800 focus:outline-none lg:h-[310px]"
        />
      </div>

      {/* Level 4 Quiet Intelligence: Model Tier Pill */}
      <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
          <span>Suggested: {modelTier.label}</span>
          <span className="font-normal text-neutral-500">
            · {modelTier.reason}
          </span>
        </div>
        <p className="mt-0.5 pl-5 text-[11px] text-neutral-500">
          {modelTier.models}
        </p>
      </div>

      {/* Quick Mode Auto-Guardrails Trust Badge */}
      {mode === 'quick' && (
        <div className="flex items-center gap-1.5 px-1 text-[11px] text-neutral-500">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
          <span>
            {isNoFile
              ? 'Auto-active: Zero fluff · Structured exam format · 80/20 triage'
              : 'Auto-active: Strict source grounding · Zero fluff · Auto multi-source priority'}
          </span>
        </div>
      )}

      {/* Dynamic Attachment Hint */}
      <p className="px-1 text-xs text-neutral-600">{attachmentHint}</p>

      {/* Level 1 Primary Action: Copy Prompt */}
      <button
        type="button"
        onClick={onCopyPrompt}
        className={[
          'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all active:scale-[0.99]',
          copied
            ? 'bg-emerald-600 text-white'
            : 'bg-neutral-950 text-white hover:bg-neutral-800',
        ].join(' ')}
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 stroke-[2.5]" />
            <span>Copied to Clipboard!</span>
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            <span>Copy Prompt</span>
          </>
        )}
      </button>

      {/* Compact Copy & Open In Launchers */}
      <div className="space-y-1.5">
        <p className="px-1 text-[11px] font-medium text-neutral-500">
          Copy &amp; open in:
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {AI_LAUNCHERS.map((launcher) => (
            <button
              key={launcher.id}
              type="button"
              onClick={() => onCopyAndOpen(launcher.url)}
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-400 hover:text-neutral-950"
            >
              <span className="truncate">{launcher.label}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-neutral-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}