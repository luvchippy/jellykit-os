'use client';
import {
  Image as ImageIcon, FileText, Database, Code2, Type, Palette, Briefcase, Share2,
  ShieldCheck, Folder, Wrench, Play, Search, Clock, Star, House, PanelLeftClose,
  Sun, Moon, ChevronRight, ArrowLeft, Download, Trash2, Copy, X, Languages, Check,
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
  back: ArrowLeft,
  download: Download,
  trash: Trash2,
  copy: Copy,
  close: X,
  languages: Languages,
  check: Check,
};

export function Icon({ name, size = 16, strokeWidth = 2 }: { name: string; size?: number; strokeWidth?: number }) {
  const Cmp = MAP[name] ?? Wrench;
  return <Cmp size={size} strokeWidth={strokeWidth} aria-hidden />;
}
