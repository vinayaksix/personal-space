import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

interface ListControlsBarProps {
  query: string;
  onChangeQuery: (value: string) => void;
  placeholder: string;
  page: number;
  totalPages: number;
  totalMatches: number;
  onPageChange: (nextPage: number) => void;
}

/**
 * Compact search + pagination bar shared across Shows, Music, Tasks, and Notes.
 */
export function ListControlsBar({
  query,
  onChangeQuery,
  placeholder,
  page,
  totalPages,
  totalMatches,
  onPageChange,
}: ListControlsBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 opacity-60"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="themed-input w-full rounded-full border py-1 pr-6 pl-7 text-[11px] outline-none"
        />
        {query && (
          <button
            type="button"
            data-cursor="interactive"
            aria-label="Clear search"
            onClick={() => onChangeQuery('')}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 opacity-65 hover:opacity-100"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>

      {totalPages > 1 && (
        <div
          className="glass-pill inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
          aria-label="Pagination controls"
        >
          <button
            type="button"
            data-cursor="interactive"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            aria-label="Previous page"
            className="rounded-full p-0.5 disabled:opacity-35"
          >
            <ChevronLeft className="h-3 w-3" />
          </button>
          <span className="px-1">
            {page}/{totalPages}
          </span>
          <button
            type="button"
            data-cursor="interactive"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            aria-label="Next page"
            className="rounded-full p-0.5 disabled:opacity-35"
          >
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {totalPages <= 1 && query.trim().length > 0 && (
        <span className="text-[10px] font-medium tabular-nums opacity-70">
          {totalMatches} {totalMatches === 1 ? 'match' : 'matches'}
        </span>
      )}
    </div>
  );
}
