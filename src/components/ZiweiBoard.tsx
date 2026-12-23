import { useEffect, useState } from 'react';
import type { ZiweiResult, ZiweiYearHoroscope } from '../engine';
import { TEXT, type Lang } from '../i18n/translations';

interface ZiweiBoardProps {
  lang: Lang;
  ziwei: ZiweiResult;
  ziweiYear?: ZiweiYearHoroscope;
}

/**
 * 传统 4x4 紫微十二宫方盘坐标映射（iztro 索引：0=寅, 1=卯, 2=辰, 3=巳, 4=午, 5=未, 6=申, 7=酉, 8=戌, 9=亥, 10=子, 11=丑）
 * 顶行：巳(3) 午(4) 未(5) 申(6)
 * 二行：辰(2) [中宫]      酉(7)
 * 三行：卯(1) [中宫]      戌(8)
 * 底行：寅(0) 丑(11) 子(10) 亥(9)
 */
const GRID_POSITIONS: Record<number, { row: number; col: number }> = {
  3: { row: 1, col: 1 },
  4: { row: 1, col: 2 },
  5: { row: 1, col: 3 },
  6: { row: 1, col: 4 },
  2: { row: 2, col: 1 },
  7: { row: 2, col: 4 },
  1: { row: 3, col: 1 },
  8: { row: 3, col: 4 },
  0: { row: 4, col: 1 },
  11: { row: 4, col: 2 },
  10: { row: 4, col: 3 },
  9: { row: 4, col: 4 },
};

export function ZiweiBoard({ lang, ziwei, ziweiYear }: ZiweiBoardProps) {
  const t = TEXT[lang];
  const [focusedIndex, setFocusedIndex] = useState<number>(ziwei.soulPalaceIndex);

  useEffect(() => {
    setFocusedIndex(ziwei.soulPalaceIndex);
  }, [ziwei.soulPalaceIndex, ziwei.chineseDate]);

  const focusedPalace = ziwei.palaces[focusedIndex] ?? ziwei.palaces[ziwei.soulPalaceIndex];
  const sfszSet = new Set(focusedPalace.sanFangSiZheng);
  const oppositeIdx = focusedPalace.sanFangSiZheng[1];

  return (
    <section className="surface-card rounded-xl p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight font-serif-cn sm:text-lg">
            {t.ziweiTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.ziweiHint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
          <span>{ziwei.fiveElementsClass}</span>
          <span>·</span>
          <span>命主 {ziwei.soulStar}</span>
          <span>·</span>
          <span>身主 {ziwei.bodyStar}</span>
        </div>
      </div>

      {/* 4x4 传统方盘 */}
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[620px] grid-cols-4 grid-rows-4 gap-1.5">
          {ziwei.palaces.map((p) => {
            const pos = GRID_POSITIONS[p.index];
            const isCenterFocus = p.index === focusedPalace.index;
            const isInSfsz = sfszSet.has(p.index);
            const isDecadal = ziweiYear?.decadalPalaceIndex === p.index;
            const isYearly = ziweiYear?.yearlyPalaceIndex === p.index;

            return (
              <button
                key={p.index}
                type="button"
                onClick={() => setFocusedIndex(p.index)}
                style={{ gridRow: pos.row, gridColumn: pos.col }}
                className={`group flex min-h-[126px] flex-col justify-between rounded-lg border p-2.5 text-left transition ${
                  isCenterFocus
                    ? 'border-[var(--ink-primary)] bg-[var(--bg-subtle)]'
                    : isInSfsz
                    ? 'border-[var(--ink-primary)]/45 border-dashed bg-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--ink-muted)]'
                }`}
              >
                {/* 顶行：主星与四化 */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1">
                    {p.majorStars.length > 0 ? (
                      p.majorStars.map((s) => (
                        <span
                          key={s.name}
                          className="inline-flex items-center gap-0.5 text-xs font-semibold font-serif-cn text-[var(--ink-primary)]"
                        >
                          <span>{s.name}</span>
                          {s.brightness && (
                            <span className="text-[9px] font-normal text-[var(--ink-muted)]">
                              {s.brightness}
                            </span>
                          )}
                          {s.mutagen && (
                            <span
                              className={`rounded px-0.5 text-[9px] font-medium ${
                                s.mutagen === '忌'
                                  ? 'bg-[var(--accent-seal)] text-white'
                                  : 'bg-[var(--accent-jade)] text-white'
                              }`}
                            >
                              {s.mutagen}
                            </span>
                          )}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-[var(--ink-muted)]">空宫（借对宫）</span>
                    )}
                  </div>

                  {/* 辅煞星 */}
                  <div className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] text-[var(--ink-secondary)]">
                    {p.minorStars.slice(0, 6).map((m) => (
                      <span key={m.name}>{m.name}</span>
                    ))}
                  </div>
                </div>

                {/* 同步年份标徽：大限 / 流年 */}
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {isDecadal && (
                    <span className="rounded bg-[var(--ink-primary)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--bg-surface)]">
                      大限
                    </span>
                  )}
                  {isYearly && (
                    <span className="rounded bg-[var(--accent-seal)] px-1.5 py-0.5 text-[9px] font-medium text-white">
                      {ziweiYear?.year}流年
                    </span>
                  )}
                  {p.isBodyPalace && (
                    <span className="rounded border border-[var(--accent-jade)]/50 px-1 py-0.5 text-[9px] text-[var(--accent-jade)]">
                      身宫
                    </span>
                  )}
                </div>

                {/* 底行：大限岁数 + 宫名 + 干支 */}
                <div className="mt-1.5 flex items-end justify-between border-t border-[var(--border-hairline)] pt-1.5 text-[10px]">
                  <span className="font-mono-num text-[var(--ink-muted)]">
                    {p.decadalRange[0]}–{p.decadalRange[1]}
                  </span>
                  <span
                    className={`font-medium ${
                      p.name === '命宫'
                        ? 'text-[var(--accent-seal)]'
                        : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {p.name}
                  </span>
                  <span className="font-serif-cn text-[var(--ink-muted)]">
                    {p.heavenlyStem}
                    {p.earthlyBranch}
                  </span>
                </div>
              </button>
            );
          })}

          {/* 中宫 2x2：命盘总纲 + 三方四正实时焦点 */}
          <div
            style={{ gridRow: '2 / span 2', gridColumn: '2 / span 2' }}
            className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-serif-cn text-base font-semibold">
                  {ziwei.fiveElementsClass}
                </span>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {ziwei.zodiac} · {ziwei.sign}
                </span>
              </div>
              <div className="mt-1 text-xs text-[var(--ink-secondary)]">
                命主 <strong>{ziwei.soulStar}</strong> · 身主 <strong>{ziwei.bodyStar}</strong> ·{' '}
                {ziwei.timeRange}
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-muted)]">{ziwei.chineseDate}</div>
            </div>

            {/* 当前选中宫位与三方四正摘要 */}
            <div className="rounded-lg bg-[var(--bg-subtle)] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[var(--ink-primary)]">
                  三方四正焦点：{focusedPalace.name}（{focusedPalace.heavenlyStem}
                  {focusedPalace.earthlyBranch}）
                </span>
                <span className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                  大限 {focusedPalace.decadalRange[0]}–{focusedPalace.decadalRange[1]}岁
                </span>
              </div>
              <div className="mt-1.5 space-y-1 text-[11px] text-[var(--ink-secondary)]">
                <div>
                  对宫：{ziwei.palaces[oppositeIdx]?.name}（
                  {ziwei.palaces[oppositeIdx]?.majorStars.map((s) => s.name).join('、') || '空宫'}）
                </div>
                <div>
                  三合：{ziwei.palaces[focusedPalace.sanFangSiZheng[2]]?.name}、
                  {ziwei.palaces[focusedPalace.sanFangSiZheng[3]]?.name}
                </div>
              </div>
            </div>

            {ziweiYear && (
              <div className="border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--ink-secondary)]">
                <span className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {ziweiYear.year}年
                </span>{' '}
                大限四化：
                {Object.entries(ziweiYear.decadalMutagen)
                  .map(([k, v]) => `${v}${k}`)
                  .join(' ')}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
