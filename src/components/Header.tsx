import { Download, History, Languages, Moon, Sun } from 'lucide-react';
import { TEXT, type Lang } from '../i18n/translations';

interface HeaderProps {
  lang: Lang;
  dark: boolean;
  historyCount: number;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onOpenShare: () => void;
  onToggleHistory: () => void;
}

export function Header({
  lang,
  dark,
  historyCount,
  onToggleLang,
  onToggleDark,
  onOpenShare,
  onToggleHistory,
}: HeaderProps) {
  const t = TEXT[lang];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          {/* 极简印章徽记 */}
          <div
            className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--accent-seal)] text-[13px] font-semibold tracking-tight text-[var(--accent-seal)] font-serif-cn select-none"
            aria-hidden="true"
          >
            命
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-base font-semibold tracking-tight font-serif-cn sm:text-lg">
                {t.brand}
              </h1>
              <span className="hidden text-xs text-[var(--ink-muted)] sm:inline">
                {t.brandSub}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.exportCard}</span>
          </button>

          <button
            type="button"
            onClick={onToggleHistory}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            title={t.history}
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.history}</span>
            {historyCount > 0 && (
              <span className="font-mono-num rounded bg-[var(--bg-subtle)] px-1 text-[10px]">
                {historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            title="中 / EN"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{lang === 'zh' ? 'EN' : '中'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            className="inline-flex items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
