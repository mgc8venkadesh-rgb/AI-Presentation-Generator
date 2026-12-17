import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import { PresentationDeck } from '../types/presentation';
import { SlideCanvas } from './SlideCanvas';

interface PresenterOverlayProps {
  deck: PresentationDeck;
  initialIndex: number;
  onClose: () => void;
}

export function PresenterOverlay({ deck, initialIndex, onClose }: PresenterOverlayProps) {
  const [index, setIndex] = useState(initialIndex);
  const [showNotes, setShowNotes] = useState(true);

  const slide = deck.slides[index] || deck.slides[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setIndex((prev) => Math.min(deck.slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deck.slides.length, onClose]);

  if (!slide) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Presentation mode"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-semibold text-white truncate">
            {deck.title}
          </span>
          <span className="text-xs text-slate-500" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
            {String(index + 1).padStart(2, '0')} / {String(deck.slides.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {showNotes ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showNotes ? 'Hide Notes' : 'Show Notes'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 min-h-0 overflow-auto">
        <div className="w-full max-w-5xl">
          <SlideCanvas
            slide={slide}
            deckTitle={deck.title}
            slideIndex={index}
            totalSlides={deck.slides.length}
            themeId={deck.themeId}
            mode="presenter"
          />
        </div>
      </div>

      <div className="border-t border-slate-800 bg-slate-900/90 px-6 py-3 shrink-0">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            {showNotes ? (
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300 line-clamp-2">
                <span className="font-medium text-slate-400 mr-2">Speaker notes:</span>
                {slide.speakerNotes || 'No speaker notes for this slide.'}
              </p>
            ) : (
              <span className="text-xs text-slate-500">
                Use Left and Right arrow keys to navigate slides. Press Esc to exit.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
              disabled={index === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => Math.min(deck.slides.length - 1, prev + 1))}
              disabled={index === deck.slides.length - 1}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
