import { jsPDF } from 'jspdf';
import { PresentationDeck } from '../types/presentation';
import { SLIDE_THEMES } from './themes';
import { triggerBlobDownload } from './exportDeck';

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getThemePalette(themeId: PresentationDeck['themeId']) {
  const theme = SLIDE_THEMES[themeId] || SLIDE_THEMES.alabaster;
  const bg = hexToRgb(theme.bgHex);
  const accent = hexToRgb(theme.swatchHex);

  if (theme.isDark) {
    return {
      bg,
      surface: themeId === 'forest' ? ([24, 48, 38] as Rgb) : ([30, 41, 59] as Rgb),
      border: themeId === 'forest' ? ([36, 72, 56] as Rgb) : ([51, 65, 85] as Rgb),
      title: [248, 250, 252] as Rgb,
      body: [214, 224, 236] as Rgb,
      muted: [148, 163, 184] as Rgb,
      accent,
    };
  }

  return {
    bg,
    surface: themeId === 'cobalt' ? ([248, 250, 252] as Rgb) : ([255, 255, 255] as Rgb),
    border: [226, 232, 240] as Rgb,
    title: [15, 23, 42] as Rgb,
    body: [51, 65, 85] as Rgb,
    muted: [100, 116, 139] as Rgb,
    accent,
  };
}

export function exportDeckToPdf(deck: PresentationDeck, filename: string) {
  const W = 960;
  const H = 540;
  const M = 56;
  const contentW = W - M * 2;
  const palette = getThemePalette(deck.themeId);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [W, H],
  });

  deck.slides.forEach((slide, idx) => {
    if (idx > 0) {
      doc.addPage([W, H], 'landscape');
    }

    // Background fill
    doc.setFillColor(...palette.bg);
    doc.rect(0, 0, W, H, 'F');

    // Footer divider and labels
    const footerY = H - 36;
    doc.setDrawColor(...palette.border);
    doc.setLineWidth(0.75);
    doc.line(M, footerY - 14, W - M, footerY - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...palette.muted);
    doc.text(deck.title.slice(0, 80), M, footerY);
    const pageLabel = `${String(idx + 1).padStart(2, '0')} / ${String(deck.slides.length).padStart(2, '0')}`;
    doc.text(pageLabel, W - M, footerY, { align: 'right' });

    if (slide.layout === 'title') {
      doc.setFillColor(...palette.accent);
      doc.rect(M, 148, 38, 3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...palette.accent);
      doc.text(slide.sectionLabel, M + 48, 153);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(34);
      doc.setTextColor(...palette.title);
      const titleLines = doc.splitTextToSize(slide.title, contentW - 40);
      doc.text(titleLines, M, 198, { lineHeightFactor: 1.2 });

      const afterTitleY = 198 + titleLines.length * 41 + 14;
      if (slide.subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(16);
        doc.setTextColor(...palette.body);
        const subLines = doc.splitTextToSize(slide.subtitle, contentW - 100);
        doc.text(subLines, M, afterTitleY, { lineHeightFactor: 1.4 });
      }
      return;
    }

    if (slide.layout === 'quote') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(40);
      doc.setTextColor(...palette.accent);
      doc.text('"', M + 20, 165);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(24);
      doc.setTextColor(...palette.title);
      const qLines = doc.splitTextToSize(slide.quoteText || slide.title, contentW - 80);
      doc.text(qLines, M + 20, 204, { lineHeightFactor: 1.35 });

      const afterQuoteY = 204 + qLines.length * 32 + 20;
      const author = slide.quoteAuthor || slide.subtitle;
      if (author) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...palette.accent);
        doc.text(`— ${author}`, M + 20, afterQuoteY);
      }
      return;
    }

    // Standard slide header
    doc.setFillColor(...palette.accent);
    doc.rect(M, 52, 26, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...palette.accent);
    doc.text(slide.sectionLabel, M + 36, 56);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(...palette.title);
    const headerLines = doc.splitTextToSize(slide.title, contentW);
    doc.text(headerLines, M, 90, { lineHeightFactor: 1.2 });

    let y = 90 + headerLines.length * 29 + 12;

    if (slide.layout === 'bullets' || slide.layout === 'closing') {
      if (slide.subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(13);
        doc.setTextColor(...palette.muted);
        const subLines = doc.splitTextToSize(slide.subtitle, contentW);
        doc.text(subLines, M, y, { lineHeightFactor: 1.35 });
        y += subLines.length * 18 + 16;
      }

      slide.bullets.forEach((bullet, bIdx) => {
        if (y > footerY - 34) return;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(...palette.accent);
        doc.text(String(bIdx + 1).padStart(2, '0'), M, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(14);
        doc.setTextColor(...palette.body);
        const lines = doc.splitTextToSize(bullet, contentW - 36);
        doc.text(lines, M + 32, y, { lineHeightFactor: 1.4 });
        y += lines.length * 20 + 12;
      });
      return;
    }

    if (slide.layout === 'two-column') {
      const gap = 24;
      const colW = (contentW - gap) / 2;
      const cardH = footerY - 34 - y;

      [0, 1].forEach((colIdx) => {
        const x = M + colIdx * (colW + gap);
        doc.setFillColor(...palette.surface);
        doc.setDrawColor(...palette.border);
        doc.setLineWidth(1);
        doc.roundedRect(x, y, colW, cardH, 8, 8, 'FD');

        let cy = y + 28;
        const colHeading =
          colIdx === 0 ? slide.subtitle || 'Core Focus' : slide.rightColumnTitle || 'Key Implications';
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...palette.accent);
        doc.text(colHeading, x + 20, cy);
        cy += 24;

        const items =
          colIdx === 0
            ? slide.bullets
            : slide.rightColumnBullets?.length
              ? slide.rightColumnBullets
              : ['Supporting strategic insight'];

        items.forEach((item) => {
          if (cy > y + cardH - 18) return;
          doc.setFillColor(...palette.accent);
          doc.circle(x + 23, cy - 4, 2, 'F');

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(12.5);
          doc.setTextColor(...palette.body);
          const lines = doc.splitTextToSize(item, colW - 50);
          doc.text(lines, x + 34, cy, { lineHeightFactor: 1.38 });
          cy += lines.length * 17 + 10;
        });
      });
      return;
    }

    if (slide.layout === 'metrics') {
      const metrics = slide.metrics?.length
        ? slide.metrics.slice(0, 3)
        : [
            { label: 'Primary Metric', value: '—', delta: 'Baseline' },
            { label: 'Target Impact', value: '—', delta: 'Projected' },
          ];
      const gap = 18;
      const cardW = (contentW - gap * (metrics.length - 1)) / metrics.length;
      const cardH = 148;

      metrics.forEach((m, mIdx) => {
        const x = M + mIdx * (cardW + gap);
        doc.setFillColor(...palette.surface);
        doc.setDrawColor(...palette.border);
        doc.setLineWidth(1);
        doc.roundedRect(x, y, cardW, cardH, 8, 8, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(26);
        doc.setTextColor(...palette.accent);
        doc.text(String(m.value), x + 20, y + 48);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...palette.title);
        const labelLines = doc.splitTextToSize(m.label, cardW - 40);
        doc.text(labelLines, x + 20, y + 78, { lineHeightFactor: 1.3 });

        if (m.delta) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          doc.setTextColor(...palette.muted);
          doc.text(m.delta, x + 20, y + 122);
        }
      });

      let by = y + cardH + 28;
      slide.bullets.slice(0, 2).forEach((b) => {
        if (by > footerY - 26) return;
        doc.setFillColor(...palette.accent);
        doc.circle(M + 4, by - 4, 2, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(13);
        doc.setTextColor(...palette.body);
        const lines = doc.splitTextToSize(b, contentW - 24);
        doc.text(lines, M + 18, by, { lineHeightFactor: 1.35 });
        by += lines.length * 18 + 10;
      });
      return;
    }

    if (slide.layout === 'timeline') {
      const steps = slide.timelineSteps?.length
        ? slide.timelineSteps.slice(0, 4)
        : slide.bullets.slice(0, 3).map((b, i) => ({
            phase: `Phase ${i + 1}`,
            title: b.split(':')[0] || `Step ${i + 1}`,
            detail: b,
          }));
      const gap = 16;
      const cardW = (contentW - gap * (steps.length - 1)) / steps.length;
      const cardH = Math.min(260, footerY - 34 - y);

      steps.forEach((step, sIdx) => {
        const x = M + sIdx * (cardW + gap);
        doc.setFillColor(...palette.surface);
        doc.setDrawColor(...palette.border);
        doc.setLineWidth(1);
        doc.roundedRect(x, y, cardW, cardH, 8, 8, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...palette.accent);
        doc.text(step.phase, x + 16, y + 28);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13.5);
        doc.setTextColor(...palette.title);
        const tLines = doc.splitTextToSize(step.title, cardW - 32);
        doc.text(tLines, x + 16, y + 52, { lineHeightFactor: 1.25 });

        const detailY = y + 52 + tLines.length * 18 + 10;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11.5);
        doc.setTextColor(...palette.body);
        const dLines = doc.splitTextToSize(step.detail, cardW - 32);
        doc.text(dLines, x + 16, detailY, { lineHeightFactor: 1.38 });
      });
    }
  });

  const pdfBlob = doc.output('blob');
  triggerBlobDownload(filename, pdfBlob);
}
