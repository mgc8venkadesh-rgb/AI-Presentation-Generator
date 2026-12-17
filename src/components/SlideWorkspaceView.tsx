import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Loader2,
  Plus,
  Printer,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  PresentationDeck,
  Slide,
  SlideLayout,
  SlideThemeId,
} from '../types/presentation';
import { THEME_LIST } from '../lib/themes';
import {
  copyToClipboard,
  deckToMarkdown,
  deckToStandaloneHtml,
  triggerFileDownload,
} from '../lib/exportDeck';
import { exportDeckToPdf } from '../lib/exportPdf';
import { SlideCanvas } from './SlideCanvas';

interface SlideWorkspaceViewProps {
  deck: PresentationDeck;
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onUpdateDeck: (updated: PresentationDeck) => void;
  onRefineSlide: (slideIndex: number, instruction: string) => Promise<void>;
  isRefining: boolean;
  refineError: string | null;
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

const QUICK_REFINEMENTS = [
  'Make bullets sharper and more concise',
  'Convert to metrics slide with concrete KPIs',
  'Convert to two-column comparison',
  'Expand speaker notes with a real-world example',
];

export function SlideWorkspaceView({
  deck,
  activeSlideIndex,
  onSelectSlide,
  onUpdateDeck,
  onRefineSlide,
  isRefining,
  refineError,
}: SlideWorkspaceViewProps) {
  const [refinePrompt, setRefinePrompt] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [printSheetOpen, setPrintSheetOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  const safeIndex = Math.min(Math.max(0, activeSlideIndex), Math.max(0, deck.slides.length - 1));
  const slide = deck.slides[safeIndex];
  const totalMinutes = deck.slides.reduce((acc, s) => acc + (s.estimatedMinutes || 2), 0);

  if (!slide) return null;

  const updateSlide = (patch: Partial<Slide>) => {
    const nextSlides = deck.slides.map((s, idx) =>
      idx === safeIndex ? { ...s, ...patch } : s
    );
    onUpdateDeck({
      ...deck,
      updatedAt: new Date().toISOString(),
      slides: nextSlides,
    });
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= deck.slides.length) return;
    const copy = [...deck.slides];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onUpdateDeck({
      ...deck,
      updatedAt: new Date().toISOString(),
      slides: copy.map((s, i) => ({ ...s, order: i + 1 })),
    });
    if (idx === safeIndex) onSelectSlide(target);
    else if (target === safeIndex) onSelectSlide(idx);
  };

  const deleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) return;
    const nextSlides = deck.slides
      .filter((_, i) => i !== idx)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onUpdateDeck({
      ...deck,
      updatedAt: new Date().toISOString(),
      slides: nextSlides,
    });
    onSelectSlide(Math.min(safeIndex, nextSlides.length - 1));
  };

  const addSlide = () => {
    const newSlide: Slide = {
      id: `slide_${Date.now().toString(36)}`,
      order: deck.slides.length + 1,
      layout: 'bullets',
      sectionLabel: 'New Section',
      title: 'Supporting Takeaway',
      subtitle: 'Frame the central argument for this slide',
      bullets: [
        'Primary insight backed by concrete context',
        'Key operational or strategic implication',
        'Next decision required from the audience',
      ],
      visualNote: 'Clean structured hierarchy with balanced negative space.',
      speakerNotes: 'Walk through each takeaway clearly and pause for questions.',
      estimatedMinutes: 2,
    };
    const nextSlides = [...deck.slides, newSlide];
    onUpdateDeck({
      ...deck,
      updatedAt: new Date().toISOString(),
      slides: nextSlides,
    });
    onSelectSlide(nextSlides.length - 1);
  };

  const handleRefineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refinePrompt.trim() || isRefining) return;
    await onRefineSlide(safeIndex, refinePrompt);
    setRefinePrompt('');
  };

  const slug = deck.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'presentation';

  const handleDownload = (filename: string, content: string, mimeType: string) => {
    triggerFileDownload(filename, content, mimeType);
    setExportFeedback(`Download initiated for ${filename}. If your browser preview blocks file downloads, use Copy or open the app in a new tab.`);
  };

  const handleDownloadPdf = () => {
    try {
      exportDeckToPdf(deck, `${slug}.pdf`);
      setExportFeedback(`PDF generated and download initiated for ${slug}.pdf.`);
    } catch (err) {
      setExportFeedback(err instanceof Error ? err.message : 'Unable to generate PDF.');
    }
  };

  const handleCopy = async (label: string, content: string) => {
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopiedFormat(label);
      setExportFeedback(`${label} copied to clipboard.`);
      window.setTimeout(() => setCopiedFormat((curr) => (curr === label ? null : curr)), 2500);
    } else {
      setExportFeedback('Unable to access clipboard in this browser context.');
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-65px)]">
      {/* Workspace sub-toolbar */}
      <div className="border-b border-slate-200 bg-white px-6 py-3">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={deck.title}
              onChange={(e) =>
                onUpdateDeck({
                  ...deck,
                  title: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              aria-label="Presentation title"
              className="w-full max-w-xl bg-transparent font-display text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 rounded px-1 -mx-1"
            />
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{deck.tone}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[260px]">{deck.audience}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{deck.slides.length} slides</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">~{totalMinutes} min</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {/* Theme switcher */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Slide theme">
              <span className="text-xs text-slate-500 mr-1 hidden sm:inline">Theme</span>
              {THEME_LIST.map((theme) => {
                const active = deck.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.name}
                    onClick={() =>
                      onUpdateDeck({
                        ...deck,
                        themeId: theme.id as SlideThemeId,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: theme.bgHex }}
                    />
                    <span className="hidden md:inline">{theme.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {/* Export button */}
            <button
              type="button"
              onClick={() => {
                setExportFeedback(null);
                setExportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Export Modal */}
      {exportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Export presentation"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Export Presentation
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Download a file, generate a multi-page PDF, or copy formatted content.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close export modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">Presentation PDF</p>
                  <p className="text-xs text-slate-500">
                    Multi-page 16:9 PDF file ready to share or present (.pdf)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      setPrintSheetOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Sheet View
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save PDF
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">Standalone HTML Deck</p>
                  <p className="text-xs text-slate-500">
                    Self-contained browser slideshow with keyboard navigation (.html)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy('HTML', deckToStandaloneHtml(deck))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {copiedFormat === 'HTML' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownload(
                        `${slug}.html`,
                        deckToStandaloneHtml(deck),
                        'text/html;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">Outline & Speaker Notes</p>
                  <p className="text-xs text-slate-500">
                    Clean Markdown document with all slides and notes (.md)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy('Markdown', deckToMarkdown(deck))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {copiedFormat === 'Markdown' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownload(
                        `${slug}.md`,
                        deckToMarkdown(deck),
                        'text/markdown;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">Structured Deck Data</p>
                  <p className="text-xs text-slate-500">
                    Full slide schema and metadata (.json)
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy('JSON', JSON.stringify(deck, null, 2))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {copiedFormat === 'JSON' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownload(
                        `${slug}.json`,
                        JSON.stringify(deck, null, 2),
                        'application/json;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>
            </div>

            {exportFeedback && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                {exportFeedback}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable All-Slides Sheet Overlay */}
      {printSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-slate-100"
          role="dialog"
          aria-modal="true"
          aria-label="All slides sheet view"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-3 shrink-0">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {deck.title} — All Slides ({deck.slides.length})
              </h2>
              <p className="text-xs text-slate-500">
                Review every slide in sequence, save as PDF, or use Ctrl+P / Cmd+P to print.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Save PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setPrintSheetOpen(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="mx-auto max-w-4xl space-y-8">
              {deck.slides.map((s, idx) => (
                <div key={s.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      Slide {String(idx + 1).padStart(2, '0')} · {s.sectionLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSlide(idx);
                        setPrintSheetOpen(false);
                      }}
                      className="font-medium text-blue-700 hover:text-blue-800"
                    >
                      Edit Slide
                    </button>
                  </div>
                  <SlideCanvas
                    slide={s}
                    deckTitle={deck.title}
                    slideIndex={idx}
                    totalSlides={deck.slides.length}
                    themeId={deck.themeId}
                    mode="presenter"
                  />
                  {s.speakerNotes && (
                    <p className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-800 mr-1.5">Speaker notes:</span>
                      {s.speakerNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main 3-column studio grid */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left slide outline list */}
        <aside className="border-b lg:border-b-0 lg:border-r border-slate-200 bg-white lg:col-span-3 xl:col-span-2 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-xs font-semibold text-slate-700">Slide Outline</span>
            <button
              type="button"
              onClick={addSlide}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[300px] lg:max-h-[calc(100vh-180px)]">
            {deck.slides.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <div
                  key={item.id}
                  className={`group flex items-start justify-between gap-2 px-3 py-3 transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSlide(idx)}
                    className="flex flex-1 items-start gap-2.5 text-left min-w-0"
                  >
                    <span
                      className={`font-mono text-xs tabular-nums pt-0.5 shrink-0 ${
                        isSelected ? 'font-semibold text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium truncate ${
                          isSelected ? 'text-blue-900' : 'text-slate-800'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                        {item.sectionLabel} · {item.layout}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, -1)}
                      disabled={idx === 0}
                      title="Move slide up"
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-25"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSlide(idx, 1)}
                      disabled={idx === deck.slides.length - 1}
                      title="Move slide down"
                      className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-25"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSlide(idx)}
                      disabled={deck.slides.length <= 1}
                      title="Delete slide"
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-25"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center 16:9 Stage + Speaker Notes */}
        <main className="lg:col-span-5 xl:col-span-6 bg-slate-50/70 p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Slide {String(safeIndex + 1).padStart(2, '0')} of{' '}
              {String(deck.slides.length).padStart(2, '0')}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectSlide(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => onSelectSlide(Math.min(deck.slides.length - 1, safeIndex + 1))}
                disabled={safeIndex === deck.slides.length - 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <SlideCanvas
            slide={slide}
            deckTitle={deck.title}
            slideIndex={safeIndex}
            totalSlides={deck.slides.length}
            themeId={deck.themeId}
          />

          {/* Speaker Notes & Visual Direction */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="speaker-notes"
                  className="text-xs font-semibold text-slate-800"
                >
                  Speaker Notes
                </label>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  ~{slide.estimatedMinutes} min talking time
                </span>
              </div>
              <textarea
                id="speaker-notes"
                rows={3}
                value={slide.speakerNotes}
                onChange={(e) => updateSlide({ speakerNotes: e.target.value })}
                placeholder="Write talking points for presenting this slide..."
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="border-t border-slate-100 pt-3">
              <label
                htmlFor="visual-note"
                className="block text-xs font-semibold text-slate-700"
              >
                Visual & Diagram Direction
              </label>
              <input
                id="visual-note"
                type="text"
                value={slide.visualNote}
                onChange={(e) => updateSlide({ visualNote: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-600 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </main>

        {/* Right Slide Content & AI Refinement Inspector */}
        <aside className="border-t lg:border-t-0 lg:border-l border-slate-200 bg-white lg:col-span-4 p-5 space-y-6 overflow-y-auto lg:max-h-[calc(100vh-130px)]">
          {/* AI Refine Slide */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <Wand2 className="h-3.5 w-3.5 text-blue-700" />
              <span>Refine This Slide with AI</span>
            </div>

            <form onSubmit={handleRefineSubmit} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={refinePrompt}
                onChange={(e) => setRefinePrompt(e.target.value)}
                disabled={isRefining}
                placeholder="e.g., Add a 3-step rollout plan or tighten copy"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!refinePrompt.trim() || isRefining}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isRefining ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Refining Slide...
                  </>
                ) : (
                  'Apply AI Revision'
                )}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {QUICK_REFINEMENTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isRefining}
                  onClick={() => onRefineSlide(safeIndex, preset)}
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:border-blue-500 hover:text-blue-700 disabled:opacity-50"
                >
                  {preset}
                </button>
              ))}
            </div>

            {refineError && (
              <p className="mt-2.5 text-xs text-red-700" role="alert">
                {refineError}
              </p>
            )}
          </div>

          {/* Direct Field Editors */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Slide Content Editor
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  Layout
                </label>
                <select
                  value={slide.layout}
                  onChange={(e) => updateSlide({ layout: e.target.value as SlideLayout })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  Section Label
                </label>
                <input
                  type="text"
                  value={slide.sectionLabel}
                  onChange={(e) => updateSlide({ sectionLabel: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600">
                Slide Title
              </label>
              <input
                type="text"
                value={slide.title}
                onChange={(e) => updateSlide({ title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600">
                Subtitle / Left Column Label
              </label>
              <input
                type="text"
                value={slide.subtitle || ''}
                onChange={(e) => updateSlide({ subtitle: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {slide.layout === 'quote' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Quote Text
                  </label>
                  <textarea
                    rows={3}
                    value={slide.quoteText || ''}
                    onChange={(e) => updateSlide({ quoteText: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Attribution
                  </label>
                  <input
                    type="text"
                    value={slide.quoteAuthor || ''}
                    onChange={(e) => updateSlide({ quoteAuthor: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </>
            )}

            {slide.layout === 'metrics' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">Metrics</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSlide({
                        metrics: [
                          ...(slide.metrics || []),
                          { label: 'New Metric', value: '0%', delta: 'Target' },
                        ],
                      })
                    }
                    className="text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    + Add metric
                  </button>
                </div>
                {(slide.metrics || []).map((m, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={m.value}
                      onChange={(e) => {
                        const copy = [...(slide.metrics || [])];
                        copy[idx] = { ...copy[idx], value: e.target.value };
                        updateSlide({ metrics: copy });
                      }}
                      placeholder="Value"
                      className="col-span-3 rounded border border-slate-200 px-2 py-1 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => {
                        const copy = [...(slide.metrics || [])];
                        copy[idx] = { ...copy[idx], label: e.target.value };
                        updateSlide({ metrics: copy });
                      }}
                      placeholder="Label"
                      className="col-span-5 rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={m.delta || ''}
                      onChange={(e) => {
                        const copy = [...(slide.metrics || [])];
                        copy[idx] = { ...copy[idx], delta: e.target.value };
                        updateSlide({ metrics: copy });
                      }}
                      placeholder="Delta"
                      className="col-span-3 rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSlide({
                          metrics: (slide.metrics || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {slide.layout === 'timeline' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">
                    Timeline Phases
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSlide({
                        timelineSteps: [
                          ...(slide.timelineSteps || []),
                          {
                            phase: `Phase ${(slide.timelineSteps?.length || 0) + 1}`,
                            title: 'Milestone',
                            detail: 'Key deliverable',
                          },
                        ],
                      })
                    }
                    className="text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    + Add phase
                  </button>
                </div>
                {(slide.timelineSteps || []).map((step, idx) => (
                  <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 p-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={step.phase}
                        onChange={(e) => {
                          const copy = [...(slide.timelineSteps || [])];
                          copy[idx] = { ...copy[idx], phase: e.target.value };
                          updateSlide({ timelineSteps: copy });
                        }}
                        className="w-24 rounded border border-slate-200 px-2 py-1 font-mono text-[11px]"
                      />
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => {
                          const copy = [...(slide.timelineSteps || [])];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          updateSlide({ timelineSteps: copy });
                        }}
                        className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateSlide({
                            timelineSteps: (slide.timelineSteps || []).filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={step.detail}
                      onChange={(e) => {
                        const copy = [...(slide.timelineSteps || [])];
                        copy[idx] = { ...copy[idx], detail: e.target.value };
                        updateSlide({ timelineSteps: copy });
                      }}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs text-slate-600"
                    />
                  </div>
                ))}
              </div>
            )}

            {slide.layout !== 'title' && slide.layout !== 'quote' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">
                    {slide.layout === 'two-column' ? 'Left Column Points' : 'Bullet Points'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSlide({ bullets: [...slide.bullets, 'New key point'] })
                    }
                    className="text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    + Add point
                  </button>
                </div>

                {slide.bullets.map((bullet, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <textarea
                      rows={2}
                      value={bullet}
                      onChange={(e) => {
                        const copy = [...slide.bullets];
                        copy[idx] = e.target.value;
                        updateSlide({ bullets: copy });
                      }}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSlide({
                          bullets: slide.bullets.filter((_, i) => i !== idx),
                        })
                      }
                      className="mt-1.5 rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {slide.layout === 'two-column' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Right Column Title
                  </label>
                  <input
                    type="text"
                    value={slide.rightColumnTitle || ''}
                    onChange={(e) => updateSlide({ rightColumnTitle: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">
                    Right Column Points
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSlide({
                        rightColumnBullets: [
                          ...(slide.rightColumnBullets || []),
                          'New comparison point',
                        ],
                      })
                    }
                    className="text-[11px] font-medium text-blue-700 hover:text-blue-800"
                  >
                    + Add point
                  </button>
                </div>
                {(slide.rightColumnBullets || []).map((bullet, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <textarea
                      rows={2}
                      value={bullet}
                      onChange={(e) => {
                        const copy = [...(slide.rightColumnBullets || [])];
                        copy[idx] = e.target.value;
                        updateSlide({ rightColumnBullets: copy });
                      }}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSlide({
                          rightColumnBullets: (slide.rightColumnBullets || []).filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="mt-1.5 rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
