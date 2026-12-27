import React, { useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  ImagePlus,
  Link2,
  Pencil,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { ASSETS } from '../../config/assets';
import { sanitizeExternalUrl, sanitizeImageSrc } from '../../utils/storage';

export type MediaKind = 'show' | 'music';

export interface PlatformInfo {
  id: 'youtube' | 'spotify' | 'netflix' | 'apple' | 'viki' | 'show-default' | 'music-default';
  name: string;
  accentBg: string;
  accentText: string;
}

export function detectPlatform(url: string | undefined, kind: MediaKind): PlatformInfo {
  const lower = (url ?? '').toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { id: 'youtube', name: 'YouTube', accentBg: '#FF0000', accentText: '#FFFFFF' };
  }
  if (lower.includes('spotify.com')) {
    return { id: 'spotify', name: 'Spotify', accentBg: '#1DB954', accentText: '#081C0E' };
  }
  if (lower.includes('netflix.com')) {
    return { id: 'netflix', name: 'Netflix', accentBg: '#E50914', accentText: '#FFFFFF' };
  }
  if (lower.includes('music.apple.com') || lower.includes('apple.com')) {
    return { id: 'apple', name: 'Apple Music', accentBg: '#FA243C', accentText: '#FFFFFF' };
  }
  if (lower.includes('viki.com') || lower.includes('iq.com') || lower.includes('gagaoolala')) {
    return { id: 'viki', name: 'Asian Stream', accentBg: '#0EA5E9', accentText: '#FFFFFF' };
  }
  if (kind === 'music') {
    return { id: 'music-default', name: 'Track', accentBg: '#8d3552', accentText: '#fbf5ed' };
  }
  return { id: 'show-default', name: 'Show', accentBg: '#5c3d63', accentText: '#fffaf2' };
}

export function PlatformLogoMark({
  platform,
  size = 18,
}: {
  platform: PlatformInfo['id'];
  size?: number;
}) {
  if (platform === 'youtube') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
        <polygon points="10,9 16,12 10,15" fill="#FFFFFF" />
      </svg>
    );
  }
  if (platform === 'spotify') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#1DB954" />
        <path
          d="M7.5 9.8C10.8 8.8 14.3 9.1 17 10.7M8.3 12.8C11 12 13.8 12.2 16 13.5M9.1 15.6C11.2 15 13.3 15.2 15 16.2"
          stroke="#062210"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  if (platform === 'netflix') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="2" width="18" height="20" rx="4" fill="#141414" />
        <path
          d="M8.5 18V6h2.3l2.9 7.8V6h2.3v12h-2.2l-3-7.9V18H8.5z"
          fill="#E50914"
        />
      </svg>
    );
  }
  if (platform === 'apple') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#FA243C" />
        <path
          d="M14.5 7.5v6.8a2.2 2.2 0 1 1-1.5-2.1V9.3l-3.5.9v4.8a2.2 2.2 0 1 1-1.5-2.1V8.4l6.5-1.6z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }
  if (platform === 'viki') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#0EA5E9" />
        <polygon points="9.5,8 17,12 9.5,16" fill="#FFFFFF" />
      </svg>
    );
  }
  if (platform === 'music-default') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#8d3552" />
        <circle cx="12" cy="12" r="3" fill="#e8c488" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="4" fill="#5c3d63" />
      <polygon points="10,9 16,12 10,15" fill="#e8c488" />
    </svg>
  );
}

const QUICK_COVER_PHOTOS = [
  ASSETS.photos[16], // skyshot
  ASSETS.photos[15], // flowers
  ASSETS.photos[0], // pic 1
  ASSETS.photos[1], // pic 2
  ASSETS.photos[4], // pic 6
  ASSETS.photos[6], // pic 8
].filter(Boolean);

function extractYouTubeId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const match =
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/.exec(
      rawUrl
    );
  return match ? match[1] : null;
}

function getFallbackCoverGradient(title: string, kind: MediaKind): string {
  const lower = title.toLowerCase();
  if (lower.includes('uranus')) {
    return 'linear-gradient(135deg, #0b1633 0%, #243b6b 54%, #7a3e65 100%)';
  }
  if (lower === 'blue' || lower.includes('blue')) {
    return 'linear-gradient(135deg, #091736 0%, #173a6e 56%, #2a1d4d 100%)';
  }
  if (lower.includes('billie') || lower.includes('feather') || lower.includes('chihiro')) {
    return 'linear-gradient(135deg, #0b2421 0%, #15453c 55%, #2b1d45 100%)';
  }
  if (lower.includes('ocean') || lower.includes('wildflower') || lower.includes('chill')) {
    return 'linear-gradient(135deg, #1b284f 0%, #3a2f63 52%, #8e5672 100%)';
  }
  if (lower.includes('23.5')) {
    return 'linear-gradient(135deg, #1b284f 0%, #443172 52%, #b05c84 100%)';
  }
  if (lower.includes('gap')) {
    return 'linear-gradient(135deg, #261b40 0%, #7c2d50 56%, #d4a96a 100%)';
  }
  return kind === 'music'
    ? 'linear-gradient(135deg, #1a1b3d 0%, #4a2352 58%, #9b445e 100%)'
    : 'linear-gradient(135deg, #2a183b 0%, #6b2949 55%, #c99b5b 100%)';
}

function resizeUploadedCover(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxW = 360;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.max(80, Math.round(img.width * scale));
        const h = Math.max(60, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webpData = canvas.toDataURL('image/webp', 0.82);
        resolve(webpData.startsWith('data:image/webp') ? webpData : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  });
}

interface MediaPlayCardProps {
  kind: MediaKind;
  title: string;
  subtitle: string;
  categoryLabel?: string;
  url?: string;
  imageUrl?: string;
  note?: string;
  onSaveEdit: (patch: { url?: string; imageUrl?: string; note?: string }) => void;
  onDelete?: () => void;
  extraFooter?: React.ReactNode;
  headerActions?: React.ReactNode;
}

export function MediaPlayCard({
  kind,
  title,
  subtitle,
  categoryLabel,
  url,
  imageUrl,
  note,
  onSaveEdit,
  onDelete,
  extraFooter,
  headerActions,
}: MediaPlayCardProps) {
  const [editing, setEditing] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [draftUrl, setDraftUrl] = useState(url ?? '');
  const [draftImg, setDraftImg] = useState(imageUrl ?? '');
  const [draftNote, setDraftNote] = useState(note ?? '');
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const safeHref = sanitizeExternalUrl(url);
  const ytId = extractYouTubeId(safeHref);
  const safeCover =
    sanitizeImageSrc(imageUrl) ??
    (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : undefined);
  const platform = detectPlatform(safeHref, kind);
  const fallbackBg = getFallbackCoverGradient(title, kind);

  const openEditor = () => {
    setDraftUrl(url ?? '');
    setDraftImg(imageUrl ?? '');
    setDraftNote(note ?? '');
    setEditing((prev) => !prev);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCoverFailed(false);
    onSaveEdit({
      url: sanitizeExternalUrl(draftUrl),
      imageUrl: sanitizeImageSrc(draftImg),
      note: draftNote.trim() || undefined,
    });
    setEditing(false);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const thumb = await resizeUploadedCover(file);
      if (thumb) {
        setDraftImg(thumb);
      }
    } catch {
      // Ignore unreadable image files
    } finally {
      e.target.value = '';
    }
  };

  const cardTopContent = (
    <div className="group relative h-24 w-full overflow-hidden rounded-xl border border-[#e8c488]/25">
      {safeCover && !coverFailed ? (
        <img
          src={safeCover}
          alt={title}
          width={360}
          height={192}
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center px-3 text-center"
          style={{ background: fallbackBg }}
        >
          <span className="font-display line-clamp-1 text-base font-bold tracking-wide text-[#fbf5ed]/90 drop-shadow">
            {title}
          </span>
        </div>
      )}

      {/* Subtle gradient scrim for legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30"
      />

      {/* Platform Brand Logo Pill */}
      <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
        <PlatformLogoMark platform={platform.id} size={14} />
        <span>{platform.name}</span>
      </div>

      {/* Category Pill */}
      {categoryLabel && (
        <span className="absolute top-2 right-2 rounded-full bg-black/65 px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#f3d9a8] uppercase backdrop-blur-sm">
          {categoryLabel}
        </span>
      )}

      {/* Center Play Medallion */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
        aria-hidden="true"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-black/55 text-white shadow-xl backdrop-blur-md transition-colors group-hover:bg-[#8d3552]">
          <Play className="ml-0.5 h-4 w-4 fill-white" />
        </span>
      </div>

      {/* Bottom Title + Redirect Hint */}
      <div className="absolute inset-x-2 bottom-1.5 flex items-end justify-between gap-2 text-white">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold drop-shadow">{title}</p>
          <p className="truncate text-[10px] text-[#f3d9a8] drop-shadow">{subtitle}</p>
        </div>
        {safeHref && (
          <ExternalLink className="mb-0.5 h-3.5 w-3.5 shrink-0 text-[#f3d9a8] opacity-90 transition-transform group-hover:translate-x-0.5" />
        )}
      </div>
    </div>
  );

  return (
    <article className="themed-subcard flex flex-col gap-2 rounded-2xl border p-2.5 transition-colors hover:border-[#d4a96a]/70">
      {/* Clickable Play Card Banner -> Redirects directly to saved link */}
      {safeHref ? (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="interactive"
          aria-label={`Open ${title} on ${platform.name}`}
          className="block focus:outline-none"
        >
          {cardTopContent}
        </a>
      ) : (
        <button
          type="button"
          data-cursor="interactive"
          onClick={openEditor}
          aria-label={`Add link or cover pic for ${title}`}
          className="block w-full text-left"
        >
          {cardTopContent}
        </button>
      )}

      {note && !editing && (
        <p className="line-clamp-2 px-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
          {note}
        </p>
      )}

      {/* Action Strip: Change Pic / Edit Link, Favorite, Rating, Delete */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5 pt-0.5">
        <div className="flex items-center gap-1">{extraFooter}</div>

        <div className="flex items-center gap-1">
          {headerActions}
          <button
            type="button"
            data-cursor="interactive"
            onClick={openEditor}
            title="Change cover pic or saved link"
            className="themed-input inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold hover:border-[#d4a96a]"
            style={{ color: 'var(--accent-gold-text)' }}
          >
            <ImagePlus className="h-3 w-3" />
            <span>Pic / Link</span>
          </button>
          {onDelete && (
            <button
              type="button"
              data-cursor="interactive"
              aria-label={`Delete ${title}`}
              onClick={onDelete}
              className="themed-input rounded-lg border p-1 opacity-70 hover:opacity-100"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Cover Pic Chooser & Link Editor */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="space-y-2 rounded-xl border border-[#d4a96a]/35 bg-black/15 p-2.5 text-[11px]"
        >
          <div>
            <span className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase" style={{ color: 'var(--accent-gold-text)' }}>
              <span>Pick or Upload Cover Pic</span>
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-md border border-[#d4a96a]/45 px-1.5 py-0.5 text-[9px] font-semibold hover:border-[#d4a96a]"
              >
                <Upload className="h-2.5 w-2.5" />
                <span>Upload</span>
              </button>
            </span>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleUploadFile(e)}
              className="sr-only"
              aria-label="Upload cover picture"
            />
            <div className="grid grid-cols-6 gap-1">
              {QUICK_COVER_PHOTOS.map((photo) => {
                const selected = draftImg === photo.src;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    data-cursor="interactive"
                    onClick={() => setDraftImg(photo.src)}
                    className={`aspect-square overflow-hidden rounded-md border transition-transform ${
                      selected ? 'scale-105 border-[#e8c488] ring-2 ring-[#8d3552]' : 'border-white/20 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.title}
                      width={64}
                      height={64}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="flex items-center gap-1 text-[9px] font-bold uppercase opacity-75">
              <ImagePlus className="h-2.5 w-2.5" /> Cover Image URL (optional)
            </span>
            <input
              type="text"
              value={draftImg}
              onChange={(e) => setDraftImg(e.target.value)}
              placeholder="Paste image URL or leave blank..."
              className="themed-input mt-0.5 w-full rounded-lg border px-2 py-1 text-[11px] outline-none"
            />
          </label>

          <label className="block">
            <span className="flex items-center gap-1 text-[9px] font-bold uppercase opacity-75">
              <Link2 className="h-2.5 w-2.5" /> Play Redirect Link
            </span>
            <input
              type="text"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder="https://open.spotify.com/... or youtube.com/..."
              className="themed-input mt-0.5 w-full rounded-lg border px-2 py-1 text-[11px] outline-none"
            />
          </label>

          <label className="block">
            <span className="flex items-center gap-1 text-[9px] font-bold uppercase opacity-75">
              <Pencil className="h-2.5 w-2.5" /> Note
            </span>
            <input
              type="text"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Favorite episode / chord / mood..."
              className="themed-input mt-0.5 w-full rounded-lg border px-2 py-1 text-[11px] outline-none"
            />
          </label>

          <div className="flex justify-end gap-1.5 pt-0.5">
            <button
              type="button"
              data-cursor="interactive"
              onClick={() => setEditing(false)}
              className="themed-input rounded-lg border px-2.5 py-1 text-[10px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-cursor="interactive"
              className="pastel-cta inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold"
            >
              <Check className="h-3 w-3" />
              <span>Save Card</span>
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
