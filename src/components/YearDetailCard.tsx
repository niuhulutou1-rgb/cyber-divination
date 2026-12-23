import { BookOpen, Sparkles } from 'lucide-react';
import type { LifeCurvePoint, ZiweiYearHoroscope } from '../engine';
import type { Lang } from '../i18n/translations';

interface YearDetailCardProps {
  lang: Lang;
  point: LifeCurvePoint;
  ziweiYear?: ZiweiYearHoroscope;
}

export function YearDetailCard({ lang, point, ziweiYear }: YearDetailCardProps) {
  const levelBadgeColor =
    point.level === '大吉' || point.level === '顺遂'
      ? 'border-[var(--accent-jade)]/40 text-[var(--accent-jade)]'
      : point.level === '谨守'
      ? 'border-[var(--accent-seal)]/40 text-[var(--accent-seal)]'
      : 'border-[var(--border-hairline)] text-[var(--ink-secondary)]';

  return (
    <section className="surface-card rounded-xl p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-num text-xl font-semibold tracking-tight">
            {point.year}
          </span>
          <span className="text-sm text-[var(--ink-secondary)]">
            {point.age}虚岁 ·{' '}
            <strong className="font-serif-cn text-[var(--ink-primary)]">
              {point.ganZhi}流年
            </strong>{' '}
            ({point.stemTenGod}/{point.branchTenGod})
          </span>
          <span className="subtle-chip rounded-md px-2 py-0.5 text-xs text-[var(--ink-secondary)]">
            大运 {point.daYunGanZhi} · {point.daYunHalf}
          </span>
          <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${levelBadgeColor}`}>
            {point.level}
          </span>
        </div>

        {/* 三维量化分 */}
        <div className="flex items-center gap-3 text-xs">
          <div className="text-right">
            <div className="text-[10px] text-[var(--ink-muted)]">
              {lang === 'zh' ? '综合运势' : 'Total'}
            </div>
            <div className="font-mono-num text-base font-semibold">{point.totalScore}</div>
          </div>
          <div className="h-6 w-px bg-[var(--border-hairline)]" />
          <div className="text-right">
            <div className="text-[10px] text-[var(--ink-muted)]">
              {lang === 'zh' ? '八字·千里' : 'BaZi'}
            </div>
            <div className="font-mono-num text-sm font-medium text-[var(--accent-jade)]">
              {point.baziScore}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-[var(--ink-muted)]">
              {lang === 'zh' ? '紫微·四化' : 'ZiWei'}
            </div>
            <div className="font-mono-num text-sm font-medium text-[var(--ink-secondary)]">
              {point.ziweiScore}
            </div>
          </div>
        </div>
      </div>

      {/* 流年大运关系 + 冲合 + 紫微四化 */}
      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-3 md:grid-cols-2">
        <div className="space-y-1.5 text-xs">
          <div className="font-medium text-[var(--ink-primary)]">
            {point.daYunLiuNianRelation}
          </div>
          {point.clashNotes.length > 0 ? (
            <ul className="space-y-1 text-[var(--ink-secondary)]">
              {point.clashNotes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[var(--accent-seal)]" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[var(--ink-muted)]">
              {lang === 'zh'
                ? '当年岁运与原局无剧烈刑冲，气机顺延主线。'
                : 'No major natal clashes triggered this year.'}
            </p>
          )}
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 font-medium text-[var(--ink-primary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span>
              {ziweiYear
                ? `紫微大限「${ziweiYear.decadalPalaceName}」· 流年「${ziweiYear.yearlyPalaceName}」`
                : '紫微四化联动'}
            </span>
          </div>
          {ziweiYear && (
            <div className="flex flex-wrap gap-1.5">
              {(['禄', '权', '科', '忌'] as const).map((k) => {
                const star = ziweiYear.yearlyMutagen[k];
                if (!star) return null;
                return (
                  <span
                    key={k}
                    className={`rounded px-1.5 py-0.5 text-[11px] ${
                      k === '忌'
                        ? 'border border-[var(--accent-seal)]/30 text-[var(--accent-seal)]'
                        : k === '禄'
                        ? 'border border-[var(--accent-jade)]/30 text-[var(--accent-jade)]'
                        : 'subtle-chip text-[var(--ink-secondary)]'
                    }`}
                  >
                    流年{star}化{k}
                  </span>
                );
              })}
            </div>
          )}
          <div className="text-[var(--ink-secondary)]">
            {point.ziweiHighlights.join('；')}
          </div>
        </div>
      </div>

      {/* 古籍依据透明溯源条 */}
      <div className="mt-3 rounded-lg bg-[var(--bg-subtle)] px-3 py-2.5 text-xs">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{lang === 'zh' ? '古籍推演依据（纯前端确定性算法）' : 'Classical Rule Citations'}</span>
        </div>
        <div className="space-y-1 text-[var(--ink-secondary)]">
          {point.citations.map((c, idx) => (
            <div key={idx} className="leading-relaxed">
              <span className="font-medium text-[var(--ink-primary)]">
                《{c.source}·{c.chapter}》
              </span>{' '}
              {c.rule}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
