import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import type { DaYunStep, LifeCurvePoint, LifeCurveSummary } from '../engine';
import { TEXT, type Lang } from '../i18n/translations';

type CurveMode = 'total' | 'bazi' | 'ziwei' | 'overlay';

interface LifeCurveChartProps {
  lang: Lang;
  curve: LifeCurveSummary;
  daYunList: DaYunStep[];
  selectedAge: number;
  onSelectAge: (age: number) => void;
}

const W = 960;
const H = 310;
const PAD_L = 42;
const PAD_R = 22;
const PAD_T = 44;
const PAD_B = 34;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function LifeCurveChart({
  lang,
  curve,
  daYunList,
  selectedAge,
  onSelectAge,
}: LifeCurveChartProps) {
  const t = TEXT[lang];
  const [mode, setMode] = useState<CurveMode>('total');
  const [hoverAge, setHoverAge] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const points = curve.points;
  const maxAge = points.length || 80;

  const xForAge = (age: number) => PAD_L + ((age - 1) / Math.max(1, maxAge - 1)) * PLOT_W;
  const yForScore = (score: number) => {
    const clamped = Math.max(10, Math.min(100, score));
    return PAD_T + ((100 - clamped) / 90) * PLOT_H;
  };

  const getScore = (p: LifeCurvePoint, m: CurveMode) =>
    m === 'bazi' ? p.baziScore : m === 'ziwei' ? p.ziweiScore : p.totalScore;

  const { mainPath, areaPath, baziPath, ziweiPath } = useMemo(() => {
    const mainCoords = points.map((p) => ({
      x: xForAge(p.age),
      y: yForScore(getScore(p, mode === 'overlay' ? 'total' : mode)),
    }));
    const mPath = buildSmoothPath(mainCoords);
    const baselineY = PAD_T + PLOT_H;
    const aPath =
      mainCoords.length > 0
        ? `${mPath} L ${mainCoords[mainCoords.length - 1].x.toFixed(1)} ${baselineY} L ${mainCoords[0].x.toFixed(1)} ${baselineY} Z`
        : '';

    const bPath = buildSmoothPath(
      points.map((p) => ({ x: xForAge(p.age), y: yForScore(p.baziScore) }))
    );
    const zPath = buildSmoothPath(
      points.map((p) => ({ x: xForAge(p.age), y: yForScore(p.ziweiScore) }))
    );

    return { mainPath: mPath, areaPath: aPath, baziPath: bPath, ziweiPath: zPath };
  }, [points, mode]);

  const activePoint =
    points.find((p) => p.age === (hoverAge ?? selectedAge)) ?? points[0];
  const selectedPoint = points.find((p) => p.age === selectedAge) ?? points[0];

  const currentCalendarYear = new Date().getFullYear();
  const currentYearPoint = points.find((p) => p.year === currentCalendarYear);

  const pickAgeFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * W;
    const ratio = (relX - PAD_L) / PLOT_W;
    const age = Math.max(1, Math.min(maxAge, Math.round(ratio * (maxAge - 1)) + 1));
    return age;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const age = pickAgeFromClientX(e.clientX);
    if (age !== undefined) setHoverAge(age);
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const age = pickAgeFromClientX(e.clientX);
    if (age !== undefined) onSelectAge(age);
  };

  const peakAges = new Set(curve.peakYears.map((p) => p.age));
  const valleyAges = new Set(curve.valleyYears.map((p) => p.age));

  return (
    <section className="surface-card rounded-xl p-4 sm:p-6">
      {/* 顶栏标题与模式切换 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight font-serif-cn sm:text-xl">
              {t.curveTitle}
            </h2>
            <span className="font-mono-num subtle-chip rounded-full px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]">
              {t.avgScore} {curve.averageScore}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{t.curveSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
            {(
              [
                ['total', t.modeBoth],
                ['bazi', t.modeBazi],
                ['ziwei', t.modeZiwei],
                ['overlay', t.modeOverlay],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  mode === k
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
            <button
              type="button"
              onClick={() => onSelectAge(Math.max(1, selectedAge - 1))}
              className="p-1.5 text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
              title="上一年"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-num px-2 text-xs font-medium">
              {selectedPoint.year} · {selectedPoint.age}岁
            </span>
            <button
              type="button"
              onClick={() => onSelectAge(Math.min(maxAge, selectedAge + 1))}
              className="p-1.5 text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
              title="下一年"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 极简 SVG 主曲线 */}
      <div className="relative mt-4 w-full overflow-x-auto">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[640px] cursor-crosshair select-none"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverAge(null)}
          onClick={handleClick}
          role="img"
          aria-label="0-80岁人生运势曲线"
        >
          <defs>
            <linearGradient id="inkAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.13" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* 大运十年交替浅底纹 + 顶部干支标注 */}
          {daYunList.map((dy, idx) => {
            if (dy.startAge > maxAge) return null;
            const x1 = xForAge(Math.max(1, dy.startAge));
            const x2 = xForAge(Math.min(maxAge, dy.endAge));
            const width = Math.max(0, x2 - x1);
            const midX = (x1 + x2) / 2;
            const isSelectedDecade =
              selectedAge >= dy.startAge && selectedAge <= dy.endAge;
            return (
              <g key={dy.index}>
                <rect
                  x={x1}
                  y={PAD_T - 22}
                  width={width}
                  height={PLOT_H + 22}
                  fill="currentColor"
                  opacity={isSelectedDecade ? 0.055 : idx % 2 === 0 ? 0.025 : 0}
                />
                <line
                  x1={x1}
                  y1={PAD_T - 22}
                  x2={x1}
                  y2={PAD_T + PLOT_H}
                  stroke="currentColor"
                  strokeOpacity={0.09}
                  strokeDasharray="2 3"
                />
                {width > 36 && (
                  <text
                    x={midX}
                    y={PAD_T - 8}
                    textAnchor="middle"
                    className="fill-[var(--ink-muted)] text-[11px] font-serif-cn"
                    fontWeight={isSelectedDecade ? 600 : 400}
                  >
                    {dy.ganZhi}
                  </text>
                )}
              </g>
            );
          })}

          {/* 水平参考刻度线 (30, 50, 70, 90) */}
          {[30, 50, 70, 90].map((val) => {
            const y = yForScore(val);
            return (
              <g key={val}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={W - PAD_R}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity={val === 50 ? 0.16 : 0.07}
                  strokeDasharray={val === 50 ? '4 4' : undefined}
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="font-mono-num fill-[var(--ink-muted)] text-[10px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* 横轴底线与岁数刻度 */}
          <line
            x1={PAD_L}
            y1={PAD_T + PLOT_H}
            x2={W - PAD_R}
            y2={PAD_T + PLOT_H}
            stroke="currentColor"
            strokeOpacity={0.18}
          />
          {[1, 10, 20, 30, 40, 50, 60, 70, 80].map((age) => {
            const x = xForAge(age);
            const pt = points[age - 1];
            return (
              <g key={age}>
                <line
                  x1={x}
                  y1={PAD_T + PLOT_H}
                  x2={x}
                  y2={PAD_T + PLOT_H + 4}
                  stroke="currentColor"
                  strokeOpacity={0.25}
                />
                <text
                  x={x}
                  y={PAD_T + PLOT_H + 17}
                  textAnchor="middle"
                  className="font-mono-num fill-[var(--ink-muted)] text-[10px]"
                >
                  {age}岁
                </text>
                {pt && (
                  <text
                    x={x}
                    y={PAD_T + PLOT_H + 29}
                    textAnchor="middle"
                    className="font-mono-num fill-[var(--ink-muted)] text-[9px]"
                    opacity={0.75}
                  >
                    {pt.year}
                  </text>
                )}
              </g>
            );
          })}

          {/* 面积渐变填充 */}
          <path d={areaPath} fill="url(#inkAreaGrad)" />

          {/* 叠加对照模式下的八字与紫微参考线 */}
          {mode === 'overlay' && (
            <>
              <path
                d={baziPath}
                fill="none"
                stroke="var(--accent-jade)"
                strokeWidth={1.35}
                strokeDasharray="4 3"
                opacity={0.75}
              />
              <path
                d={ziweiPath}
                fill="none"
                stroke="var(--accent-seal)"
                strokeWidth={1.25}
                strokeDasharray="2 3"
                opacity={0.65}
              />
            </>
          )}

          {/* 主曲线 */}
          <path
            d={mainPath}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 高峰 / 蛰伏标记点 */}
          {mode !== 'bazi' &&
            mode !== 'ziwei' &&
            points.map((p) => {
              if (!peakAges.has(p.age) && !valleyAges.has(p.age)) return null;
              const isPeak = peakAges.has(p.age);
              const cx = xForAge(p.age);
              const cy = yForScore(p.totalScore);
              return (
                <g key={p.age}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill={isPeak ? 'var(--accent-jade)' : 'var(--accent-seal)'}
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  />
                </g>
              );
            })}

          {/* 今年标记（若在生命周期内） */}
          {currentYearPoint && (
            <g>
              <line
                x1={xForAge(currentYearPoint.age)}
                y1={PAD_T}
                x2={xForAge(currentYearPoint.age)}
                y2={PAD_T + PLOT_H}
                stroke="var(--accent-seal)"
                strokeWidth={1}
                strokeDasharray="3 3"
                opacity={0.55}
              />
              <text
                x={xForAge(currentYearPoint.age)}
                y={PAD_T + 10}
                textAnchor="middle"
                className="fill-[var(--accent-seal)] text-[9px] font-medium"
              >
                {lang === 'zh' ? '今' : 'Now'}
              </text>
            </g>
          )}

          {/* 当前选中/悬停游标 */}
          {activePoint && (
            <g>
              <line
                x1={xForAge(activePoint.age)}
                y1={PAD_T - 4}
                x2={xForAge(activePoint.age)}
                y2={PAD_T + PLOT_H}
                stroke="currentColor"
                strokeWidth={1}
                strokeOpacity={0.45}
              />
              <circle
                cx={xForAge(activePoint.age)}
                cy={yForScore(
                  getScore(activePoint, mode === 'overlay' ? 'total' : mode)
                )}
                r={5.5}
                fill="var(--ink-primary)"
                stroke="var(--bg-surface)"
                strokeWidth={2}
              />
            </g>
          )}
        </svg>

        {/* 叠加图例 + 悬停实时预览条 */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
          <div className="flex flex-wrap items-center gap-3">
            {mode === 'overlay' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 bg-[var(--ink-primary)]" />
                  {t.modeBoth}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--accent-jade)]" />
                  {t.modeBazi}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-4 border-t-2 border-dotted border-[var(--accent-seal)]" />
                  {t.modeZiwei}
                </span>
              </>
            ) : (
              <span className="font-mono-num text-[var(--ink-muted)]">
                {activePoint.year} · {activePoint.age}岁 · {activePoint.ganZhi}年 · 大运
                {activePoint.daYunGanZhi}（{activePoint.daYunHalf}） · 综合{' '}
                <strong className="text-[var(--ink-primary)]">{activePoint.totalScore}</strong>
              </span>
            )}
          </div>

          {/* 快捷跳转高峰 / 蛰伏 / 今年 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {currentYearPoint && (
              <button
                type="button"
                onClick={() => onSelectAge(currentYearPoint.age)}
                className="rounded-full border border-[var(--accent-seal)]/40 px-2 py-0.5 text-[11px] text-[var(--accent-seal)] transition hover:bg-[var(--accent-seal)] hover:text-white"
              >
                {lang === 'zh' ? `今年 ${currentYearPoint.year}` : `Now ${currentYearPoint.year}`}
              </button>
            )}
            {curve.peakYears.map((p) => (
              <button
                key={`pk-${p.age}`}
                type="button"
                onClick={() => onSelectAge(p.age)}
                className="subtle-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--accent-jade)] transition hover:border-[var(--accent-jade)]"
              >
                <TrendingUp className="h-3 w-3" />
                <span className="font-mono-num">
                  {p.age}岁({p.totalScore})
                </span>
              </button>
            ))}
            {curve.valleyYears.slice(0, 2).map((p) => (
              <button
                key={`vl-${p.age}`}
                type="button"
                onClick={() => onSelectAge(p.age)}
                className="subtle-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--ink-muted)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              >
                <TrendingDown className="h-3 w-3" />
                <span className="font-mono-num">
                  {p.age}岁({p.totalScore})
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
