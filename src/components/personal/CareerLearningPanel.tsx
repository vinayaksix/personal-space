import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  sanitizeExternalUrl,
  type WorkspaceLearningItem,
  type WorkspaceProfile,
  type WorkspaceQuickLink,
} from '../../utils/storage';

interface CareerLearningPanelProps {
  profile: WorkspaceProfile;
  learningItems: readonly WorkspaceLearningItem[];
  quickLinks: readonly WorkspaceQuickLink[];
  onUpdateProfile: (patch: Partial<WorkspaceProfile>) => void;
  onAddLearningItem: (item: Omit<WorkspaceLearningItem, 'id' | 'createdAt'>) => void;
  onUpdateLearningProgress: (id: string, progress: number) => void;
  onDeleteLearningItem: (id: string) => void;
  onAddQuickLink: (link: Omit<WorkspaceQuickLink, 'id'>) => void;
  onDeleteQuickLink: (id: string) => void;
}

export function CareerLearningPanel({
  profile,
  learningItems,
  quickLinks,
  onUpdateProfile,
  onAddLearningItem,
  onUpdateLearningProgress,
  onDeleteLearningItem,
  onAddQuickLink,
  onDeleteQuickLink,
}: CareerLearningPanelProps) {
  const { isDark } = useTheme();
  const [tab, setTab] = useState<'resume' | 'learning' | 'links'>('resume');
  const [skillInput, setSkillInput] = useState('');

  const [learnTitle, setLearnTitle] = useState('');
  const [learnTrack, setLearnTrack] = useState<WorkspaceLearningItem['track']>('Thai');
  const [learnUrl, setLearnUrl] = useState('');

  const [linkLabel, setLinkLabel] = useState('');
  const [linkCategory, setLinkCategory] = useState<WorkspaceQuickLink['category']>('Resume');
  const [linkUrl, setLinkUrl] = useState('');

  const safeResumeHref = sanitizeExternalUrl(profile.resumeUrl);

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = skillInput.trim();
    if (!clean) return;
    if (!profile.skills.includes(clean)) {
      onUpdateProfile({ skills: [...profile.skills, clean] });
    }
    setSkillInput('');
  };

  const handleAddLearn = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = learnTitle.trim();
    if (!clean) return;
    onAddLearningItem({
      title: clean,
      track: learnTrack,
      progress: 15,
      resourceUrl: sanitizeExternalUrl(learnUrl),
    });
    setLearnTitle('');
    setLearnUrl('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = linkLabel.trim();
    const safeUrl = sanitizeExternalUrl(linkUrl);
    if (!cleanLabel || !safeUrl) return;
    onAddQuickLink({
      label: cleanLabel,
      category: linkCategory,
      url: safeUrl,
    });
    setLinkLabel('');
    setLinkUrl('');
  };

  return (
    <section
      aria-label="Professional & Learning Dashboard"
      className="glass-card flex flex-col gap-3 rounded-[1.75rem] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-gold-text)' }}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Career &amp; Learning</span>
          </span>
          <h2 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Pro Dashboard
          </h2>
        </div>

        {safeResumeHref && (
          <a
            href={safeResumeHref}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="interactive"
            className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
          >
            <FileText className="h-3 w-3" />
            <span>Resume</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      {/* Sub-Tabs */}
      <div className="glass-pill grid grid-cols-3 gap-1 rounded-2xl p-1">
        {(
          [
            { id: 'resume', label: 'Resume' },
            { id: 'learning', label: 'Learning' },
            { id: 'links', label: 'Links' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-cursor="interactive"
              onClick={() => setTab(item.id)}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                active
                  ? isDark
                    ? 'bg-[#8d3552]/85 text-[#fbf5ed]'
                    : 'bg-[#5c3d63] text-[#fffaf2]'
                  : 'opacity-80 hover:opacity-100'
              }`}
              style={active ? undefined : { color: 'var(--text-secondary)' }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'resume' && (
        <div className="thin-scroll flex max-h-[44vh] flex-col gap-2.5 overflow-y-auto pr-1 text-xs">
          <div className="themed-subcard space-y-2 rounded-2xl border p-3">
            <label className="block">
              <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                Headline
              </span>
              <input
                type="text"
                value={profile.headline}
                onChange={(e) => onUpdateProfile({ headline: e.target.value })}
                className="themed-input mt-1 w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                Resume / CV Link (Drive, Notion, PDF)
              </span>
              <input
                type="url"
                value={profile.resumeUrl}
                onChange={(e) => onUpdateProfile({ resumeUrl: e.target.value })}
                placeholder="https://drive.google.com/..."
                className="themed-input mt-1 w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
            </label>

            <label className="block">
              <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                Focus Summary
              </span>
              <textarea
                rows={2}
                value={profile.resumeSummary}
                onChange={(e) => onUpdateProfile({ resumeSummary: e.target.value })}
                className="themed-input mt-1 w-full resize-none rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
            </label>
          </div>

          <div className="themed-subcard space-y-2 rounded-2xl border p-3">
            <p className="text-[10px] font-bold tracking-wider uppercase" style={{ color: 'var(--accent-pink-text)' }}>
              Skills &amp; Strengths
            </p>
            <div className="flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <span
                  key={skill}
                  className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    data-cursor="interactive"
                    aria-label={`Remove ${skill}`}
                    onClick={() =>
                      onUpdateProfile({
                        skills: profile.skills.filter((s) => s !== skill),
                      })
                    }
                    className="ml-0.5 opacity-60 hover:opacity-100"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form onSubmit={handleAddSkill} className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="Add skill or tool..."
                className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                data-cursor="interactive"
                className="pastel-cta rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                Add
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'learning' && (
        <div className="thin-scroll flex max-h-[44vh] flex-col gap-2.5 overflow-y-auto pr-1 text-xs">
          <form onSubmit={handleAddLearn} className="themed-subcard space-y-2 rounded-2xl border p-3">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={learnTitle}
                onChange={(e) => setLearnTitle(e.target.value)}
                placeholder="Topic, lesson, or skill..."
                className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
              <select
                value={learnTrack}
                onChange={(e) => setLearnTrack(e.target.value as WorkspaceLearningItem['track'])}
                aria-label="Learning track"
                className="themed-input rounded-xl border px-2 py-1.5 text-[11px] outline-none"
              >
                <option value="Thai">Thai</option>
                <option value="Career">Career</option>
                <option value="Creative">Creative</option>
              </select>
            </div>
            <div className="flex gap-1.5">
              <input
                type="url"
                value={learnUrl}
                onChange={(e) => setLearnUrl(e.target.value)}
                placeholder="Study link (optional)"
                className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                data-cursor="interactive"
                className="pastel-cta inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Track</span>
              </button>
            </div>
          </form>

          {learningItems.map((item) => (
            <div key={item.id} className="themed-subcard space-y-1.5 rounded-2xl border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-bold uppercase"
                    style={{ color: 'var(--accent-gold-text)' }}
                  >
                    <GraduationCap className="h-3 w-3" />
                    {item.track} · {item.progress}%
                  </span>
                  <p className="font-semibold leading-snug">{item.title}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.resourceUrl && (
                    <a
                      href={item.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="interactive"
                      aria-label={`Open ${item.title}`}
                      className="themed-input rounded-lg border p-1.5 hover:border-[#d4a96a]"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    data-cursor="interactive"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => onDeleteLearningItem(item.id)}
                    className="themed-input rounded-lg border p-1.5 opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={item.progress}
                onChange={(e) => onUpdateLearningProgress(item.id, Number(e.target.value))}
                aria-label={`${item.title} progress`}
                className="h-1.5 w-full cursor-pointer accent-[#c46d85]"
              />
            </div>
          ))}
        </div>
      )}

      {tab === 'links' && (
        <div className="thin-scroll flex max-h-[44vh] flex-col gap-2.5 overflow-y-auto pr-1 text-xs">
          <form onSubmit={handleAddLink} className="themed-subcard space-y-2 rounded-2xl border p-3">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Label (e.g. Portfolio)..."
                className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
              <select
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value as WorkspaceQuickLink['category'])}
                aria-label="Link category"
                className="themed-input rounded-xl border px-2 py-1.5 text-[11px] outline-none"
              >
                <option value="Resume">Resume</option>
                <option value="Portfolio">Portfolio</option>
                <option value="Study">Study</option>
                <option value="Link">Link</option>
              </select>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                data-cursor="interactive"
                className="pastel-cta inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>
            </div>
          </form>

          {quickLinks.map((link) => (
            <div
              key={link.id}
              className="themed-subcard flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5"
            >
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="interactive"
                className="flex min-w-0 flex-1 items-center gap-2 hover:underline"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-pink-text)' }} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{link.label}</p>
                  <p className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                    {link.category} · {link.url.replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </a>
              <div className="flex shrink-0 items-center gap-1">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="interactive"
                  aria-label={`Open ${link.label}`}
                  className="themed-input rounded-lg border p-1.5 hover:border-[#d4a96a]"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  data-cursor="interactive"
                  aria-label={`Delete ${link.label}`}
                  onClick={() => onDeleteQuickLink(link.id)}
                  className="themed-input rounded-lg border p-1.5 opacity-70 hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
