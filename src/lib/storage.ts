import {
  DEFAULT_STATE,
  MAX_HISTORY_ITEMS,
  MAX_PINNED_PRESETS,
} from '@/lib/catalog';
import type {
  AppStoragePayload,
  HistoryEntry,
  PresetConfig,
  PromptBuilderState,
} from '@/types/exam-prompt';

const STORAGE_KEYS = {
  workspace: 'examprompt_v2_workspace',
  presets: 'examprompt_v2_presets',
  history: 'examprompt_v2_history',
} as const;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadWorkspaceState(): PromptBuilderState {
  if (!isBrowser()) return DEFAULT_STATE;
  const saved = safeParse<Partial<PromptBuilderState> | null>(
    window.localStorage.getItem(STORAGE_KEYS.workspace),
    null
  );
  if (!saved || typeof saved !== 'object') return DEFAULT_STATE;

  return {
    ...DEFAULT_STATE,
    ...saved,
    guardrails: {
      ...DEFAULT_STATE.guardrails,
      ...(saved.guardrails ?? {}),
    },
    goals:
      Array.isArray(saved.goals) && saved.goals.length > 0
        ? saved.goals
        : DEFAULT_STATE.goals,
    sources:
      Array.isArray(saved.sources) && saved.sources.length > 0
        ? saved.sources
        : DEFAULT_STATE.sources,
    answerStyles: Array.isArray(saved.answerStyles)
      ? saved.answerStyles
      : DEFAULT_STATE.answerStyles,
  };
}

export function saveWorkspaceState(state: PromptBuilderState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.workspace, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadSavedPresets(): PresetConfig[] {
  if (!isBrowser()) return [];
  const parsed = safeParse<PresetConfig[]>(
    window.localStorage.getItem(STORAGE_KEYS.presets),
    []
  );
  return Array.isArray(parsed) ? parsed : [];
}

export function saveUserPresets(presets: PresetConfig[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function togglePresetPin(
  presets: PresetConfig[],
  presetId: string
): PresetConfig[] {
  const target = presets.find((p) => p.id === presetId);
  if (!target) return presets;

  if (target.pinned) {
    return presets.map((p) => (p.id === presetId ? { ...p, pinned: false } : p));
  }

  // Enforce max 2 pinned presets by unpinning the oldest pinned one if full
  const pinnedIds = presets.filter((p) => p.pinned).map((p) => p.id);
  const idToUnpin =
    pinnedIds.length >= MAX_PINNED_PRESETS ? pinnedIds[0] : null;

  return presets.map((p) => {
    if (p.id === presetId) return { ...p, pinned: true };
    if (idToUnpin && p.id === idToUnpin) return { ...p, pinned: false };
    return p;
  });
}

export function loadHistory(): HistoryEntry[] {
  if (!isBrowser()) return [];
  const parsed = safeParse<HistoryEntry[]>(
    window.localStorage.getItem(STORAGE_KEYS.history),
    []
  );
  return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
}

export function saveHistory(entries: HistoryEntry[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.history,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

export function appendHistoryEntry(
  current: HistoryEntry[],
  entry: Omit<HistoryEntry, 'id' | 'createdAt'>
): HistoryEntry[] {
  // Avoid duplicate back-to-back copies of the exact same prompt text
  const deduped = current.filter((item) => item.prompt !== entry.prompt);
  const next: HistoryEntry[] = [
    {
      ...entry,
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    },
    ...deduped,
  ].slice(0, MAX_HISTORY_ITEMS);

  if (isBrowser()) {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors silently
    }
  }
  return next;
}

export function clearHistoryStorage(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEYS.history);
}

export function createBackupJson(
  workspace: PromptBuilderState,
  savedPresets: PresetConfig[],
  history: HistoryEntry[]
): string {
  const payload: AppStoragePayload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    workspace,
    savedPresets,
    history: history.slice(0, MAX_HISTORY_ITEMS),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawJson: string): {
  ok: true;
  data: AppStoragePayload;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppStoragePayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 2) {
      return { ok: false, error: 'Unsupported or invalid ExamPrompt v2 backup file.' };
    }
    if (!parsed.workspace || !Array.isArray(parsed.savedPresets)) {
      return { ok: false, error: 'Backup file is missing required workspace or presets data.' };
    }

    const sanitizedWorkspace: PromptBuilderState = {
      ...DEFAULT_STATE,
      ...parsed.workspace,
      guardrails: {
        ...DEFAULT_STATE.guardrails,
        ...(parsed.workspace.guardrails ?? {}),
      },
    };

    const sanitizedHistory = Array.isArray(parsed.history)
      ? parsed.history.slice(0, MAX_HISTORY_ITEMS)
      : [];

    return {
      ok: true,
      data: {
        version: 2,
        exportedAt: parsed.exportedAt ?? new Date().toISOString(),
        workspace: sanitizedWorkspace,
        savedPresets: parsed.savedPresets,
        history: sanitizedHistory,
      },
    };
  } catch {
    return { ok: false, error: 'Could not read JSON file. Please check the file format.' };
  }
}