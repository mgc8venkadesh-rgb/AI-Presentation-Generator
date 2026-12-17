import { useState } from 'react';
import { ArrowRight, Layers, ListOrdered, Loader2 } from 'lucide-react';
import { DeckTone } from '../types/presentation';

interface TopicGeneratorViewProps {
  onGenerateFullDeck: (params: {
    topic: string;
    audience: string;
    tone: DeckTone;
    slideCount: number;
    keyPoints: string;
  }) => Promise<void>;
  onGenerateOutline: (params: {
    topic: string;
    audience: string;
    tone: DeckTone;
    slideCount: number;
    keyPoints: string;
  }) => Promise<void>;
  isGenerating: boolean;
  loadingMode: 'deck' | 'outline' | null;
  error: string | null;
  recentDeckCount: number;
  onOpenLibrary: () => void;
}

const TONES: DeckTone[] = ['Executive', 'Technical', 'Storytelling', 'Educational', 'Persuasive'];
const SLIDE_COUNTS = [5, 8, 10, 12];

const SAMPLE_PROMPTS: {
  topic: string;
  audience: string;
  tone: DeckTone;
  slideCount: number;
  keyPoints: string;
}[] = [
  {
    topic: 'Q3 Product Roadmap & AI Workflow Automation',
    audience: 'Executive leadership & product heads',
    tone: 'Executive',
    slideCount: 8,
    keyPoints: 'Focus on customer retention impact, engineering milestones, and Q4 readiness metrics.',
  },
  {
    topic: 'Grid-Scale Battery Storage Economics in 2027',
    audience: 'Clean energy investors & institutional partners',
    tone: 'Persuasive',
    slideCount: 8,
    keyPoints: 'Cover LCOE trends, 4-hour vs 8-hour duration economics, and regional deployment timeline.',
  },
  {
    topic: 'Zero-Trust Architecture Migration Blueprint',
    audience: 'Platform engineering & security teams',
    tone: 'Technical',
    slideCount: 10,
    keyPoints: 'Identity-aware proxies, workload attestation, phased rollout without downtime.',
  },
  {
    topic: 'How Typography Shapes Reader Trust & Comprehension',
    audience: 'Designers, writers, and editorial leads',
    tone: 'Educational',
    slideCount: 6,
    keyPoints: 'Hierarchy, optical sizing, measure length, and contrast ratios.',
  },
];

export function TopicGeneratorView({
  onGenerateFullDeck,
  onGenerateOutline,
  isGenerating,
  loadingMode,
  error,
  recentDeckCount,
  onOpenLibrary,
}: TopicGeneratorViewProps) {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Executive leadership & stakeholders');
  const [tone, setTone] = useState<DeckTone>('Executive');
  const [slideCount, setSlideCount] = useState<number>(8);
  const [keyPoints, setKeyPoints] = useState('');

  const handleSubmitDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || isGenerating) return;
    await onGenerateFullDeck({ topic, audience, tone, slideCount, keyPoints });
  };

  const handleDraftOutline = async () => {
    if (!topic.trim() || isGenerating) return;
    await onGenerateOutline({ topic, audience, tone, slideCount, keyPoints });
  };

  const applySample = (sample: (typeof SAMPLE_PROMPTS)[number]) => {
    setTopic(sample.topic);
    setAudience(sample.audience);
    setTone(sample.tone);
    setSlideCount(sample.slideCount);
    setKeyPoints(sample.keyPoints);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 lg:py-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <div className="mb-8">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              Presentation Studio
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
              Turn any topic into a structured slide outline and complete deck
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
              Describe your subject, audience, and tone. Draft a customizable slide outline first or generate the full deck with layouts, quantitative frames, and speaker notes in one pass.
            </p>
          </div>

          <form
            onSubmit={handleSubmitDeck}
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="deck-topic"
                  className="block text-sm font-medium text-slate-900"
                >
                  Presentation topic
                </label>
                <textarea
                  id="deck-topic"
                  rows={3}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Launching an enterprise AI observability platform for financial services"
                  disabled={isGenerating}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="deck-audience"
                    className="block text-sm font-medium text-slate-900"
                  >
                    Target audience
                  </label>
                  <input
                    id="deck-audience"
                    type="text"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="e.g., Series A investors, Engineering team"
                    disabled={isGenerating}
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60"
                  />
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-900">
                    Slide count
                  </span>
                  <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
                    {SLIDE_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => setSlideCount(count)}
                        className={`rounded-md px-2 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                          slideCount === count
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {count} slides
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-900">
                  Narrative tone
                </span>
                <div className="mt-2 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                  {TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setTone(t)}
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        tone === t
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="deck-keypoints"
                  className="block text-sm font-medium text-slate-900"
                >
                  Key points or constraints <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <textarea
                  id="deck-keypoints"
                  rows={2}
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  placeholder="Include specific metrics, phases, comparisons, or takeaways you want covered..."
                  disabled={isGenerating}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:opacity-60"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={!topic.trim() || isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {loadingMode === 'deck' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating Presentation...
                    </>
                  ) : (
                    <>
                      <Layers className="h-4 w-4" />
                      Generate Full Deck
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDraftOutline}
                  disabled={!topic.trim() || isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {loadingMode === 'outline' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Drafting Outline...
                    </>
                  ) : (
                    <>
                      <ListOrdered className="h-4 w-4" />
                      Draft Outline First
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Sample Topics
              </h2>
              <span className="text-xs text-slate-500">Click to prefill</span>
            </div>
            <div className="divide-y divide-slate-100">
              {SAMPLE_PROMPTS.map((sample, idx) => (
                <button
                  key={sample.topic}
                  type="button"
                  onClick={() => applySample(sample)}
                  disabled={isGenerating}
                  className="group flex w-full items-start justify-between gap-4 py-3.5 text-left transition-colors hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20 rounded-md px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums text-slate-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sample.tone}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{sample.slideCount} slides</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900 group-hover:text-blue-700 transition-colors">
                      {sample.topic}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              How it structures your deck
            </h2>
            <ol className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-medium text-blue-700 tabular-nums pt-0.5">01.</span>
                <span>Maps a narrative arc across title, metrics, two-column comparisons, timelines, and closing slides.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-medium text-blue-700 tabular-nums pt-0.5">02.</span>
                <span>Writes concise, scannable slide copy paired with practical presenter speaker notes.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-medium text-blue-700 tabular-nums pt-0.5">03.</span>
                <span>Lets you edit every outline item, refine any slide with AI, switch themes, and export to HTML or Markdown.</span>
              </li>
            </ol>

            {recentDeckCount > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  {recentDeckCount} saved {recentDeckCount === 1 ? 'presentation' : 'presentations'} in your library
                </span>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  Open Library
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
