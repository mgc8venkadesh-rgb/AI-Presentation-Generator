import { PresentationDeck } from '../types/presentation';
import { SLIDE_THEMES } from './themes';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function deckToMarkdown(deck: PresentationDeck): string {
  const lines: string[] = [
    `# ${deck.title}`,
    deck.subtitle ? `> ${deck.subtitle}` : '',
    '',
    `Audience: ${deck.audience} · Tone: ${deck.tone} · Slides: ${deck.slides.length}`,
    '',
    deck.executiveSummary ? `## Executive Summary\n${deck.executiveSummary}\n` : '',
    '---',
    '',
  ];

  deck.slides.forEach((slide, idx) => {
    lines.push(`## ${String(idx + 1).padStart(2, '0')}. ${slide.title}`);
    lines.push(`*${slide.sectionLabel} · Layout: ${slide.layout} · ~${slide.estimatedMinutes} min*`);
    if (slide.subtitle) {
      lines.push(`\n${slide.subtitle}`);
    }
    if (slide.layout === 'two-column') {
      lines.push('\n**Left Column**');
      slide.bullets.forEach((b) => lines.push(`- ${b}`));
      lines.push(`\n**${slide.rightColumnTitle || 'Right Column'}**`);
      (slide.rightColumnBullets || []).forEach((b) => lines.push(`- ${b}`));
    } else if (slide.layout === 'metrics' && slide.metrics?.length) {
      lines.push('');
      slide.metrics.forEach((m) =>
        lines.push(`- **${m.value}** — ${m.label}${m.delta ? ` (${m.delta})` : ''}`)
      );
      if (slide.bullets.length) {
        lines.push('');
        slide.bullets.forEach((b) => lines.push(`- ${b}`));
      }
    } else if (slide.layout === 'timeline' && slide.timelineSteps?.length) {
      lines.push('');
      slide.timelineSteps.forEach((s) =>
        lines.push(`1. **${s.phase}: ${s.title}** — ${s.detail}`)
      );
    } else if (slide.layout === 'quote' && slide.quoteText) {
      lines.push(`\n> "${slide.quoteText}"`);
      if (slide.quoteAuthor) lines.push(`> — ${slide.quoteAuthor}`);
    } else if (slide.bullets.length) {
      lines.push('');
      slide.bullets.forEach((b) => lines.push(`- ${b}`));
    }

    if (slide.visualNote) {
      lines.push(`\n**Visual Direction:** ${slide.visualNote}`);
    }
    if (slide.speakerNotes) {
      lines.push(`\n**Speaker Notes:** ${slide.speakerNotes}`);
    }
    lines.push('\n---\n');
  });

  return lines.filter((l) => l !== undefined).join('\n');
}

export function deckToStandaloneHtml(deck: PresentationDeck): string {
  const theme = SLIDE_THEMES[deck.themeId] || SLIDE_THEMES.alabaster;
  const textHex = theme.isDark ? '#F8FAFC' : '#0F172A';
  const bodyHex = theme.isDark ? '#CBD5E1' : '#334155';
  const mutedHex = theme.isDark ? '#94A3B8' : '#64748B';
  const surfaceHex = theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.03)';
  const borderHex = theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)';

  const slidesHtml = deck.slides
    .map((slide, idx) => {
      let bodyHtml = '';
      if (slide.layout === 'title') {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;justify-content:center;height:100%;">
            <div style="font-family:monospace;font-size:13px;letter-spacing:0.06em;color:${theme.swatchHex};margin-bottom:20px;">${escapeHtml(slide.sectionLabel)}</div>
            <h1 style="font-size:54px;line-height:1.1;margin:0 0 20px 0;color:${textHex};">${escapeHtml(slide.title)}</h1>
            ${slide.subtitle ? `<p style="font-size:22px;line-height:1.5;color:${bodyHex};max-width:780px;margin:0;">${escapeHtml(slide.subtitle)}</p>` : ''}
          </div>`;
      } else if (slide.layout === 'metrics' && slide.metrics?.length) {
        const cards = slide.metrics
          .map(
            (m) => `
            <div style="padding:24px;border:1px solid ${borderHex};border-radius:12px;background:${surfaceHex};">
              <div style="font-family:monospace;font-size:38px;font-weight:700;color:${theme.swatchHex};margin-bottom:8px;">${escapeHtml(m.value)}</div>
              <div style="font-size:15px;font-weight:600;color:${textHex};">${escapeHtml(m.label)}</div>
              ${m.delta ? `<div style="font-size:13px;color:${mutedHex};margin-top:6px;">${escapeHtml(m.delta)}</div>` : ''}
            </div>`
          )
          .join('');
        bodyHtml = `
          <div style="display:grid;grid-template-columns:repeat(${Math.min(3, slide.metrics.length)},1fr);gap:20px;margin-top:28px;">${cards}</div>
          ${slide.bullets.length ? `<ul style="margin-top:28px;padding-left:20px;color:${bodyHex};font-size:18px;line-height:1.7;">${slide.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
        `;
      } else if (slide.layout === 'two-column') {
        bodyHtml = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:28px;">
            <div style="padding:24px;border:1px solid ${borderHex};border-radius:12px;background:${surfaceHex};">
              <ul style="margin:0;padding-left:18px;color:${bodyHex};font-size:18px;line-height:1.7;">${slide.bullets.map((b) => `<li style="margin-bottom:10px;">${escapeHtml(b)}</li>`).join('')}</ul>
            </div>
            <div style="padding:24px;border:1px solid ${borderHex};border-radius:12px;background:${surfaceHex};">
              ${slide.rightColumnTitle ? `<div style="font-weight:600;font-size:18px;color:${theme.swatchHex};margin-bottom:12px;">${escapeHtml(slide.rightColumnTitle)}</div>` : ''}
              <ul style="margin:0;padding-left:18px;color:${bodyHex};font-size:18px;line-height:1.7;">${(slide.rightColumnBullets || []).map((b) => `<li style="margin-bottom:10px;">${escapeHtml(b)}</li>`).join('')}</ul>
            </div>
          </div>`;
      } else if (slide.layout === 'timeline' && slide.timelineSteps?.length) {
        const steps = slide.timelineSteps
          .map(
            (s) => `
            <div style="padding:20px;border:1px solid ${borderHex};border-radius:12px;background:${surfaceHex};">
              <div style="font-family:monospace;font-size:12px;color:${theme.swatchHex};margin-bottom:8px;">${escapeHtml(s.phase)}</div>
              <div style="font-weight:600;font-size:18px;color:${textHex};margin-bottom:8px;">${escapeHtml(s.title)}</div>
              <div style="font-size:15px;line-height:1.5;color:${bodyHex};">${escapeHtml(s.detail)}</div>
            </div>`
          )
          .join('');
        bodyHtml = `<div style="display:grid;grid-template-columns:repeat(${Math.min(4, slide.timelineSteps.length)},1fr);gap:16px;margin-top:32px;">${steps}</div>`;
      } else if (slide.layout === 'quote' && slide.quoteText) {
        bodyHtml = `
          <div style="display:flex;flex-direction:column;justify-content:center;height:100%;max-width:860px;">
            <blockquote style="font-size:34px;line-height:1.35;margin:0 0 24px 0;color:${textHex};font-weight:500;">"${escapeHtml(slide.quoteText)}"</blockquote>
            ${slide.quoteAuthor ? `<div style="font-size:18px;color:${theme.swatchHex};font-weight:600;">— ${escapeHtml(slide.quoteAuthor)}</div>` : ''}
          </div>`;
      } else {
        bodyHtml = `
          ${slide.subtitle ? `<p style="font-size:20px;color:${mutedHex};margin:10px 0 24px 0;">${escapeHtml(slide.subtitle)}</p>` : ''}
          <ul style="margin:20px 0 0 0;padding-left:22px;color:${bodyHex};font-size:21px;line-height:1.75;">
            ${slide.bullets.map((b) => `<li style="margin-bottom:12px;">${escapeHtml(b)}</li>`).join('')}
          </ul>`;
      }

      return `
      <section class="slide" data-index="${idx}" style="display:${idx === 0 ? 'flex' : 'none'};flex-direction:column;justify-content:space-between;width:100%;max-width:1120px;aspect-ratio:16/9;background:${theme.bgHex};border:1px solid ${borderHex};border-radius:16px;padding:56px 64px;box-sizing:border-box;">
        ${
          slide.layout !== 'title' && slide.layout !== 'quote'
            ? `<div>
                <div style="font-family:monospace;font-size:12px;color:${theme.swatchHex};margin-bottom:10px;">${escapeHtml(slide.sectionLabel)}</div>
                <h2 style="font-size:36px;line-height:1.18;margin:0;color:${textHex};">${escapeHtml(slide.title)}</h2>
              </div>`
            : '<div></div>'
        }
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;">${bodyHtml}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:monospace;font-size:12px;color:${mutedHex};padding-top:16px;border-top:1px solid ${borderHex};">
          <span>${escapeHtml(deck.title)}</span>
          <span>${String(idx + 1).padStart(2, '0')} / ${String(deck.slides.length).padStart(2, '0')}</span>
        </div>
      </section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(deck.title)}</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#090D16; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; padding:24px; box-sizing:border-box; }
    .controls { margin-top:16px; display:flex; gap:12px; align-items:center; color:#94A3B8; font-size:13px; }
    button { background:#1E293B; color:#F8FAFC; border:1px solid #334155; border-radius:8px; padding:8px 14px; cursor:pointer; font-size:13px; }
    button:hover { background:#334155; }
    @media print {
      body { background:#fff; padding:0; display:block; }
      .slide { display:flex !important; page-break-after:always; margin:0 auto 24px auto; }
      .controls { display:none; }
    }
  </style>
</head>
<body>
  ${slidesHtml}
  <div class="controls">
    <button onclick="move(-1)">Previous</button>
    <span id="counter">1 / ${deck.slides.length}</span>
    <button onclick="move(1)">Next</button>
  </div>
  <script>
    let current = 0;
    const slides = Array.from(document.querySelectorAll('.slide'));
    function show(i) {
      current = Math.max(0, Math.min(slides.length - 1, i));
      slides.forEach((s, idx) => s.style.display = idx === current ? 'flex' : 'none');
      document.getElementById('counter').textContent = (current + 1) + ' / ' + slides.length;
    }
    function move(d) { show(current + d); }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    });
  </script>
</body>
</html>`;
}

export function triggerBlobDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
    URL.revokeObjectURL(url);
  }, 15000);
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

export async function copyToClipboard(content: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(content);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
