import { ArrowDown, ArrowUp, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { OutlineDraft, OutlineItem, PresentationDeck, SlideLayout } from '../types/presentation';

interface OutlineReviewViewProps {
  mode: 'draft' | 'deck';
  draft: OutlineDraft | null;
  deck: PresentationDeck | null;
  onUpdateDraft: (updated: OutlineDraft) => void;
  onExpandDraft: () => Promise<void>;
  onSelectDeckSlide: (index: number) => void;
  onReorderDeckSlide: (index: number, direction: -1 | 1) => void;
  onDeleteDeckSlide: (index: number) => void;
  onAddDeckSlide: () => void;
  onUpdateDeckSlideMeta: (
    index: number,
    patch: { title?: string; sectionLabel?: string; layout?: SlideLayout }
  ) => void;
  isGenerating: boolean;
  error: string | null;
  onBackToCreate: () => void;
}

const LAYOUT_OPTIONS: { value: SlideLayout; label: string }[] = [
  { value: 'title', label: 'Title Cover' },
  { value: 'bullets', label: 'Key Points' },
  { value: 'two-column', label: 'Two-Column' },
  { value: 'metrics', label: 'Metrics Grid' },
  { value: 'timeline', label: 'Timeline' },
  { value: 'quote', label: 'Insight Quote' },
  { value: 'closing', label: 'Closing CTA' },
];

export function OutlineReviewView({
  mode,
  draft,
  deck,
  onUpdateDraft,
  onExpandDraft,
  onSelectDeckSlide,
  onReorderDeckSlide,
  onDeleteDeckSlide,
  onAddDeckSlide,
  onUpdateDeckSlideMeta,
  isGenerating,
  error,
  onBackToCreate,
}: OutlineReviewViewProps) {
  if (mode === 'draft' && draft) {
    const totalMinutes = draft.items.reduce((acc, item) => acc + (item.estimatedMinutes || 2), 0);

    const updateItem = (idx: number, patch: Partial<OutlineItem>) => {
      const next = draft.items.map((item, i) => (i === idx ? { ...item, ...patch } : item));
      onUpdateDraft({ ...draft, items: next });
    };

    const moveItem = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= draft.items.length) return;
      const copy = [...draft.items];
      const [removed] = copy.splice(idx, 1);
      copy.splice(target, 0, removed);
      onUpdateDraft({
        ...draft,
        items: copy.map((item, i) => ({ ...item, order: i + 1 })),
      });
    };

    const removeItem = (idx: number) => {
      if (draft.items.length <= 2) return;
      const copy = draft.items.filter((_, i) => i !== idx).map((item, i) => ({ ...item, order: i + 1 }));
      onUpdateDraft({ ...draft, items: copy });
    };

    const addItem = () => {
      const nextOrder = draft.items.length + 1;
      const newItem: OutlineItem = {
        id: `out_${Date.now().toString(36)}`,
        order: nextOrder,
        layout: 'bullets',
        sectionLabel: 'New Section',
        title: 'Key Supporting Point',
        purpose: 'Provide structured evidence or practical takeaways for this section.',
        estimatedMinutes: 2,
      };
      onUpdateDraft({ ...draft, items: [...draft.items, newItem] });
    };

    return (
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Outline Draft</span>
              <span aria-hidden="true">·</span>
              <span>{draft.tone}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{draft.items.length} slides</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">~{totalMinutes} min</span>
            </div>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => onUpdateDraft({ ...draft, title: e.target.value })}
              className="mt-2 w-full bg-transparent font-display text-2xl font-semibold tracking-tight text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 rounded px-1 -mx-1"
            />
            {draft.executiveSummary && (
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                {draft.executiveSummary}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToCreate}
              disabled={isGenerating}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Adjust Topic
            </button>
            <button
              type="button"
              onClick={onExpandDraft}
              disabled={isGenerating || draft.items.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Expanding Slides...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Full Slides
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {draft.items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex flex-1 gap-4 min-w-0">
                <span className="font-mono text-sm font-medium text-slate-400 tabular-nums pt-1.5">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <div className="flex-1 space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={item.sectionLabel}
                      onChange={(e) => updateItem(idx, { sectionLabel: e.target.value })}
                      aria-label={`Slide ${idx + 1} section label`}
                      className="w-40 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                    <select
                      value={item.layout}
                      onChange={(e) => updateItem(idx, { layout: e.target.value as SlideLayout })}
                      aria-label={`Slide ${idx + 1} layout`}
                      className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                    >
                      {LAYOUT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-slate-400 tabular-nums">
                      ~{item.estimatedMinutes} min
                    </span>
                  </div>

                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                    aria-label={`Slide ${idx + 1} title`}
                    className="w-full rounded border border-transparent px-1.5 py-1 -mx-1.5 font-display text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />

                  <textarea
                    rows={2}
                    value={item.purpose}
                    onChange={(e) => updateItem(idx, { purpose: e.target.value })}
                    aria-label={`Slide ${idx + 1} purpose`}
                    className="w-full rounded border border-slate-200/70 bg-slate-50/50 px-3 py-1.5 text-sm text-slate-600 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 self-end sm:self-start pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0 || isGenerating}
                  title="Move up"
                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === draft.items.length - 1 || isGenerating}
                  title="Move down"
                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  disabled={draft.items.length <= 2 || isGenerating}
                  title="Remove slide"
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-between items-center">
          <button
            type="button"
            onClick={addItem}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
            Add Slide to Outline
          </button>
          <span className="text-xs text-slate-500">
            Reorder or adjust layouts before generating full slide prose.
          </span>
        </div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          No active presentation outline
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Enter a topic to draft an outline or generate a complete deck.
        </p>
        <button
          type="button"
          onClick={onBackToCreate}
          className="mt-6 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
        >
          Create Presentation
        </button>
      </div>
    );
  }

  const totalMinutes = deck.slides.reduce((sum, s) => sum + (s.estimatedMinutes || 2), 0);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Deck Outline</span>
            <span aria-hidden="true">·</span>
            <span>{deck.tone}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{deck.slides.length} slides</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">~{totalMinutes} min</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-slate-900">
            {deck.title}
          </h1>
          {deck.executiveSummary && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              {deck.executiveSummary}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onAddDeckSlide}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Slide
        </button>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {deck.slides.map((slide, idx) => (
          <div
            key={slide.id}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between hover:bg-slate-50/40 transition-colors"
          >
            <div className="flex flex-1 gap-4 min-w-0">
              <span className="font-mono text-sm font-medium text-slate-400 tabular-nums pt-1">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <input
                    type="text"
                    value={slide.sectionLabel}
                    onChange={(e) =>
                      onUpdateDeckSlideMeta(idx, { sectionLabel: e.target.value })
                    }
                    className="w-36 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                  <select
                    value={slide.layout}
                    onChange={(e) =>
                      onUpdateDeckSlideMeta(idx, { layout: e.target.value as SlideLayout })
                    }
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                  >
                    {LAYOUT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-slate-400 tabular-nums">
                    ~{slide.estimatedMinutes} min
                  </span>
                </div>

                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) => onUpdateDeckSlideMeta(idx, { title: e.target.value })}
                  className="w-full rounded border border-transparent px-1.5 py-0.5 -mx-1.5 font-display text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-600 focus:bg-white focus:outline-none"
                />

                {slide.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-sm text-slate-600 list-disc pl-5">
                    {slide.bullets.slice(0, 3).map((b, bIdx) => (
                      <li key={bIdx} className="truncate">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectDeckSlide(idx)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                Open Slide
              </button>
              <button
                type="button"
                onClick={() => onReorderDeckSlide(idx, -1)}
                disabled={idx === 0}
                title="Move up"
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onReorderDeckSlide(idx, 1)}
                disabled={idx === deck.slides.length - 1}
                title="Move down"
                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteDeckSlide(idx)}
                disabled={deck.slides.length <= 1}
                title="Delete slide"
                className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
