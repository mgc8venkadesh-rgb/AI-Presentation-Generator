import { Slide, SlideThemeId } from '../types/presentation';
import { SLIDE_THEMES } from '../lib/themes';

interface SlideCanvasProps {
  slide: Slide;
  deckTitle: string;
  slideIndex: number;
  totalSlides: number;
  themeId: SlideThemeId;
  mode?: 'stage' | 'presenter';
}

export function SlideCanvas({
  slide,
  deckTitle,
  slideIndex,
  totalSlides,
  themeId,
  mode = 'stage',
}: SlideCanvasProps) {
  const theme = SLIDE_THEMES[themeId] || SLIDE_THEMES.alabaster;
  const isPresenter = mode === 'presenter';

  const titleSize = isPresenter
    ? slide.layout === 'title'
      ? 'text-4xl lg:text-5xl'
      : 'text-2xl lg:text-4xl'
    : slide.layout === 'title'
      ? 'text-2xl sm:text-3xl lg:text-4xl'
      : 'text-xl sm:text-2xl';

  const bodySize = isPresenter ? 'text-base lg:text-lg' : 'text-xs sm:text-sm';
  const padding = isPresenter ? 'p-10 sm:p-14' : 'p-6 sm:p-8 lg:p-10';

  return (
    <div
      className={`relative w-full aspect-video rounded-xl border ${theme.borderColor} ${theme.canvasBg} ${padding} flex flex-col justify-between overflow-hidden select-none`}
    >
      {/* Top header for non-cover slides */}
      {slide.layout !== 'title' && slide.layout !== 'quote' ? (
        <div className="shrink-0">
          <div className="flex items-center gap-3">
            <span
              className="h-0.5 w-6 shrink-0"
              style={{ backgroundColor: theme.swatchHex }}
            />
            <span className={`font-mono text-[11px] font-medium tracking-wide ${theme.accentColor}`}>
              {slide.sectionLabel}
            </span>
          </div>
          <h2
            className={`mt-2 font-display font-semibold tracking-tight ${titleSize} ${theme.titleColor} [text-wrap:balance]`}
          >
            {slide.title}
          </h2>
          {slide.subtitle && slide.layout === 'bullets' && (
            <p className={`mt-1.5 ${bodySize} ${theme.mutedColor} max-w-3xl`}>
              {slide.subtitle}
            </p>
          )}
        </div>
      ) : (
        <div />
      )}

      {/* Main layout content */}
      <div className="my-auto py-3 min-h-0 flex flex-col justify-center">
        {slide.layout === 'title' && (
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-4">
              <span
                className="h-0.5 w-10 shrink-0"
                style={{ backgroundColor: theme.swatchHex }}
              />
              <span className={`font-mono text-xs font-medium tracking-wide ${theme.accentColor}`}>
                {slide.sectionLabel}
              </span>
            </div>
            <h1
              className={`font-display font-bold tracking-tight leading-[1.12] ${titleSize} ${theme.titleColor} [text-wrap:balance]`}
            >
              {slide.title}
            </h1>
            {slide.subtitle && (
              <p
                className={`mt-4 leading-relaxed ${
                  isPresenter ? 'text-lg lg:text-xl' : 'text-sm sm:text-base'
                } ${theme.bodyColor} max-w-2xl`}
              >
                {slide.subtitle}
              </p>
            )}
          </div>
        )}

        {slide.layout === 'quote' && (
          <div className="max-w-3xl mx-auto px-2">
            <span
              className="block font-display text-4xl leading-none mb-2"
              style={{ color: theme.swatchHex }}
              aria-hidden="true"
            >
              “
            </span>
            <blockquote
              className={`font-display font-medium leading-snug tracking-tight ${
                isPresenter ? 'text-2xl lg:text-3xl' : 'text-lg sm:text-2xl'
              } ${theme.titleColor}`}
            >
              {slide.quoteText || slide.title}
            </blockquote>
            {(slide.quoteAuthor || slide.subtitle) && (
              <p className={`mt-4 font-medium ${bodySize} ${theme.accentColor}`}>
                — {slide.quoteAuthor || slide.subtitle}
              </p>
            )}
          </div>
        )}

        {(slide.layout === 'bullets' || slide.layout === 'closing') && (
          <ul className={`space-y-2.5 sm:space-y-3 ${bodySize} ${theme.bodyColor} max-w-3xl`}>
            {slide.bullets.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-3 leading-relaxed">
                <span
                  className="font-mono text-[11px] font-medium tabular-nums pt-1 shrink-0"
                  style={{ color: theme.swatchHex }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {slide.layout === 'two-column' && (
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className={`rounded-lg border ${theme.borderColor} ${theme.surfaceBg} p-4 sm:p-5`}>
              {slide.subtitle && (
                <p className={`mb-2.5 font-display text-xs sm:text-sm font-semibold ${theme.accentColor}`}>
                  {slide.subtitle}
                </p>
              )}
              <ul className={`space-y-2 ${bodySize} ${theme.bodyColor}`}>
                {slide.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-snug">
                    <span
                      className="mt-2 h-1 w-1 rounded-full shrink-0"
                      style={{ backgroundColor: theme.swatchHex }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`rounded-lg border ${theme.borderColor} ${theme.surfaceBg} p-4 sm:p-5`}>
              <p className={`mb-2.5 font-display text-xs sm:text-sm font-semibold ${theme.accentColor}`}>
                {slide.rightColumnTitle || 'Key Implications'}
              </p>
              <ul className={`space-y-2 ${bodySize} ${theme.bodyColor}`}>
                {(slide.rightColumnBullets && slide.rightColumnBullets.length > 0
                  ? slide.rightColumnBullets
                  : ['Supporting insight and strategic execution focus']
                ).map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-snug">
                    <span
                      className="mt-2 h-1 w-1 rounded-full shrink-0"
                      style={{ backgroundColor: theme.swatchHex }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {slide.layout === 'metrics' && (
          <div className="space-y-4">
            <div
              className={`grid gap-3 sm:gap-4 ${
                (slide.metrics?.length || 0) >= 3 ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {(slide.metrics && slide.metrics.length > 0
                ? slide.metrics.slice(0, 3)
                : [
                    { label: 'Primary Metric', value: '—', delta: 'Baseline' },
                    { label: 'Target Impact', value: '—', delta: 'Projected' },
                  ]
              ).map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border ${theme.borderColor} ${theme.surfaceBg} p-3.5 sm:p-5`}
                >
                  <div
                    className={`font-mono font-semibold tabular-nums ${
                      isPresenter ? 'text-3xl lg:text-4xl' : 'text-xl sm:text-2xl'
                    }`}
                    style={{ color: theme.swatchHex }}
                  >
                    {m.value}
                  </div>
                  <div className={`mt-1 font-medium ${bodySize} ${theme.titleColor}`}>
                    {m.label}
                  </div>
                  {m.delta && (
                    <div className={`mt-0.5 text-[11px] ${theme.mutedColor}`}>{m.delta}</div>
                  )}
                </div>
              ))}
            </div>
            {slide.bullets.length > 0 && (
              <ul className={`space-y-1.5 ${bodySize} ${theme.bodyColor}`}>
                {slide.bullets.slice(0, 2).map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1 w-1 rounded-full shrink-0"
                      style={{ backgroundColor: theme.swatchHex }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {slide.layout === 'timeline' && (
          <div
            className={`grid gap-3 sm:gap-4 ${
              (slide.timelineSteps?.length || 0) >= 4
                ? 'grid-cols-4'
                : (slide.timelineSteps?.length || 0) === 3
                  ? 'grid-cols-3'
                  : 'grid-cols-2'
            }`}
          >
            {(slide.timelineSteps && slide.timelineSteps.length > 0
              ? slide.timelineSteps.slice(0, 4)
              : slide.bullets.slice(0, 3).map((b, idx) => ({
                  phase: `Phase ${idx + 1}`,
                  title: b.split(':')[0] || `Step ${idx + 1}`,
                  detail: b,
                }))
            ).map((step, idx) => (
              <div
                key={idx}
                className={`rounded-lg border ${theme.borderColor} ${theme.surfaceBg} p-3 sm:p-4 flex flex-col`}
              >
                <span
                  className="font-mono text-[11px] font-medium tabular-nums"
                  style={{ color: theme.swatchHex }}
                >
                  {step.phase}
                </span>
                <h3
                  className={`mt-1.5 font-display font-semibold ${
                    isPresenter ? 'text-base lg:text-lg' : 'text-xs sm:text-sm'
                  } ${theme.titleColor}`}
                >
                  {step.title}
                </h3>
                <p
                  className={`mt-1.5 leading-snug ${
                    isPresenter ? 'text-sm' : 'text-[11px] sm:text-xs'
                  } ${theme.bodyColor}`}
                >
                  {step.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer hairline */}
      <div
        className={`shrink-0 flex items-center justify-between border-t ${theme.borderColor} pt-2.5 font-mono text-[10px] sm:text-[11px] ${theme.mutedColor}`}
      >
        <span className="truncate max-w-[70%]">{deckTitle}</span>
        <span className="tabular-nums shrink-0">
          {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}
