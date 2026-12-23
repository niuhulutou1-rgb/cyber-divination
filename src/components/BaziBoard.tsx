import {
  BRANCH_ELEMENT,
  STEM_ELEMENT,
  type BaziResult,
  type LifeCurvePoint,
  type WuXing,
} from '../engine';
import { TEXT, type Lang } from '../i18n/translations';

interface BaziBoardProps {
  lang: Lang;
  bazi: BaziResult;
  selectedPoint: LifeCurvePoint;
  onSelectAge: (age: number) => void;
}

const WUXING_DOT: Record<WuXing, string> = {
  木: 'bg-emerald-700 dark:bg-emerald-400',
  火: 'bg-red-700 dark:bg-red-400',
  土: 'bg-amber-700 dark:bg-amber-400',
  金: 'bg-neutral-500 dark:bg-neutral-300',
  水: 'bg-sky-700 dark:bg-sky-400',
};

const WUXING_LIST: WuXing[] = ['木', '火', '土', '金', '水'];

export function BaziBoard({ lang, bazi, selectedPoint, onSelectAge }: BaziBoardProps) {
  const t = TEXT[lang];
  const q = bazi.qianli;
  const activeDaYun = bazi.daYunList.find((d) => d.index === selectedPoint.daYunIndex) ?? null;

  return (
    <section className="surface-card rounded-xl p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight font-serif-cn sm:text-lg">
            {t.baziTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            {bazi.solarText} · {bazi.lunarText} · {bazi.solarTermDetail}
            {bazi.trueSolarTime.totalOffsetMinutes !== 0 && (
              <span className="font-mono-num ml-1.5">
                （真太阳时 {bazi.trueSolarTime.totalOffsetMinutes > 0 ? '+' : ''}
                {bazi.trueSolarTime.totalOffsetMinutes}分）
              </span>
            )}
          </p>
        </div>
        <div className="text-xs text-[var(--ink-muted)]">
          日空亡：<span className="font-medium text-[var(--ink-primary)]">{bazi.dayKongWang.join(' ')}</span>
          {' · '}
          {bazi.daYunDirection}
        </div>
      </div>

      {/* 四柱 + 动态同步大运/流年 */}
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[540px] grid-cols-6 gap-2">
          {bazi.pillars.map((p) => {
            const isDay = p.label === '日柱';
            return (
              <div
                key={p.label}
                className={`rounded-lg border p-3 text-center transition ${
                  isDay
                    ? 'border-[var(--ink-primary)] bg-[var(--bg-subtle)]/70'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="text-[11px] text-[var(--ink-muted)]">{p.label}</div>
                <div
                  className={`mt-1 text-xs font-medium ${
                    isDay ? 'text-[var(--accent-seal)]' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {p.stemTenGod}
                </div>

                {/* 天干 */}
                <div className="mt-2 flex items-center justify-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[p.stemElement]}`} />
                  <span className="font-serif-cn text-2xl font-semibold tracking-wider">
                    {p.stem}
                  </span>
                </div>

                {/* 地支 */}
                <div className="mt-1 flex items-center justify-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[p.branchElement]}`} />
                  <span className="font-serif-cn text-2xl font-semibold tracking-wider">
                    {p.branch}
                  </span>
                </div>

                {/* 藏干 */}
                <div className="mt-2.5 space-y-0.5 border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--ink-secondary)]">
                  {p.hiddenStems.map((h) => (
                    <div key={h.stem} className="flex items-center justify-between px-1">
                      <span className="font-serif-cn">{h.stem}</span>
                      <span className="text-[10px] text-[var(--ink-muted)]">{h.tenGod}</span>
                    </div>
                  ))}
                </div>

                {/* 长生 & 纳音 */}
                <div className="mt-2 border-t border-[var(--border-hairline)] pt-1.5 text-[10px] text-[var(--ink-muted)]">
                  <div>{p.twelveStage} · {p.naYin}</div>
                </div>

                {/* 实用神煞 */}
                {p.shenSha.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap justify-center gap-1">
                    {p.shenSha.slice(0, 3).map((s) => (
                      <span
                        key={s}
                        className={`rounded px-1 py-0.2 text-[10px] ${
                          s === '旬空'
                            ? 'bg-[var(--accent-seal)]/10 text-[var(--accent-seal)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* 实时同步大运列 */}
          <div className="rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 p-3 text-center">
            <div className="text-[11px] text-[var(--ink-muted)]">当前大运</div>
            <div className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
              {activeDaYun ? activeDaYun.stemTenGod : '童限'}
            </div>
            <div className="mt-2 flex items-center justify-center gap-1.5">
              {activeDaYun && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[STEM_ELEMENT[activeDaYun.stem]]}`}
                />
              )}
              <span className="font-serif-cn text-2xl font-semibold">
                {activeDaYun ? activeDaYun.stem : '—'}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-1.5">
              {activeDaYun && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[BRANCH_ELEMENT[activeDaYun.branch]]}`}
                />
              )}
              <span className="font-serif-cn text-2xl font-semibold">
                {activeDaYun ? activeDaYun.branch : '—'}
              </span>
            </div>
            <div className="mt-2.5 border-t border-[var(--border-hairline)] pt-2 text-[10px] text-[var(--ink-muted)]">
              {activeDaYun ? (
                <>
                  <div className="font-mono-num">
                    {activeDaYun.startAge}–{activeDaYun.endAge}岁
                  </div>
                  <div className="mt-0.5">{selectedPoint.daYunHalf}</div>
                  <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                    {activeDaYun.rating}
                  </div>
                </>
              ) : (
                <div>尚未交大运</div>
              )}
            </div>
          </div>

          {/* 实时同步流年列 */}
          <div className="rounded-lg border border-dashed border-[var(--accent-seal)]/50 bg-[var(--bg-canvas)]/60 p-3 text-center">
            <div className="font-mono-num text-[11px] text-[var(--accent-seal)]">
              {selectedPoint.year}流年
            </div>
            <div className="mt-1 text-xs font-medium text-[var(--ink-secondary)]">
              {selectedPoint.stemTenGod}
            </div>
            <div className="mt-2 flex items-center justify-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[STEM_ELEMENT[selectedPoint.stem]]}`}
              />
              <span className="font-serif-cn text-2xl font-semibold">
                {selectedPoint.stem}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[BRANCH_ELEMENT[selectedPoint.branch]]}`}
              />
              <span className="font-serif-cn text-2xl font-semibold">
                {selectedPoint.branch}
              </span>
            </div>
            <div className="mt-2.5 border-t border-[var(--border-hairline)] pt-2 text-[10px] text-[var(--ink-muted)]">
              <div className="font-mono-num">{selectedPoint.age} 虚岁</div>
              <div className="mt-0.5">{selectedPoint.branchTenGod}</div>
              <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                {selectedPoint.level}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 五行能量占比细条 */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[var(--ink-muted)]">
            {lang === 'zh' ? '五行定量分布（含藏干、月令旺相与合局权重）' : 'Five Elements Distribution'}
          </span>
          <span className="font-mono-num text-[var(--ink-secondary)]">
            强弱分 {q.strengthScore}/100 · {q.strengthLevel}（{q.strengthCategory}）
          </span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          {WUXING_LIST.map((el) => (
            <div
              key={el}
              style={{ width: `${q.elementScores[el]}%` }}
              className={`${WUXING_DOT[el]} transition-all`}
              title={`${el} ${q.elementScores[el]}%`}
            />
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
          {WUXING_LIST.map((el) => (
            <span key={el} className="inline-flex items-center gap-1 font-mono-num">
              <span className={`h-1.5 w-1.5 rounded-full ${WUXING_DOT[el]}`} />
              <span>{el}</span>
              <span className="text-[var(--ink-muted)]">{q.elementScores[el]}%</span>
            </span>
          ))}
        </div>
      </div>

      {/* 《千里命稿》核心诊断六格 */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
          <div className="text-[11px] text-[var(--ink-muted)]">格局判定</div>
          <div className="mt-1 text-sm font-semibold font-serif-cn">
            {q.patternType} · {q.patternName}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {q.patternBasis}
          </p>
        </div>

        <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
          <div className="text-[11px] text-[var(--ink-muted)]">用神 · 相神 · 喜忌</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded bg-[var(--ink-primary)] px-1.5 py-0.5 font-medium text-[var(--bg-surface)]">
              用 {q.yongShen.join(' ')}
            </span>
            <span className="rounded border border-[var(--accent-jade)]/50 px-1.5 py-0.5 text-[var(--accent-jade)]">
              相 {q.xiangShen.join(' ')}
            </span>
            {q.jiShen.length > 0 && (
              <span className="rounded border border-[var(--accent-seal)]/40 px-1.5 py-0.5 text-[var(--accent-seal)]">
                忌 {q.jiShen.join(' ')}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {q.yongShenReason}
          </p>
        </div>

        <div className="rounded-lg bg-[var(--bg-subtle)] p-3">
          <div className="text-[11px] text-[var(--ink-muted)]">寒暖燥湿与事业择向</div>
          <div className="mt-1 text-sm font-semibold">气候：{q.climateStatus}</div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {q.tiaoHouTip} {q.eightStepSummary.career}
          </p>
        </div>
      </div>

      {/* 原局刑冲合害（按力量排序） */}
      {q.relations.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] text-[var(--ink-muted)]">原局合冲（力量序）：</span>
          {q.relations.slice(0, 8).map((r, i) => (
            <span
              key={i}
              title={r.note}
              className="subtle-chip rounded-md px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]"
            >
              <strong className="font-medium text-[var(--ink-primary)]">{r.type}</strong>{' '}
              {r.participants.join('')}
              {r.resultElement ? `→${r.resultElement}` : ''}
            </span>
          ))}
        </div>
      )}

      {/* 原局特殊病药洞察（《千里命稿》&《中国古代算命术》） */}
      {q.specialDiagnoses.length > 0 && (
        <div className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs">
          <div className="mb-1 text-[11px] font-medium text-[var(--ink-muted)]">
            原局病药与古籍重点提示
          </div>
          <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            {q.specialDiagnoses.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent-seal)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 大运时间轴（点击联动主曲线） */}
      <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--ink-primary)]">
            大运排盘（点击任意步大运跳转曲线）
          </span>
          <span className="text-[11px] text-[var(--ink-muted)]">{bazi.startDaYunDetail}</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-9">
          {bazi.daYunList.map((dy) => {
            const active = selectedPoint.daYunIndex === dy.index;
            return (
              <button
                key={dy.index}
                type="button"
                onClick={() => onSelectAge(Math.min(80, dy.startAge))}
                className={`rounded-lg border px-2 py-2 text-center transition ${
                  active
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--ink-primary)]'
                }`}
              >
                <div className="font-mono-num text-[10px] opacity-75">
                  {dy.startAge}–{dy.endAge}岁
                </div>
                <div className="font-serif-cn mt-0.5 text-base font-semibold">{dy.ganZhi}</div>
                <div className="mt-0.5 text-[10px] opacity-80">{dy.rating}</div>
                <div className="font-mono-num mt-0.5 text-[9px] opacity-65">
                  {dy.firstHalfScore}/{dy.secondHalfScore}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
