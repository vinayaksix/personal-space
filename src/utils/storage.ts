import {
  DEFAULT_WORKSPACE,
  normalizeWorkspace,
  type WorkspaceBackup,
} from './workspaceSchema';

export * from './workspaceSchema';

const WORKSPACE_STORAGE_KEY = 'sudiksha-workspace-v2';
const SEED_TRACKER_KEY = 'sudiksha-seeds-v3';
const NEON_SYNC_FLAG_KEY = 'sudiksha-neon-synced-v1';

export function loadWorkspace(): WorkspaceBackup {
  if (typeof window === 'undefined') return DEFAULT_WORKSPACE;
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceBackup>;
    if (parsed && typeof parsed === 'object') {
      const normalized = normalizeWorkspace(parsed);
      let appliedSeeds: string[] = [];
      try {
        const seedRaw = window.localStorage.getItem(SEED_TRACKER_KEY);
        const parsedSeeds = seedRaw ? JSON.parse(seedRaw) : [];
        if (Array.isArray(parsedSeeds)) {
          appliedSeeds = parsedSeeds.filter((id): id is string => typeof id === 'string');
        }
      } catch {
        appliedSeeds = [];
      }

      let changed = false;
      const nextSeeds = new Set(appliedSeeds);
      const blueSong = DEFAULT_WORKSPACE.songs.find((s) => s.id === 'song-default-blue');
      if (
        blueSong &&
        !nextSeeds.has(blueSong.id) &&
        !normalized.songs.some((s) => s.id === blueSong.id || s.title.toLowerCase() === 'blue')
      ) {
        normalized.songs = [blueSong, ...normalized.songs];
        nextSeeds.add(blueSong.id);
        changed = true;
      }

      const uranusShow = DEFAULT_WORKSPACE.thaiGlItems.find((s) => s.id === 'thai-gl-uranus-2324');
      if (
        uranusShow &&
        !nextSeeds.has(uranusShow.id) &&
        !normalized.thaiGlItems.some(
          (s) => s.id === uranusShow.id || s.url?.includes('sH-o_zACA20')
        )
      ) {
        normalized.thaiGlItems = [uranusShow, ...normalized.thaiGlItems];
        nextSeeds.add(uranusShow.id);
        changed = true;
      }

      if (changed) {
        window.localStorage.setItem(SEED_TRACKER_KEY, JSON.stringify([...nextSeeds]));
      }
      return normalized;
    }
  } catch {
    // Fall back cleanly if localStorage is corrupted or blocked
  }
  return DEFAULT_WORKSPACE;
}

export function saveWorkspace(data: WorkspaceBackup): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        ...data,
        exportedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore quota/privacy-mode errors
  }
}

export function exportWorkspaceJson(data: WorkspaceBackup): void {
  const payload: WorkspaceBackup = {
    ...data,
    version: 1,
    owner: 'Sudiksha',
    birthday: '2006-12-08',
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sudiksha-workspace-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseWorkspaceImport(rawJson: string): WorkspaceBackup {
  const parsed = JSON.parse(rawJson) as Partial<WorkspaceBackup>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) {
    throw new Error('Invalid workspace JSON format: missing notes array.');
  }
  return normalizeWorkspace(parsed);
}

export interface CloudWorkspaceResponse {
  configured: boolean;
  seeded?: boolean;
  cache?: 'redis' | 'neon';
  workspace?: WorkspaceBackup | null;
}

export function hasCompletedInitialNeonSync(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(NEON_SYNC_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function markInitialNeonSyncDone(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NEON_SYNC_FLAG_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchCloudWorkspace(): Promise<CloudWorkspaceResponse | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/api/workspace', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      configured?: boolean;
      seeded?: boolean;
      cache?: 'redis' | 'neon';
      workspace?: Partial<WorkspaceBackup> | null;
    };
    return {
      configured: Boolean(data.configured),
      seeded: Boolean(data.seeded),
      cache: data.cache,
      workspace: data.workspace ? normalizeWorkspace(data.workspace) : null,
    };
  } catch {
    return null;
  }
}

export async function saveCloudWorkspace(
  data: WorkspaceBackup,
  options?: { keepalive?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const res = await fetch('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      keepalive: Boolean(options?.keepalive),
      body: JSON.stringify({
        ...data,
        exportedAt: new Date().toISOString(),
      }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { configured?: boolean; ok?: boolean };
    return Boolean(json.configured && json.ok);
  } catch {
    return false;
  }
}
