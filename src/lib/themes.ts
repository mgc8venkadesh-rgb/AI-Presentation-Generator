import { SlideThemeId } from '../types/presentation';

export interface SlideTheme {
  id: SlideThemeId;
  name: string;
  description: string;
  canvasBg: string;
  surfaceBg: string;
  borderColor: string;
  titleColor: string;
  bodyColor: string;
  mutedColor: string;
  accentColor: string;
  accentSoftBg: string;
  isDark: boolean;
  swatchHex: string;
  bgHex: string;
}

export const SLIDE_THEMES: Record<SlideThemeId, SlideTheme> = {
  alabaster: {
    id: 'alabaster',
    name: 'Editorial Paper',
    description: 'Warm white canvas with deep ink typography and cobalt accents',
    canvasBg: 'bg-[#FAF9F6]',
    surfaceBg: 'bg-white',
    borderColor: 'border-slate-200',
    titleColor: 'text-slate-900',
    bodyColor: 'text-slate-700',
    mutedColor: 'text-slate-500',
    accentColor: 'text-blue-700',
    accentSoftBg: 'bg-blue-50',
    isDark: false,
    swatchHex: '#1D4ED8',
    bgHex: '#FAF9F6',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Slate',
    description: 'Deep charcoal stage with crisp light typography and sky highlights',
    canvasBg: 'bg-[#0F172A]',
    surfaceBg: 'bg-[#1E293B]',
    borderColor: 'border-slate-700',
    titleColor: 'text-slate-50',
    bodyColor: 'text-slate-200',
    mutedColor: 'text-slate-400',
    accentColor: 'text-sky-400',
    accentSoftBg: 'bg-sky-950/60',
    isDark: true,
    swatchHex: '#38BDF8',
    bgHex: '#0F172A',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalt Grid',
    description: 'Clean pure white canvas with architectural slate rules and royal blue',
    canvasBg: 'bg-white',
    surfaceBg: 'bg-slate-50',
    borderColor: 'border-slate-200',
    titleColor: 'text-slate-950',
    bodyColor: 'text-slate-700',
    mutedColor: 'text-slate-500',
    accentColor: 'text-indigo-700',
    accentSoftBg: 'bg-indigo-50',
    isDark: false,
    swatchHex: '#4338CA',
    bgHex: '#FFFFFF',
  },
  forest: {
    id: 'forest',
    name: 'Forest Monograph',
    description: 'Deep botanical pine backdrop with warm ivory text and sage accents',
    canvasBg: 'bg-[#11221B]',
    surfaceBg: 'bg-[#183026]',
    borderColor: 'border-emerald-900/70',
    titleColor: 'text-[#F6F5F0]',
    bodyColor: 'text-[#D6DDD8]',
    mutedColor: 'text-[#8FA59A]',
    accentColor: 'text-emerald-300',
    accentSoftBg: 'bg-emerald-950/60',
    isDark: true,
    swatchHex: '#6EE7B7',
    bgHex: '#11221B',
  },
};

export const THEME_LIST: SlideTheme[] = Object.values(SLIDE_THEMES);
