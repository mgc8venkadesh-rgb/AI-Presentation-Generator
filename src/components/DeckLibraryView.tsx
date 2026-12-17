import { useState } from 'react';
import { Copy, FolderOpen, Plus, Search, Trash2 } from 'lucide-react';
import { PresentationDeck } from '../types/presentation';

interface DeckLibraryViewProps {
  decks: PresentationDeck[];
  activeDeckId: string | null;
  onOpenDeck: (deck: PresentationDeck) => void;
  onDuplicateDeck: (deck: PresentationDeck) => void;
  onDeleteDeck: (id: string) => void;
  onCreateNew: () => void;
}

export function DeckLibraryView({
  decks,
  activeDeckId,
  onOpenDeck,
  onDuplicateDeck,
  onDeleteDeck,
  onCreateNew,
}: DeckLibraryViewProps) {
  const [query, setQuery] = useState('');

  const filtered = decks.filter((d) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.topic.toLowerCase().includes(q) ||
      d.audience.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Presentation Library
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Saved decks stored locally in your browser. Reopen, duplicate, or export anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Presentation
        </button>
      </div>

      {decks.length > 0 && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search presentations..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
            {filtered.length} of {decks.length} decks
          </span>
        </div>
      )}

      {decks.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Your library is empty
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Generate your first presentation from any topic and it will appear here automatically.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-6 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            Create First Presentation
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
          No presentations match "{query}".
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {filtered.map((deck) => {
            const totalMin = deck.slides.reduce((acc, s) => acc + (s.estimatedMinutes || 2), 0);
            const isCurrent = deck.id === activeDeckId;
            const updatedLabel = new Date(deck.updatedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div
                key={deck.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{deck.tone}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{deck.slides.length} slides</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">~{totalMin} min</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {updatedLabel}</span>
                    {isCurrent && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-blue-700">Open in workspace</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 truncate">
                    {deck.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600 truncate">
                    {deck.subtitle || deck.topic}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDeck(deck)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateDeck(deck)}
                    title="Duplicate presentation"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDeck(deck.id)}
                    title="Delete presentation"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
