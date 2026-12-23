import { useState } from 'react';
import type { DimensionAnalysis } from '../engine';
import type { Lang } from '../i18n/translations';

interface EightDimensionsPanelProps {
  lang: Lang;
  dimensions: DimensionAnalysis[];
}

export function EightDimensionsPanel({ lang, dimensions }: EightDimensionsPanelProps) {
  const [activeId, setActiveId] = useState<'all' | DimensionAnalysis['id']>('all');

  const visible =
    activeId === 'all' ? dimensions : dimensions.filter((d) => d.id === activeId);

  return (
    <section className="surface-card rounded-xl p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif-cn text-base font-semibold tracking-tight sm:text-lg">
            {lang === 'zh'
              ? '八大人生维度详批 · 句句附命理原因'
              : 'Eight Life Dimensions · Causal Breakdown'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {lang === 'zh'
              ? '基于《千里命稿》《中国古代算命术》与紫微十二宫纯本地即时生成（￥0 费用），每条结论均标明遇到的命盘依据'
              : 'Deterministic local reading grounded in BaZi & Zi Wei classics — every insight states its exact chart trigger'}
          </p>
        </div>

        {/* 维度快切标签 */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveId('all')}
            className={`rounded-full px-2.5 py-1 transition ${
              activeId === 'all'
                ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                : 'subtle-chip text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {lang === 'zh' ? '全部 8 项' : 'All'}
          </button>
          {dimensions.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveId(d.id)}
              className={`rounded-full px-2.5 py-1 transition ${
                activeId === d.id
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'subtle-chip text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {lang === 'zh' ? d.title : d.titleEn}
            </button>
          ))}
        </div>
      </div>

      {/* 极简两列因果卡片 */}
      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {visible.map((dim) => (
          <article
            key={dim.id}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
              <h3 className="font-serif-cn text-sm font-semibold text-[var(--ink-primary)]">
                {lang === 'zh' ? dim.title : dim.titleEn}
              </h3>
              <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                {dim.items.length} 条依据
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {dim.items.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <p className="text-xs leading-relaxed font-medium text-[var(--ink-primary)] sm:text-[13px]">
                    {item.conclusion}
                  </p>
                  <p className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    <span className="font-medium text-[var(--ink-primary)]">原因：</span>
                    {item.reason}
                  </p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
