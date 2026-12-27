import React, { useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Heart, Plus, Sparkles, Star, X } from 'lucide-react';
import {
  sanitizeExternalUrl,
  sanitizeImageSrc,
  type WorkspaceThaiGlItem,
} from '../../utils/storage';
import { useDebouncedValue } from '../../utils/useDebouncedValue';
import { useTheme } from '../../context/ThemeContext';
import { ListControlsBar } from './ListControlsBar';
import { MediaPlayCard } from './MediaPlayCard';

interface ThaiGlCornerProps {
  items: readonly WorkspaceThaiGlItem[];
  onAddItem: (item: Omit<WorkspaceThaiGlItem, 'id' | 'createdAt'>) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateRating: (id: string, rating: number) => void;
  onUpdateItem: (
    id: string,
    patch: Partial<Pick<WorkspaceThaiGlItem, 'url' | 'imageUrl' | 'watchNote'>>
  ) => void;
  onDeleteItem?: (id: string) => void;
}

const CATEGORIES: readonly WorkspaceThaiGlItem['category'][] = [
  'GL Series',
  'Thai Drama',
  'Comfort Rewatch',
  'OST / Edit',
];

const THAI_JOKES = [
  {
    id: '55555',
    thai: '55555',
    phonetic: 'Ha ha ha ha ha',
    punchline: 'In Thai "5" sounds like "ha" — so 555 literally means dying laughing 😂',
  },
  {
    id: 'sabai',
    thai: 'สบายๆ',
    phonetic: 'Sabai sabai',
    punchline: 'Black coffee + dark chocolate + Billie on loop + zero nonsense mood ☕🍫',
  },
] as const;

export function ThaiGlCorner({
  items,
  onAddItem,
  onToggleFavorite,
  onUpdateRating,
  onUpdateItem,
  onDeleteItem,
}: ThaiGlCornerProps) {
  const { isDark } = useTheme();
  const [filter, setFilter] = useState<'All' | 'Favorites' | WorkspaceThaiGlItem['category']>('All');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 200);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;
  const [showAddForm, setShowAddForm] = useState(false);
  const [flippedJokeIds, setFlippedJokeIds] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkspaceThaiGlItem['category']>('GL Series');
  const [watchNote, setWatchNote] = useState('');
  const [showUrl, setShowUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  const visibleItems = useMemo(() => {
    const base =
      filter === 'All'
        ? items
        : filter === 'Favorites'
          ? items.filter((item) => item.isFavorite)
          : items.filter((item) => item.category === filter);
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.watchNote.toLowerCase().includes(q)
    );
  }, [debouncedSearch, filter, items]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(
    () => visibleItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [safePage, visibleItems]
  );

  useEffect(() => {
    setPage(1);
  }, [filter, debouncedSearch]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onAddItem({
      title: cleanTitle,
      category,
      rating: 5,
      watchNote: watchNote.trim() || 'Saved to watchlist.',
      url: sanitizeExternalUrl(showUrl),
      imageUrl: sanitizeImageSrc(coverUrl),
      isFavorite: true,
    });
    setTitle('');
    setWatchNote('');
    setShowUrl('');
    setCoverUrl('');
    setShowAddForm(false);
  };

  return (
    <section
      aria-label="Shows & Thai GL Watchlist"
      className="glass-card flex flex-col gap-2.5 rounded-[1.75rem] p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase"
            style={{ color: 'var(--accent-pink-text)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Shows &amp; Watchlist</span>
          </span>
          <h2 className="font-display mt-0.5 text-xl font-semibold sm:text-2xl">
            Dramas &amp; GL Queue
          </h2>
          {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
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
          <span>{showAddForm ? 'Close' : 'Add Show'}</span>
        </button>
        {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-1">
        {(['All', 'Favorites', 'GL Series', 'Thai Drama'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              data-cursor="interactive"
              onClick={() => setFilter(tab)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                active
                  ? isDark
                    ? 'border-[#e8c488] bg-[#8d3552]/80 text-[#fbf5ed]'
                    : 'border-[#9b445e] bg-[#9b445e] text-[#fffaf2]'
                  : isDark
                    ? 'border-[#d18fa0]/30 bg-[#1a152e]/85 text-[#e4d6c8] hover:border-[#d887a0]'
                    : 'border-[#946c5c]/35 bg-[#fdf9f1]/92 text-[#44362f] hover:border-[#9b445e]'
              }`}
            >
              {tab}
            </button>
          );
        })}
        {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>

      {/* Collapsible Add Show + Watch Link + Poster Pic */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="panel-animate-enter themed-subcard space-y-2 rounded-2xl border p-3 text-xs"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Show title (e.g. Blank)..."
              className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as WorkspaceThaiGlItem['category'])}
              aria-label="Category"
              className="themed-input rounded-xl border px-2 py-1.5 text-[11px] outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>

          <input
            type="text"
            value={showUrl}
            onChange={(e) => setShowUrl(e.target.value)}
            placeholder="Watch URL (YouTube, Netflix, Viki)..."
            className="themed-input w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
          />

          <input
            type="text"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="Cover image URL (optional)..."
            className="themed-input w-full rounded-xl border px-2.5 py-1.5 text-xs outline-none"
          />

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={watchNote}
              onChange={(e) => setWatchNote(e.target.value)}
              placeholder="Episode / scene note..."
              className="themed-input min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
            />
            <button
              type="submit"
              data-cursor="interactive"
              className="pastel-cta interactive-pill inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
            {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>
        </form>
      )}

      <ListControlsBar
        query={searchInput}
        onChangeQuery={setSearchInput}
        placeholder="Search shows or GL notes..."
        page={safePage}
        totalPages={totalPages}
        totalMatches={visibleItems.length}
        onPageChange={setPage}
      />

      {/* Scrollable Play Cards List */}
      <div
        className={`thin-scroll flex flex-col gap-2.5 overflow-y-auto pr-1 ${
          showAddForm ? 'max-h-[25dvh]' : 'max-h-[42dvh]'
        }`}
      >
        {pagedItems.map((item) => (
          <MediaPlayCard
            key={item.id}
            kind="show"
            title={item.title}
            subtitle={item.url ? 'Click card to watch ↗' : 'Click card to add link'}
            categoryLabel={item.category}
            url={item.url}
            imageUrl={item.imageUrl}
            note={item.watchNote}
            onSaveEdit={(patch) =>
              onUpdateItem(item.id, {
                url: patch.url,
                imageUrl: patch.imageUrl,
                watchNote: patch.note ?? item.watchNote,
              })
            }
            onDelete={onDeleteItem ? () => onDeleteItem(item.id) : undefined}
            headerActions={
              <button
                type="button"
                data-cursor="interactive"
                onClick={() => onToggleFavorite(item.id)}
                aria-label={item.isFavorite ? 'Remove favorite' : 'Mark favorite'}
                className="themed-input rounded-lg border p-1"
              >
                <Heart
                  className="h-3 w-3"
                  fill={item.isFavorite ? '#f472b6' : 'transparent'}
                  color={item.isFavorite ? '#f472b6' : '#94a3b8'}
                />
              </button>
            }
            extraFooter={
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    data-cursor="interactive"
                    aria-label={`Rate ${item.title} ${star} stars`}
                    onClick={() => onUpdateRating(item.id, star)}
                    className="p-0.5"
                  >
                    <Star
                      className="h-3 w-3"
                      fill={star <= item.rating ? '#f59e0b' : 'transparent'}
                      color={star <= item.rating ? '#f59e0b' : '#94a3b8'}
                    />
                  </button>
                ))}
                {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>
            }
          />
        ))}
        {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>

      {/* Compact 2-pill Thai Phrase Footer Strip */}
      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
        {THAI_JOKES.map((joke) => {
          const flipped = flippedJokeIds.includes(joke.id);
          return (
            <button
              key={joke.id}
              type="button"
              data-cursor="interactive"
              onClick={() =>
                setFlippedJokeIds((prev) =>
                  prev.includes(joke.id) ? prev.filter((id) => id !== joke.id) : [...prev, joke.id]
                )
              }
              className={`themed-subcard rounded-xl border px-2.5 py-1.5 text-left transition-colors hover:border-[#d4a96a] ${
                flipped ? 'ring-1 ring-[#d4a96a]/45' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-display text-sm font-bold" style={{ color: 'var(--accent-pink-text)' }}>
                  {joke.thai}
                </span>
                <span className="text-[9px] font-semibold uppercase" style={{ color: 'var(--accent-gold-text)' }}>
                  {joke.phonetic}
                </span>
                {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>
              {flipped && (
                <p className="mt-1 text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {joke.punchline}
                </p>
              )}
            </button>
          );
        })}
        {pagedItems.length === 0 && (
          <p className="themed-subcard rounded-2xl border px-3 py-4 text-center text-xs opacity-75">
            No matching shows found.
          </p>
        )}
      </div>
    </section>
  );
}
