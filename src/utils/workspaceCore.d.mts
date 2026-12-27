import type { WorkspaceBackup } from './workspaceSchema';

export function sanitizeExternalUrl(raw?: string): string | undefined;
export function sanitizeImageSrc(raw?: string): string | undefined;
export const DEFAULT_WORKSPACE: WorkspaceBackup;
export function normalizeWorkspace(parsed: Partial<WorkspaceBackup>): WorkspaceBackup;
export function mergeWorkspaces(
  primary: WorkspaceBackup,
  secondary: WorkspaceBackup
): WorkspaceBackup;
