import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import {
  DeckTone,
  OutlineDraft,
  PresentationDeck,
  Slide,
  SlideLayout,
} from './types/presentation';
import { TopicGeneratorView } from './components/TopicGeneratorView';
import { OutlineReviewView } from './components/OutlineReviewView';
import { SlideWorkspaceView } from './components/SlideWorkspaceView';
import { DeckLibraryView } from './components/DeckLibraryView';
import { PresenterOverlay } from './components/PresenterOverlay';
import { SlideCanvas } from './components/SlideCanvas';

type WorkspaceTab = 'create' | 'outline' | 'slides' | 'library';

const STORAGE_KEY = 'slideform_decks_v1';

function loadSavedDecks(): PresentationDeck[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [decks, setDecks] = useState<PresentationDeck[]>(() => loadSavedDecks());
  const [activeDeckId, setActiveDeckId] = useState<string | null>(() => {
    const saved = loadSavedDecks();
    return saved[0]?.id ?? null;
  });
  const [tab, setTab] = useState<WorkspaceTab>('create');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [outlineDraft, setOutlineDraft] = useState<OutlineDraft | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'deck' | 'outline' | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [isPresenting, setIsPresenting] = useState(false);

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
    } catch {
      // Ignore storage quota issues
    }
  }, [decks]);

  const upsertDeck = (deck: PresentationDeck) => {
    setDecks((prev) => {
      const exists = prev.some((d) => d.id === deck.id);
      if (exists) {
        return prev.map((d) => (d.id === deck.id ? deck : d));
      }
      return [deck, ...prev];
    });
    setActiveDeckId(deck.id);
  };

  const postJson = async <T,>(url: string, payload: unknown, timeoutMs = 60000): Promise<T> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        if (res.status === 404) {
          throw new Error(
            'API endpoint not found (404). Make sure the app is deployed with its Node.js server running (npm start) and GEMINI_API_KEY configured—static-only hosting cannot handle /api routes.'
          );
        }
        if (!res.ok) {
          throw new Error(`Request failed (${res.status}). Please try again.`);
        }
        throw new Error('Received an unexpected response from the server.');
      }
      if (!res.ok) {
        if (res.status === 404 && !data.error) {
          throw new Error(
            'API endpoint not found (404). Make sure the app is deployed with its Node.js server running (npm start) and GEMINI_API_KEY configured—static-only hosting cannot handle /api routes.'
          );
        }
        throw new Error(
          typeof data.error === 'string' && data.error
            ? data.error
            : `Request failed (${res.status}).`
        );
      }
      return data as T;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('Generation timed out. Please try again with fewer slides or a shorter prompt.');
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleGenerateFullDeck = async (params: {
    topic: string;
    audience: string;
    tone: DeckTone;
    slideCount: number;
    keyPoints: string;
  }) => {
    setIsGenerating(true);
    setLoadingMode('deck');
    setGenError(null);
    try {
      const data = await postJson<{ deck: PresentationDeck }>('/api/presentations/generate', params);
      upsertDeck(data.deck);
      setOutlineDraft(null);
      setActiveSlideIndex(0);
      setTab('slides');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate presentation.');
    } finally {
      setIsGenerating(false);
      setLoadingMode(null);
    }
  };

  const handleGenerateOutline = async (params: {
    topic: string;
    audience: string;
    tone: DeckTone;
    slideCount: number;
    keyPoints: string;
  }) => {
    setIsGenerating(true);
    setLoadingMode('outline');
    setGenError(null);
    try {
      const data = await postJson<{ outline: OutlineDraft }>('/api/presentations/outline', params);
      setOutlineDraft(data.outline);
      setTab('outline');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to draft slide outline.');
    } finally {
      setIsGenerating(false);
      setLoadingMode(null);
    }
  };

  const handleExpandDraft = async () => {
    if (!outlineDraft) return;
    setIsGenerating(true);
    setLoadingMode('deck');
    setGenError(null);
    try {
      const data = await postJson<{ deck: PresentationDeck }>('/api/presentations/generate', {
        topic: outlineDraft.topic,
        audience: outlineDraft.audience,
        tone: outlineDraft.tone,
        slideCount: outlineDraft.items.length,
        outlineItems: outlineDraft.items,
      });
      const created: PresentationDeck = {
        ...data.deck,
        title: outlineDraft.title || data.deck.title,
      };
      upsertDeck(created);
      setOutlineDraft(null);
      setActiveSlideIndex(0);
      setTab('slides');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to expand outline.');
    } finally {
      setIsGenerating(false);
      setLoadingMode(null);
    }
  };

  const handleRefineSlide = async (slideIndex: number, instruction: string) => {
    if (!activeDeck) return;
    const targetSlide = activeDeck.slides[slideIndex];
    if (!targetSlide) return;

    setIsRefining(true);
    setRefineError(null);
    try {
      const data = await postJson<{ slide: Slide }>('/api/presentations/refine-slide', {
        deckTitle: activeDeck.title,
        topic: activeDeck.topic,
        audience: activeDeck.audience,
        tone: activeDeck.tone,
        slide: targetSlide,
        instruction,
      });
      const updatedSlides = activeDeck.slides.map((s, idx) =>
        idx === slideIndex ? data.slide : s
      );
      upsertDeck({
        ...activeDeck,
        updatedAt: new Date().toISOString(),
        slides: updatedSlides,
      });
    } catch (err) {
      setRefineError(err instanceof Error ? err.message : 'Failed to refine slide.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleReorderDeckSlide = (index: number, direction: -1 | 1) => {
    if (!activeDeck) return;
    const target = index + direction;
    if (target < 0 || target >= activeDeck.slides.length) return;
    const copy = [...activeDeck.slides];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    upsertDeck({
      ...activeDeck,
      updatedAt: new Date().toISOString(),
      slides: copy.map((s, i) => ({ ...s, order: i + 1 })),
    });
  };

  const handleDeleteDeckSlide = (index: number) => {
    if (!activeDeck || activeDeck.slides.length <= 1) return;
    const nextSlides = activeDeck.slides
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, order: i + 1 }));
    upsertDeck({
      ...activeDeck,
      updatedAt: new Date().toISOString(),
      slides: nextSlides,
    });
    setActiveSlideIndex((prev) => Math.min(prev, nextSlides.length - 1));
  };

  const handleAddDeckSlide = () => {
    if (!activeDeck) return;
    const newSlide: Slide = {
      id: `slide_${Date.now().toString(36)}`,
      order: activeDeck.slides.length + 1,
      layout: 'bullets',
      sectionLabel: 'New Section',
      title: 'Key Supporting Point',
      subtitle: 'Add a concise framing sentence',
      bullets: [
        'First supporting argument or evidence',
        'Second practical takeaway for the audience',
        'Clear action item or decision',
      ],
      visualNote: 'Clean structured bullets with generous whitespace.',
      speakerNotes: 'Introduce the core idea and highlight the key takeaway.',
      estimatedMinutes: 2,
    };
    upsertDeck({
      ...activeDeck,
      updatedAt: new Date().toISOString(),
      slides: [...activeDeck.slides, newSlide],
    });
  };

  const handleUpdateDeckSlideMeta = (
    index: number,
    patch: { title?: string; sectionLabel?: string; layout?: SlideLayout }
  ) => {
    if (!activeDeck) return;
    upsertDeck({
      ...activeDeck,
      updatedAt: new Date().toISOString(),
      slides: activeDeck.slides.map((s, idx) => (idx === index ? { ...s, ...patch } : s)),
    });
  };

  const handleDuplicateDeck = (deck: PresentationDeck) => {
    const now = new Date().toISOString();
    const copy: PresentationDeck = {
      ...deck,
      id: `deck_${Date.now().toString(36)}`,
      title: `${deck.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
      slides: deck.slides.map((s) => ({
        ...s,
        id: `slide_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      })),
    };
    upsertDeck(copy);
    setActiveSlideIndex(0);
    setTab('slides');
  };

  const handleDeleteDeck = (id: string) => {
    setDecks((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDeckId === id) {
        setActiveDeckId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <div className="no-print flex flex-1 flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab('create')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Slideform
          </button>

          {/* Zone 2: 4 clean single-line nav links */}
          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Workspace views">
            {(
              [
                { id: 'create', label: 'Create' },
                { id: 'outline', label: 'Outline' },
                { id: 'slides', label: 'Slides' },
                { id: 'library', label: 'Library' },
              ] as { id: WorkspaceTab; label: string }[]
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-slate-900'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-3.5 h-0.5 bg-blue-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {activeDeck ? (
              <button
                type="button"
                onClick={() => setIsPresenting(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                Present
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTab('create')}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                New Deck
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {tab === 'create' && (
          <TopicGeneratorView
            onGenerateFullDeck={handleGenerateFullDeck}
            onGenerateOutline={handleGenerateOutline}
            isGenerating={isGenerating}
            loadingMode={loadingMode}
            error={genError}
            recentDeckCount={decks.length}
            onOpenLibrary={() => setTab('library')}
          />
        )}

        {tab === 'outline' && (
          <OutlineReviewView
            mode={outlineDraft ? 'draft' : 'deck'}
            draft={outlineDraft}
            deck={activeDeck}
            onUpdateDraft={setOutlineDraft}
            onExpandDraft={handleExpandDraft}
            onSelectDeckSlide={(idx) => {
              setActiveSlideIndex(idx);
              setTab('slides');
            }}
            onReorderDeckSlide={handleReorderDeckSlide}
            onDeleteDeckSlide={handleDeleteDeckSlide}
            onAddDeckSlide={handleAddDeckSlide}
            onUpdateDeckSlideMeta={handleUpdateDeckSlideMeta}
            isGenerating={isGenerating}
            error={genError}
            onBackToCreate={() => setTab('create')}
          />
        )}

        {tab === 'slides' &&
          (activeDeck ? (
            <SlideWorkspaceView
              deck={activeDeck}
              activeSlideIndex={activeSlideIndex}
              onSelectSlide={setActiveSlideIndex}
              onUpdateDeck={upsertDeck}
              onRefineSlide={handleRefineSlide}
              isRefining={isRefining}
              refineError={refineError}
            />
          ) : (
            <div className="mx-auto max-w-3xl px-6 py-20 text-center">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                No presentation open
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Generate a presentation from a topic or open a saved deck from your library.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setTab('create')}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Create Presentation
                </button>
                {decks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTab('library')}
                    className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Open Library
                  </button>
                )}
              </div>
            </div>
          ))}

        {tab === 'library' && (
          <DeckLibraryView
            decks={decks}
            activeDeckId={activeDeckId}
            onOpenDeck={(deck) => {
              setActiveDeckId(deck.id);
              setOutlineDraft(null);
              setActiveSlideIndex(0);
              setTab('slides');
            }}
            onDuplicateDeck={handleDuplicateDeck}
            onDeleteDeck={handleDeleteDeck}
            onCreateNew={() => setTab('create')}
          />
        )}
      </div>

      {isPresenting && activeDeck && (
        <PresenterOverlay
          deck={activeDeck}
          initialIndex={activeSlideIndex}
          onClose={() => setIsPresenting(false)}
        />
      )}
      </div>

      {/* Hidden print-ready slide pages */}
      {activeDeck && (
        <div className="hidden print:block print-deck">
          {activeDeck.slides.map((s, idx) => (
            <div key={s.id} className="print-slide-page p-4">
              <SlideCanvas
                slide={s}
                deckTitle={activeDeck.title}
                slideIndex={idx}
                totalSlides={activeDeck.slides.length}
                themeId={activeDeck.themeId}
                mode="presenter"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
