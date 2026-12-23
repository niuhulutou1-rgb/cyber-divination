import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { FullReadingResult, LifeCurvePoint } from '../engine';

interface ShareCardModalProps {
  open: boolean;
  result: FullReadingResult;
  selectedPoint: LifeCurvePoint;
  onClose: () => void;
}

export function ShareCardModal({
  open,
  result,
  selectedPoint,
  onClose,
}: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cardTheme, setCardTheme] = useState<'paper' | 'ink'>('paper');

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1440;
    canvas.width = W;
    canvas.height = H;

    const isDark = cardTheme === 'ink';
    const bg = isDark ? '#0D0D0F' : '#FAFAF7';
    const cardBg = isDark ? '#151518' : '#FFFFFF';
    const border = isDark ? '#2A2A30' : '#E5E3DC';
    const ink = isDark ? '#F3F2EE' : '#171716';
    const muted = isDark ? '#8C8B85' : '#73726C';
    const seal = isDark ? '#E05A5A' : '#A82424';
    const jade = isDark ? '#2DD4BF' : '#0F766E';

    // 背景
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 外框细线
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // 左上角朱红方印
    ctx.strokeStyle = seal;
    ctx.lineWidth = 3;
    ctx.strokeRect(86, 86, 54, 54);
    ctx.fillStyle = seal;
    ctx.font = '600 30px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('命', 113, 115);

    // 标题
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = '600 40px "Songti SC", "STSong", serif';
    ctx.fillText('赛博算命 · 人生运势志', 162, 108);
    ctx.fillStyle = muted;
    ctx.font = '400 22px -apple-system, "PingFang SC", sans-serif';
    const subjectName = result.input.name ? `${result.input.name} · ` : '';
    ctx.fillText(
      `${subjectName}${result.input.gender === 'male' ? '乾造' : '坤造'} · ${result.bazi.solarText} · 八字紫微双盘`,
      162,
      146
    );

    // 分隔线
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(86, 186);
    ctx.lineTo(W - 86, 186);
    ctx.stroke();

    // 四柱卡片区
    const colW = (W - 172 - 36) / 4;
    result.bazi.pillars.forEach((p, idx) => {
      const x = 86 + idx * (colW + 12);
      const y = 216;
      const h = 210;
      ctx.fillStyle = cardBg;
      ctx.fillRect(x, y, colW, h);
      ctx.strokeStyle = idx === 2 ? ink : border;
      ctx.lineWidth = idx === 2 ? 2.5 : 1.5;
      ctx.strokeRect(x, y, colW, h);

      ctx.textAlign = 'center';
      ctx.fillStyle = muted;
      ctx.font = '400 20px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(`${p.label} · ${p.stemTenGod}`, x + colW / 2, y + 34);

      ctx.fillStyle = ink;
      ctx.font = '600 62px "Songti SC", "STSong", serif';
      ctx.fillText(`${p.stem}${p.branch}`, x + colW / 2, y + 114);

      ctx.fillStyle = muted;
      ctx.font = '400 18px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(`${p.twelveStage} · ${p.naYin}`, x + colW / 2, y + 176);
    });

    // 格局与用神摘要栏
    const q = result.bazi.qianli;
    ctx.fillStyle = cardBg;
    ctx.fillRect(86, 452, W - 172, 134);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(86, 452, W - 172, 134);

    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = '600 26px "Songti SC", "STSong", serif';
    ctx.fillText(
      `格局：${q.patternName}   |   强弱：${q.strengthLevel}（${q.strengthScore}/100）   |   用神：${q.yongShen.join('、')}`,
      116,
      498
    );
    ctx.fillStyle = muted;
    ctx.font = '400 21px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(
      `紫微：${result.ziwei.fiveElementsClass} · 命主${result.ziwei.soulStar} · 身主${result.ziwei.bodyStar} · 气候${q.climateStatus}`,
      116,
      546
    );

    // 0-80岁 人生运势曲线卡片
    const chartX = 86;
    const chartY = 616;
    const chartW = W - 172;
    const chartH = 420;
    ctx.fillStyle = cardBg;
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.strokeStyle = border;
    ctx.strokeRect(chartX, chartY, chartW, chartH);

    ctx.fillStyle = ink;
    ctx.font = '600 26px "Songti SC", "STSong", serif';
    ctx.fillText('0–80 岁人生运势曲线（双盘定量融合）', chartX + 28, chartY + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.font = '400 20px monospace';
    ctx.fillText(`AVG ${result.curve.averageScore}`, chartX + chartW - 28, chartY + 42);

    // 曲线绘图区
    const px = chartX + 46;
    const py = chartY + 86;
    const pw = chartW - 80;
    const ph = chartH - 144;
    const pts = result.curve.points;

    const xAt = (age: number) => px + ((age - 1) / (pts.length - 1)) * pw;
    const yAt = (score: number) => py + ((100 - Math.max(10, Math.min(100, score))) / 90) * ph;

    // 网格线
    [30, 50, 70, 90].forEach((v) => {
      const yy = yAt(v);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, yy);
      ctx.lineTo(px + pw, yy);
      ctx.stroke();
    });

    // 曲线路径 + 阴影
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const cx = xAt(pt.age);
      const cy = yAt(pt.totalScore);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // 标记高峰年
    result.curve.peakYears.forEach((pk) => {
      const cx = xAt(pk.age);
      const cy = yAt(pk.totalScore);
      ctx.fillStyle = jade;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '500 18px -apple-system, sans-serif';
      ctx.fillText(`${pk.age}岁`, cx, cy - 16);
    });

    // 标记当前选中年
    const sx = xAt(selectedPoint.age);
    const sy = yAt(selectedPoint.totalScore);
    ctx.strokeStyle = seal;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, py);
    ctx.lineTo(sx, py + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = seal;
    ctx.beginPath();
    ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // X 轴标注
    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = '400 18px monospace';
    [1, 20, 40, 60, 80].forEach((a) => {
      ctx.fillText(`${a}岁`, xAt(a), py + ph + 30);
    });

    // 底部高峰/聚焦总结区
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = '600 24px "Songti SC", "STSong", serif';
    ctx.fillText(
      `聚焦流年：${selectedPoint.year} 年（${selectedPoint.age}岁 · ${selectedPoint.ganZhi}） · 综合 ${selectedPoint.totalScore} 分`,
      86,
      1096
    );
    ctx.fillStyle = muted;
    ctx.font = '400 21px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(
      `${selectedPoint.daYunLiuNianRelation} · 大运 ${selectedPoint.daYunGanZhi}（${selectedPoint.daYunHalf}）`,
      86,
      1138
    );

    const peaksLine = result.curve.peakYears
      .map((p) => `${p.year}年(${p.age}岁·${p.totalScore}分)`)
      .join('  /  ');
    ctx.fillStyle = jade;
    ctx.fillText(`人生代表高峰：${peaksLine}`, 86, 1188);

    ctx.fillStyle = muted;
    ctx.fillText(`调候与择向：${q.tiaoHouTip}`, 86, 1236);

    // 底部开源印记
    ctx.strokeStyle = border;
    ctx.beginPath();
    ctx.moveTo(86, 1300);
    ctx.lineTo(W - 86, 1300);
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.font = '400 19px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('依《千里命稿》大运7:3权重法 × 紫微斗数四化 · 纯前端本地推演', 86, 1344);
    ctx.textAlign = 'right';
    ctx.font = '500 19px monospace';
    ctx.fillText('CYBER DIVINATION · OPEN SOURCE', W - 86, 1344);
  }, [open, result, selectedPoint, cardTheme]);

  if (!open) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const name = result.input.name || `${result.bazi.pillars[2].ganZhi}日主`;
    link.download = `赛博算命-${name}-人生运势.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="surface-card flex max-h-[92vh] w-full max-w-lg flex-col rounded-xl p-4 sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif-cn text-base font-semibold">导出极简人生运势长图</h3>
            <p className="text-xs text-[var(--ink-muted)]">
              1080×1440 高清 PNG，适合发小红书 / 朋友圈 / X
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCardTheme('paper')}
              className={`rounded-md px-2.5 py-1 ${
                cardTheme === 'paper'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              宣纸白
            </button>
            <button
              type="button"
              onClick={() => setCardTheme('ink')}
              className={`rounded-md px-2.5 py-1 ${
                cardTheme === 'ink'
                  ? 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              墨韵黑
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg-surface)] transition hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            <span>保存高清 PNG</span>
          </button>
        </div>

        <div className="mt-3 overflow-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2">
          <canvas ref={canvasRef} className="mx-auto h-auto w-full max-w-[400px] rounded shadow-xs" />
        </div>
      </div>
    </div>
  );
}
