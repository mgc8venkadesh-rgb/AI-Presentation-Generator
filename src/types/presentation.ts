export type SlideLayout =
  | 'title'
  | 'bullets'
  | 'two-column'
  | 'metrics'
  | 'timeline'
  | 'quote'
  | 'closing';

export type DeckTone =
  | 'Executive'
  | 'Technical'
  | 'Storytelling'
  | 'Educational'
  | 'Persuasive';

export type SlideThemeId = 'alabaster' | 'obsidian' | 'cobalt' | 'forest';

export interface SlideMetric {
  label: string;
  value: string;
  delta?: string;
}

export interface TimelineStep {
  phase: string;
  title: string;
  detail: string;
}

export interface Slide {
  id: string;
  order: number;
  layout: SlideLayout;
  sectionLabel: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  rightColumnTitle?: string;
  rightColumnBullets?: string[];
  metrics?: SlideMetric[];
  timelineSteps?: TimelineStep[];
  quoteText?: string;
  quoteAuthor?: string;
  visualNote: string;
  speakerNotes: string;
  estimatedMinutes: number;
}

export interface OutlineItem {
  id: string;
  order: number;
  layout: SlideLayout;
  sectionLabel: string;
  title: string;
  purpose: string;
  estimatedMinutes: number;
}

export interface PresentationDeck {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  audience: string;
  tone: DeckTone;
  themeId: SlideThemeId;
  executiveSummary: string;
  createdAt: string;
  updatedAt: string;
  slides: Slide[];
}

export interface OutlineDraft {
  title: string;
  subtitle: string;
  topic: string;
  audience: string;
  tone: DeckTone;
  executiveSummary: string;
  items: OutlineItem[];
}
