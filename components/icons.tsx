'use client';
import {
  Menu, Image as ImageIcon, FileText, Database, Code2, Type, Palette, Briefcase, Share2,
  ShieldCheck, Folder, Wrench, Play, Search, Clock, Star, House, PanelLeftClose,
  Sun, Moon, ChevronRight, ChevronDown, ArrowLeft, ArrowRight, ArrowUpRight, Download, Trash2, Copy, X, Languages, Check, BookOpen,
  Sparkles, Link2, Upload, CloudOff, Lock, Zap, Layers, Plus, Wand2, ExternalLink, ImageUp, ArrowUp, ArrowDown, MessageSquareText,
  Heart,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const MAP: Record<string, LucideIcon> = {
  image: ImageIcon,
  'file-text': FileText,
  database: Database,
  code: Code2,
  type: Type,
  palette: Palette,
  briefcase: Briefcase,
  share: Share2,
  shield: ShieldCheck,
  folder: Folder,
  wrench: Wrench,
  play: Play,
  search: Search,
  clock: Clock,
  star: Star,
  house: House,
  sidebar: PanelLeftClose,
  sun: Sun,
  moon: Moon,
  chevron: ChevronRight,
  'chevron-down': ChevronDown,
  back: ArrowLeft,
  download: Download,
  trash: Trash2,
  copy: Copy,
  close: X,
  languages: Languages,
  check: Check,
  menu: Menu,
  book: BookOpen,
  sparkles: Sparkles,
  link: Link2,
  upload: Upload,
  cloudoff: CloudOff,
  lock: Lock,
  zap: Zap,
  layers: Layers,
  plus: Plus,
  wand: Wand2,
  external: ExternalLink,
  imageup: ImageUp,
  'arrow-right': ArrowRight,
  'arrow-up-right': ArrowUpRight,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  message: MessageSquareText,
  heart: Heart,
};

/** GitHub mark drawn inline so the icon set stays dependency-free. */
function GithubMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}

export function Icon({ name, size = 16, strokeWidth = 2 }: { name: string; size?: number; strokeWidth?: number }) {
  if (name === 'github') return <GithubMark size={size} />;
  const Cmp = MAP[name] ?? Wrench;
  return <Cmp size={size} strokeWidth={strokeWidth} aria-hidden />;
}
