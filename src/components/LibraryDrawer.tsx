'use client';

import { MAX_PINNED_PRESETS, MODE_META } from '@/lib/catalog';
import { createBackupJson, parseBackupJson } from '@/lib/storage';
import type {
  HistoryEntry,
  PresetConfig,
  PromptBuilderState,
} from '@/types/exam-prompt';
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Pin,
  PinOff,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type DrawerTab = 'presets' | 'history' | 'backup';

export interface LibraryDrawerProps {
  open: boolean;
  onClose: () => void;
  currentState: PromptBuilderState;
  savedPresets: PresetConfig[];
  history: HistoryEntry[];
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: PresetConfig) => void;
  onTogglePinPreset: (id: string) => void;
  onDeletePreset: (id: string) => void;
  onRestoreHistory: (entry: HistoryEntry) => void;
  onClearHistory: () => void;
  onImportBackup: (
    workspace: PromptBuilderState,
    presets: PresetConfig[],
    history: HistoryEntry[]
  ) => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

async function copyHistoryText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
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

export function LibraryDrawer({
  open,
  onClose,
  currentState,
  savedPresets,
  history,
  onSavePreset,
  onApplyPreset,
  onTogglePinPreset,
  onDeletePreset,
  onRestoreHistory,
  onClearHistory,
  onImportBackup,
}: LibraryDrawerProps) {
  const [activeTab, setActiveTab] = useState<DrawerTab>('presets');
  const [presetName, setPresetName] = useState('');
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [backupStatus, setBackupStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Reset transient notices when drawer closes
  useEffect(() => {
    if (!open) {
      setConfirmClearHistory(false);
      setBackupStatus(null);
    }
  }, [open]);

  if (!open) return null;

  const pinnedCount = savedPresets.filter((p) => p.pinned).length;

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  };

  const handleCopyHistoryItem = async (entry: HistoryEntry) => {
    const ok = await copyHistoryText(entry.prompt);
    if (ok) {
      setCopiedHistoryId(entry.id);
      window.setTimeout(() => {
        setCopiedHistoryId((curr) => (curr === entry.id ? null : curr));
      }, 1500);
    }
  };

  const handleExportJson = () => {
    const json = createBackupJson(currentState, savedPresets, history);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `examprompt-v2-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupStatus({
      type: 'success',
      message: 'Backup downloaded. Keep this JSON file to restore anytime.',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseBackupJson(text);
      if (!result.ok) {
        setBackupStatus({ type: 'error', message: result.error });
        return;
      }
      onImportBackup(
        result.data.workspace,
        result.data.savedPresets,
        result.data.history
      );
      setBackupStatus({
        type: 'success',
        message: `Restored ${result.data.savedPresets.length} presets and ${result.data.history.length} history items.`,
      });
    } catch {
      setBackupStatus({
        type: 'error',
        message: 'Failed to read the selected file.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-neutral-950/45 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Saved presets, history, and backup"
        className="flex h-full w-full max-w-md flex-col bg-neutral-50 shadow-xl"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">
              Library &amp; Backups
            </h2>
            <p className="text-[11px] text-neutral-500">
              100% local in your browser — no account required
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close library drawer"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Tab Switcher */}
        <div className="border-b border-neutral-200 bg-white px-4 py-2.5">
          <div className="grid grid-cols-3 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={[
                'min-h-[36px] rounded-lg text-xs font-semibold transition-colors',
                activeTab === 'presets'
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950',
              ].join(' ')}
            >
              Presets ({savedPresets.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={[
                'min-h-[36px] rounded-lg text-xs font-semibold transition-colors',
                activeTab === 'history'
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950',
              ].join(' ')}
            >
              History ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('backup')}
              className={[
                'min-h-[36px] rounded-lg text-xs font-semibold transition-colors',
                activeTab === 'backup'
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950',
              ].join(' ')}
            >
              Backup
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* TAB 1: SAVED PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSaveSubmit}
                className="rounded-2xl border border-neutral-200 bg-white p-3.5"
              >
                <label
                  htmlFor="new-preset-name"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Save Current Setup as Preset
                </label>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  Saves goals, sources, answer styles, timeline, guardrails, and
                  subject fields.
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    id="new-preset-name"
                    type="text"
                    maxLength={40}
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="e.g., ESE 80% Electrical Prep"
                    className="min-h-[44px] flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!presetName.trim()}
                    className="min-h-[44px] shrink-0 rounded-xl bg-neutral-950 px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
                  >
                    Save
                  </button>
                </div>
              </form>

              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Your Saved Presets
                </span>
                <span className="text-[11px] text-neutral-500">
                  {pinnedCount}/{MAX_PINNED_PRESETS} pinned to top bar
                </span>
              </div>

              {savedPresets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-6 text-center">
                  <Bookmark className="mx-auto h-5 w-5 text-neutral-400" />
                  <p className="mt-2 text-xs font-medium text-neutral-700">
                    No custom presets saved yet
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Save your recurring subject setup above and pin up to 2 to
                    the top bar.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savedPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className="rounded-2xl border border-neutral-200 bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-neutral-900">
                              {preset.name}
                            </span>
                            {preset.pinned && (
                              <span className="shrink-0 rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                                Pinned
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-neutral-500">
                            {preset.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyPreset(preset)}
                          className="min-h-[36px] flex-1 rounded-xl bg-neutral-950 px-3 text-xs font-semibold text-white hover:bg-neutral-800"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => onTogglePinPreset(preset.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-neutral-400"
                        >
                          {preset.pinned ? (
                            <>
                              <PinOff className="h-3.5 w-3.5" />
                              <span>Unpin</span>
                            </>
                          ) : (
                            <>
                              <Pin className="h-3.5 w-3.5" />
                              <span>Pin</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePreset(preset.id)}
                          aria-label={`Delete preset ${preset.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-500 hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: RECENT HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Last 10 Copied Prompts
                </span>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmClearHistory) {
                        onClearHistory();
                        setConfirmClearHistory(false);
                      } else {
                        setConfirmClearHistory(true);
                      }
                    }}
                    className={[
                      'rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors',
                      confirmClearHistory
                        ? 'bg-red-600 text-white'
                        : 'text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900',
                    ].join(' ')}
                  >
                    {confirmClearHistory ? 'Tap again to clear' : 'Clear all'}
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-6 text-center">
                  <Clock className="mx-auto h-5 w-5 text-neutral-400" />
                  <p className="mt-2 text-xs font-medium text-neutral-700">
                    No copied prompts yet
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Every prompt you copy is logged here automatically so you
                    can reuse or restore it later.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {history.map((entry) => {
                    const isCopied = copiedHistoryId === entry.id;
                    return (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-neutral-200 bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-neutral-900">
                            {entry.summary}
                          </span>
                          <span className="shrink-0 text-[11px] text-neutral-400">
                            {formatRelativeTime(entry.createdAt)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">
                            {MODE_META[entry.mode].label}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 font-mono text-[11px] leading-relaxed text-neutral-500">
                          {entry.prompt}
                        </p>

                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyHistoryItem(entry)}
                            className={[
                              'inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors',
                              isCopied
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400',
                            ].join(' ')}
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy Text</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onRestoreHistory(entry)}
                            className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-neutral-950 text-xs font-semibold text-white hover:bg-neutral-800"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Restore Setup</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: JSON BACKUP EXPORT / IMPORT */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-4">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Export Backup (.json)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  Downloads your active workspace, all {savedPresets.length}{' '}
                  saved presets, and {history.length} recent history entries to
                  transfer between phone and laptop.
                </p>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="mt-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-4 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  <Download className="h-4 w-4" />
                  <span>Download JSON Backup</span>
                </button>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-4">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Import Backup (.json)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                  Restores a previously exported ExamPrompt v2 JSON file and
                  replaces your current local presets and workspace.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-semibold text-neutral-800 hover:border-neutral-900"
                >
                  <Upload className="h-4 w-4" />
                  <span>Choose Backup JSON File</span>
                </button>
              </div>

              {backupStatus && (
                <div
                  className={[
                    'flex items-start gap-2 rounded-xl border p-3 text-xs',
                    backupStatus.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-amber-200 bg-amber-50 text-amber-950',
                  ].join(' ')}
                >
                  {backupStatus.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  )}
                  <p className="leading-snug">{backupStatus.message}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}