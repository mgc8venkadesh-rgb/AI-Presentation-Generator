import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const slideItemSchema = {
  type: 'object',
  properties: {
    layout: {
      type: 'string',
      enum: ['title', 'bullets', 'two-column', 'metrics', 'timeline', 'quote', 'closing'],
      description: 'The visual slide layout best suited for this slide.',
    },
    sectionLabel: {
      type: 'string',
      description: 'Short 1-3 word section label for the slide header.',
    },
    title: {
      type: 'string',
      description: 'Crisp, headline-style slide title (6-12 words max).',
    },
    subtitle: {
      type: 'string',
      description: 'Supporting subtitle or framing sentence.',
    },
    bullets: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 5 concise, high-impact bullet points (10-18 words each). Empty only if layout is quote or title.',
    },
    rightColumnTitle: {
      type: 'string',
      description: 'Required when layout is two-column: heading for the right comparison column.',
    },
    rightColumnBullets: {
      type: 'array',
      items: { type: 'string' },
      description: 'Required when layout is two-column: 3-4 concise points for the right column.',
    },
    metrics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
          delta: { type: 'string' },
        },
        required: ['label', 'value'],
      },
      description: 'Required when layout is metrics: 2 to 4 key figures or KPIs.',
    },
    timelineSteps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          phase: { type: 'string' },
          title: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['phase', 'title', 'detail'],
      },
      description: 'Required when layout is timeline: 3 to 4 sequential steps or phases.',
    },
    quoteText: {
      type: 'string',
      description: 'Required when layout is quote: a memorable insight, principle, or quote.',
    },
    quoteAuthor: {
      type: 'string',
      description: 'Attribution or context for the quote.',
    },
    visualNote: {
      type: 'string',
      description: 'Specific suggestion for a diagram, chart, or visual composition for this slide.',
    },
    speakerNotes: {
      type: 'string',
      description: 'Natural, spoken presenter notes (2-4 sentences) explaining what to emphasize aloud.',
    },
    estimatedMinutes: {
      type: 'integer',
      description: 'Estimated speaking time in minutes (1 to 4).',
    },
  },
  required: ['layout', 'sectionLabel', 'title', 'bullets', 'visualNote', 'speakerNotes', 'estimatedMinutes'],
};

const deckSchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Compelling presentation title.',
    },
    subtitle: {
      type: 'string',
      description: 'Concise subtitle framing the presentation thesis.',
    },
    executiveSummary: {
      type: 'string',
      description: '2-3 sentence overview of the deck narrative arc.',
    },
    slides: {
      type: 'array',
      items: slideItemSchema,
    },
  },
  required: ['title', 'subtitle', 'executiveSummary', 'slides'],
};

const outlineSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    executiveSummary: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          layout: {
            type: 'string',
            enum: ['title', 'bullets', 'two-column', 'metrics', 'timeline', 'quote', 'closing'],
          },
          sectionLabel: { type: 'string' },
          title: { type: 'string' },
          purpose: {
            type: 'string',
            description: 'One sentence describing what this slide proves or communicates in the narrative.',
          },
          estimatedMinutes: { type: 'integer' },
        },
        required: ['layout', 'sectionLabel', 'title', 'purpose', 'estimatedMinutes'],
      },
    },
  },
  required: ['title', 'subtitle', 'executiveSummary', 'items'],
};

function mapGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate presentations.',
    };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'The configured Gemini API key was rejected. Please verify your key in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }
  if (msg.includes('NOT_FOUND') || msg.includes('404')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be found. Please check model availability and try again.',
    };
  }
  return {
    status: 500,
    message: msg || 'Failed to generate presentation content.',
  };
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeSlide(raw: Record<string, unknown>, index: number) {
  const allowedLayouts = ['title', 'bullets', 'two-column', 'metrics', 'timeline', 'quote', 'closing'];
  const layout = typeof raw.layout === 'string' && allowedLayouts.includes(raw.layout)
    ? raw.layout
    : index === 0
      ? 'title'
      : 'bullets';

  return {
    id: makeId('slide'),
    order: index + 1,
    layout,
    sectionLabel: typeof raw.sectionLabel === 'string' && raw.sectionLabel.trim() ? raw.sectionLabel.trim() : `Section ${index + 1}`,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : `Slide ${index + 1}`,
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim() : '',
    bullets: Array.isArray(raw.bullets) ? raw.bullets.map((b) => String(b).trim()).filter(Boolean) : [],
    rightColumnTitle: typeof raw.rightColumnTitle === 'string' ? raw.rightColumnTitle.trim() : undefined,
    rightColumnBullets: Array.isArray(raw.rightColumnBullets)
      ? raw.rightColumnBullets.map((b) => String(b).trim()).filter(Boolean)
      : undefined,
    metrics: Array.isArray(raw.metrics)
      ? raw.metrics.map((m: Record<string, unknown>) => ({
          label: String(m?.label ?? '').trim(),
          value: String(m?.value ?? '').trim(),
          delta: m?.delta ? String(m.delta).trim() : undefined,
        })).filter((m) => m.label && m.value)
      : undefined,
    timelineSteps: Array.isArray(raw.timelineSteps)
      ? raw.timelineSteps.map((s: Record<string, unknown>) => ({
          phase: String(s?.phase ?? '').trim(),
          title: String(s?.title ?? '').trim(),
          detail: String(s?.detail ?? '').trim(),
        })).filter((s) => s.title)
      : undefined,
    quoteText: typeof raw.quoteText === 'string' ? raw.quoteText.trim() : undefined,
    quoteAuthor: typeof raw.quoteAuthor === 'string' ? raw.quoteAuthor.trim() : undefined,
    visualNote: typeof raw.visualNote === 'string' && raw.visualNote.trim()
      ? raw.visualNote.trim()
      : 'Clean typographic focal hierarchy with generous negative space.',
    speakerNotes: typeof raw.speakerNotes === 'string' ? raw.speakerNotes.trim() : '',
    estimatedMinutes: typeof raw.estimatedMinutes === 'number' && raw.estimatedMinutes >= 1
      ? Math.min(10, Math.round(raw.estimatedMinutes))
      : 2,
  };
}

function parseJsonResponse(raw: string | undefined): Record<string, unknown> {
  const text = (raw ?? '').trim();
  const stripped = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(stripped || '{}') as Record<string, unknown>;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  app.get('/api/health', (_req, res) => {
    return res.json({
      status: 'ok',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/presentations/outline', async (req, res) => {
    try {
      const { topic, audience, tone, slideCount, keyPoints } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please enter a presentation topic.' });
      }
      const count = Math.min(14, Math.max(4, Number(slideCount) || 8));
      const cleanAudience = typeof audience === 'string' && audience.trim() ? audience.trim() : 'General leadership and stakeholders';
      const cleanTone = typeof tone === 'string' && tone.trim() ? tone.trim() : 'Executive';
      const extraPoints = typeof keyPoints === 'string' && keyPoints.trim() ? `\nKey points or constraints to weave in:\n${keyPoints.trim()}` : '';

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'You are an editorial presentation strategist. Design sharp, well-paced presentation outlines where every slide has one clear job in the narrative arc. Vary layouts deliberately across title, bullets, two-column, metrics, timeline, quote, and closing. Start with a title slide and end with a closing slide.',
        input: `Create a ${count}-slide presentation outline for the topic: "${topic.trim()}".\nTarget audience: ${cleanAudience}.\nTone: ${cleanTone}.${extraPoints}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: outlineSchema,
        },
      });

      const parsed = parseJsonResponse(interaction.output_text);
      const items = Array.isArray(parsed.items)
        ? parsed.items.map((item: Record<string, unknown>, idx: number) => ({
            id: makeId('out'),
            order: idx + 1,
            layout: typeof item.layout === 'string' ? item.layout : idx === 0 ? 'title' : 'bullets',
            sectionLabel: String(item.sectionLabel ?? `Section ${idx + 1}`).trim(),
            title: String(item.title ?? `Slide ${idx + 1}`).trim(),
            purpose: String(item.purpose ?? '').trim(),
            estimatedMinutes: typeof item.estimatedMinutes === 'number' ? Math.max(1, Math.round(item.estimatedMinutes)) : 2,
          }))
        : [];

      return res.json({
        outline: {
          title: String(parsed.title ?? topic.trim()).trim(),
          subtitle: String(parsed.subtitle ?? '').trim(),
          topic: topic.trim(),
          audience: cleanAudience,
          tone: cleanTone,
          executiveSummary: String(parsed.executiveSummary ?? '').trim(),
          items,
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/presentations/generate', async (req, res) => {
    try {
      const { topic, audience, tone, slideCount, keyPoints, outlineItems } = req.body ?? {};
      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please enter a presentation topic.' });
      }
      const cleanAudience = typeof audience === 'string' && audience.trim() ? audience.trim() : 'General leadership and stakeholders';
      const cleanTone = typeof tone === 'string' && tone.trim() ? tone.trim() : 'Executive';
      const count = Array.isArray(outlineItems) && outlineItems.length > 0
        ? outlineItems.length
        : Math.min(14, Math.max(4, Number(slideCount) || 8));

      const extraPoints = typeof keyPoints === 'string' && keyPoints.trim()
        ? `\nKey points or constraints to weave in:\n${keyPoints.trim()}`
        : '';

      const outlineGuide = Array.isArray(outlineItems) && outlineItems.length > 0
        ? `\nFollow this exact slide-by-slide outline structure (preserving order, titles, and intended layouts):\n${outlineItems
            .map(
              (item: Record<string, unknown>, idx: number) =>
                `${idx + 1}. [${item.layout}] ${item.sectionLabel}: "${item.title}" — Purpose: ${item.purpose}`
            )
            .join('\n')}`
        : '';

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'You are a world-class presentation strategist and executive writer. Produce crisp, scannable slide content—never walls of text. Each bullet must be sharp and concrete. Use varied layouts: title (slide 1), bullets, two-column (include rightColumnTitle and rightColumnBullets), metrics (include 3 concrete quantitative figures or benchmarks), timeline (include 3-4 sequential phases), quote (include quoteText and quoteAuthor), and closing (final action-oriented slide). Every slide must have practical spoken speakerNotes and a visualNote.',
        input: `Generate a complete ${count}-slide presentation on the topic: "${topic.trim()}".\nTarget audience: ${cleanAudience}.\nTone: ${cleanTone}.${extraPoints}${outlineGuide}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: deckSchema,
        },
      });

      const parsed = parseJsonResponse(interaction.output_text);
      const now = new Date().toISOString();
      const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
      const slides = rawSlides.map((s: Record<string, unknown>, idx: number) => normalizeSlide(s, idx));

      return res.json({
        deck: {
          id: makeId('deck'),
          title: String(parsed.title ?? topic.trim()).trim(),
          subtitle: String(parsed.subtitle ?? '').trim(),
          topic: topic.trim(),
          audience: cleanAudience,
          tone: cleanTone,
          themeId: 'alabaster',
          executiveSummary: String(parsed.executiveSummary ?? '').trim(),
          createdAt: now,
          updatedAt: now,
          slides,
        },
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/presentations/refine-slide', async (req, res) => {
    try {
      const { deckTitle, topic, audience, tone, slide, instruction } = req.body ?? {};
      if (!slide || !instruction || typeof instruction !== 'string') {
        return res.status(400).json({ error: 'Slide data and refinement instruction are required.' });
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        store: false,
        system_instruction:
          'You are refining a single presentation slide. Keep the content crisp, scannable, and faithful to the requested instruction and deck context. Populate layout-specific fields properly (metrics for metrics layout, rightColumnTitle & rightColumnBullets for two-column, timelineSteps for timeline, quoteText & quoteAuthor for quote).',
        input: `Deck title: "${deckTitle || topic}"\nTopic: ${topic}\nAudience: ${audience}\nTone: ${tone}\n\nCurrent slide JSON:\n${JSON.stringify(slide, null, 2)}\n\nRefinement instruction: ${instruction.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: slideItemSchema,
        },
      });

      const parsed = parseJsonResponse(interaction.output_text);
      const normalized = normalizeSlide(parsed, (Number(slide.order) || 1) - 1);
      normalized.id = typeof slide.id === 'string' ? slide.id : normalized.id;

      return res.json({ slide: normalized });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.all('/api/*', (req, res) => {
    return res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Slideform server listening on http://localhost:${PORT}`);
  });
}

startServer();
