'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { Icon } from './icons';

export type SkinId = 'default' | 'glass';

const COPY: Record<string, Record<string, string>> = {
  zh: { theme: '切换深浅色', skin: '个性化', title: '个性化', current: '当前风格', def: '默认', defDesc: '暖灰纸张 + 蓝色主色，经典 Jellykit 风格。', glass: '液态玻璃', glassDesc: '仿照 Apple 液态玻璃：半透明卡片、柔和折射与高光；深色模式带霓虹光晕。', close: '关闭', themeLight: '切换到浅色', themeDark: '切换到深色' },
  en: { theme: 'Toggle light / dark', skin: 'Personalize', title: 'Personalize', current: 'Current style', def: 'Default', defDesc: 'Warm paper and blue accent — the classic Jellykit look.', glass: 'Liquid Glass', glassDesc: 'Apple-inspired liquid glass: translucent cards, soft refraction and highlights; a neon aurora in dark mode.', close: 'Close', themeLight: 'Switch to light', themeDark: 'Switch to dark' },
  ja: { theme: 'ライト / ダークを切り替え', skin: 'パーソナライズ', title: 'パーソナライズ', current: '現在のスタイル', def: 'デフォルト', defDesc: '温かみのある紙色とブルーのアクセント。従来の Jellykit スタイル。', glass: 'リキッドガラス', glassDesc: 'Apple 風のリキッドガラス：半透明のカード、やわらかな屈折とハイライト。ダークモードはネオンのオーロラ。', close: '閉じる', themeLight: 'ライトに切り替え', themeDark: 'ダークに切り替え' },
  ko: { theme: '라이트 / 다크 전환', skin: '개인화', title: '개인화', current: '현재 스타일', def: '기본', defDesc: '따뜻한 종이색과 파랑 포인트의 클래식 Jellykit 스타일.', glass: '리퀴드 글래스', glassDesc: 'Apple 스타일 리퀴드 글래스: 반투명 카드와 부드러운 굴절·하이라이트, 다크 모드에서는 네온 오로라.', close: '닫기', themeLight: '라이트 모드로', themeDark: '다크 모드로' },
  ru: { theme: 'Переключить светлую / тёмную тему', skin: 'Персонализация', title: 'Персонализация', current: 'Текущий стиль', def: 'По умолчанию', defDesc: 'Тёплая бумага и синий акцент — классический стиль Jellykit.', glass: 'Жидкое стекло', glassDesc: 'Стиль Liquid Glass в духе Apple: полупрозрачные карточки, мягкое преломление и блики; в тёмной теме — неоновая аврора.', close: 'Закрыть', themeLight: 'Включить светлую тему', themeDark: 'Включить тёмную тему' },
};

export function AppearanceDock({ locale, theme, onToggleTheme, skin, onSkinChange }: {
  locale: Locale;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  skin: SkinId;
  onSkinChange: (value: SkinId) => void;
}) {
  const t = COPY[locale] ?? COPY.en;
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => { if (!wrapRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="appearance-dock" ref={wrapRef}>
      {open && (
        <div className="skin-pop" role="dialog" aria-label={t.title}>
          <div className="skin-pop-head">
            <div>
              <span className="label">{t.current}</span>
              <strong>{t.title}</strong>
            </div>
            <button className="icon-btn" type="button" aria-label={t.close} onClick={() => setOpen(false)}><Icon name="close" size={16} /></button>
          </div>
          <div className="skin-options" role="radiogroup" aria-label={t.title}>
            <button type="button" role="radio" aria-checked={skin === 'default'} className="skin-option" data-on={skin === 'default'} onClick={() => onSkinChange('default')}>
              <span className="skin-swatch skin-swatch--default" aria-hidden><i /></span>
              <span className="skin-option-copy"><strong>{t.def}</strong><small>{t.defDesc}</small></span>
              {skin === 'default' && <Icon name="check" size={15} />}
            </button>
            <button type="button" role="radio" aria-checked={skin === 'glass'} className="skin-option" data-on={skin === 'glass'} onClick={() => onSkinChange('glass')}>
              <span className="skin-swatch skin-swatch--glass" aria-hidden><i /></span>
              <span className="skin-option-copy"><strong>{t.glass}</strong><small>{t.glassDesc}</small></span>
              {skin === 'glass' && <Icon name="check" size={15} />}
            </button>
          </div>
        </div>
      )}
      <div className="appearance-buttons">
        <button className="appearance-btn" type="button" title={t.theme} aria-label={t.theme} onClick={onToggleTheme}>
          <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
        </button>
        <button className="appearance-btn appearance-btn--label" type="button" title={t.skin} aria-label={t.skin} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          <Icon name="palette" size={18} /><span>{t.skin}</span>
        </button>
      </div>
    </div>
  );
}
