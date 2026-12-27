import React, { useEffect, useMemo, useState } from 'react';
import { ListMusic, PauseCircle, Plus, Volume2, X } from 'lucide-react';
import { useAudio } from '../../context/AudioContext';
import { useTheme } from '../../context/ThemeContext';
import {
  sanitizeExternalUrl,
  sanitizeImageSrc,
  type WorkspaceSong,
} from '../../utils/storage';
import { useDebouncedValue } from '../../utils/useDebouncedValue';
import { ListControlsBar } from './ListControlsBar';
import { MediaPlayCard } from './MediaPlayCard';

interface MusicGuitarSectionProps {
  songs: readonly WorkspaceSong[];
  onAddSong: (
    title: string,
    artist: string,
    url?: string,
    vibeNote?: string,
    imageUrl?: string
  ) => void;
  onUpdateSong: (
    id: string,
    patch: Partial<Pick<WorkspaceSong, 'url' | 'imageUrl' | 'vibeNote'>>
  ) => void;
  onDeleteSong?: (id: string) => void;
}

const SONG_PRESETS = [
  {
    shortLabel: 'BLUE',
    title: 'BLUE',
    artist: 'Billie Eilish',
    url: 'https://www.youtube.com/watch?v=_IjWFq1c5M4',
    imageUrl: 'https://i.ytimg.com/vi/_IjWFq1c5M4/hqdefault.jpg',
  },
  {
    shortLabel: 'CHIHIRO',
    title: 'CHIHIRO / BIRDS OF A FEATHER',
    artist: 'Billie Eilish',
    url: 'https://open.spotify.com/artist/6qqNVTkY8uBg9cP3Jd7DAH',
    imageUrl: undefined,
  },
  {
    shortLabel: 'WILDFLOWER',
    title: 'Ocean Eyes / WILDFLOWER',
    artist: 'Billie Eilish',
    url: 'https://open.spotify.com/artist/6qqNVTkY8uBg9cP3Jd7DAH',
    imageUrl: undefined,
  },
];

export function MusicGuitarSection({
  songs,
  onAddSong,
  onUpdateSong,
  onDeleteSong,
}: MusicGuitarSectionProps) {
  const { isDark } = useTheme();
  const {
    activeRole,
    isPlaying,
    crossfadeToAmbient,
    crossfadeToParty,
    togglePlayPause,
  } = useAudio();

  const [showAddForm, setShowAddForm] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 200);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;
  const [titleInput, setTitleInput] = useState('');
  const [artistInput, setArtistInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [coverInput, setCoverInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const filteredSongs = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        (s.vibeNote ?? '').toLowerCase().includes(q)
    );
  }, [debouncedSearch, songs]);

  const totalPages = Math.max(1, Math.ceil(filteredSongs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedSongs = useMemo(
    () => filteredSongs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredSongs, safePage]
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const handleSubmitSong = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleInput.trim();
    if (!cleanTitle) return;
    onAddSong(
      cleanTitle,
      artistInput.trim() || 'Favorite',
      sanitizeExternalUrl(urlInput),
      noteInput.trim() || undefined,
      sanitizeImageSrc(coverInput)
    );
    setTitleInput('');
    setArtistInput('');
    setUrlInput('');
    setCoverInput('');
    setNoteInput('');
    setShowAddForm(false);
  };

  return (
    <section
      aria-label="Music & Track Links"
      className="glass-card flex flex-col gap-2.5 rounded-[1.75rem] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-gold-text)' }}
          >
            <ListMusic className="h-3.5 w-3.5" />
            <span>Music &amp; Playlists</span>
          </span>
          <h2 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Soundtracks &amp; Play Cards
          </h2>
          {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>

        <button
          type="button"
          data-cursor="interactive"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold"
        >
          {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{showAddForm ? 'Close' : 'Add Track'}</span>
        </button>
        {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>

      {/* Compact Controls Row: Quick Presets + Audio Role Switch */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap gap-1">
          {SONG_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              data-cursor="interactive"
              onClick={() =>
                onAddSong(preset.title, preset.artist, preset.url, undefined, preset.imageUrl)
              }
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition-colors ${
                isDark
                  ? 'border-[#e8c488]/35 bg-[#2a244c]/75 text-[#e4d6c8] hover:border-[#e8c488]'
                  : 'border-[#946c5c]/35 bg-[#efe5d6] text-[#3b2d26] hover:border-[#5c3d63]'
              }`}
            >
              + {preset.shortLabel}
            </button>
          ))}
          {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>

        <div className="glass-pill flex items-center gap-1 rounded-full p-0.5 text-[10px]">
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="rounded-full p-1 hover:opacity-80"
          >
            {isPlaying ? (
              <PauseCircle className="h-3.5 w-3.5" style={{ color: 'var(--accent-pink-text)' }} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold-text)' }} />
            )}
          </button>
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => void crossfadeToAmbient(0.2)}
            className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
              activeRole === 'ambientVibe' && isPlaying
                ? isDark
                  ? 'bg-[#2a244c] text-[#f3d9a8]'
                  : 'bg-[#5c3d63] text-[#fffaf2]'
                : ''
            }`}
          >
            Chill
          </button>
          <button
            type="button"
            data-cursor="interactive"
            onClick={() => void crossfadeToParty(0.55)}
            className={`rounded-full px-2 py-0.5 font-semibold transition-colors ${
              activeRole === 'birthdayParty' && isPlaying
                ? isDark
                  ? 'bg-[#8d3552] text-[#fbf5ed]'
                  : 'bg-[#9b445e] text-[#fffaf2]'
                : ''
            }`}
          >
            Party
          </button>
          {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>
        {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>

      {/* Collapsible Add Track Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitSong}
          className="panel-animate-enter themed-subcard space-y-2 rounded-2xl border p-3 text-xs"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Song, playlist, or OST..."
              className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
            />
            <input
              type="text"
              value={artistInput}
              onChange={(e) => setArtistInput(e.target.value)}
              placeholder="Artist..."
              className="themed-input w-24 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
            />
            {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>

          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Spotify / YouTube link..."
            className="themed-input w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
          />

          <input
            type="text"
            value={coverInput}
            onChange={(e) => setCoverInput(e.target.value)}
            placeholder="Cover image URL (optional)..."
            className="themed-input w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
          />

          <div className="flex gap-1.5">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Mood / chord note (optional)..."
              className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
            />
            <button
              type="submit"
              data-cursor="interactive"
              className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
            {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>
        </form>
      )}

      <ListControlsBar
        query={searchInput}
        onChangeQuery={setSearchInput}
        placeholder="Search tracks or artists..."
        page={safePage}
        totalPages={totalPages}
        totalMatches={filteredSongs.length}
        onPageChange={setPage}
      />

      {/* Scrollable Play Cards List */}
      <div
        className={`thin-scroll flex flex-col gap-2.5 overflow-y-auto pr-1 ${
          showAddForm ? 'max-h-[25dvh]' : 'max-h-[44dvh]'
        }`}
      >
        {pagedSongs.map((song) => (
          <MediaPlayCard
            key={song.id}
            kind="music"
            title={song.title}
            subtitle={song.artist}
            url={song.url}
            imageUrl={song.imageUrl}
            note={song.vibeNote}
            onSaveEdit={(patch) =>
              onUpdateSong(song.id, {
                url: patch.url,
                imageUrl: patch.imageUrl,
                vibeNote: patch.note,
              })
            }
            onDelete={onDeleteSong ? () => onDeleteSong(song.id) : undefined}
          />
        ))}
        {pagedSongs.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching tracks found.
          </p>
        )}
      </div>
    </section>
  );
}
