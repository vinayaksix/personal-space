export interface WorkspaceNote {
  id: string;
  text: string;
  mood: 'blue' | 'pink' | 'purple';
  createdAt: string;
}

export interface WorkspaceSong {
  id: string;
  title: string;
  artist: string;
  url?: string;
  imageUrl?: string;
  vibeNote?: string;
  createdAt: string;
}

export interface WorkspaceGoal {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export type CalendarMarkType = 'star' | 'birthday' | 'coffee' | 'music';

export interface WorkspaceCalendarNote {
  id: string;
  date: string;
  text: string;
  mark?: CalendarMarkType;
  createdAt: string;
}

export interface WorkspaceThaiGlItem {
  id: string;
  title: string;
  category: 'GL Series' | 'Thai Drama' | 'Comfort Rewatch' | 'OST / Edit';
  rating: number;
  watchNote: string;
  url?: string;
  imageUrl?: string;
  isFavorite: boolean;
  createdAt: string;
}

export interface WorkspaceLearningItem {
  id: string;
  title: string;
  track: 'Thai' | 'Career' | 'Creative';
  progress: number;
  resourceUrl?: string;
  note?: string;
  createdAt: string;
}

export interface WorkspaceQuickLink {
  id: string;
  label: string;
  category: 'Resume' | 'Portfolio' | 'Study' | 'Link';
  url: string;
}

export interface WorkspaceProfile {
  headline: string;
  city: string;
  resumeUrl: string;
  resumeSummary: string;
  skills: string[];
}

export interface WorkspaceBackup {
  version: 1;
  owner: 'Sudiksha';
  birthday: '2006-12-08';
  exportedAt: string;
  hugKissCount: number;
  notes: WorkspaceNote[];
  songs: WorkspaceSong[];
  goals: WorkspaceGoal[];
  calendarNotes: WorkspaceCalendarNote[];
  thaiGlItems: WorkspaceThaiGlItem[];
  profile: WorkspaceProfile;
  learningItems: WorkspaceLearningItem[];
  quickLinks: WorkspaceQuickLink[];
  unlockedSecrets: string[];
  completedMissions: string[];
}

export {
  DEFAULT_WORKSPACE,
  mergeWorkspaces,
  normalizeWorkspace,
  sanitizeExternalUrl,
  sanitizeImageSrc,
} from './workspaceCore.mjs';
