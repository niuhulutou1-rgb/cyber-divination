import { SixtyCycleYear } from 'tyme4ts';
import { BRANCH_HIDDEN_STEMS, getTenGod } from './constants';
import { evaluateBaziYear } from './qianli';
import type {
  BaziResult,
  ClassicalCitation,
  EarthlyBranch,
  HeavenlyStem,
  LifeCurvePoint,
  LifeCurveSummary,
  ZiweiResult,
} from './types';

function scoreToLevel(score: number): LifeCurvePoint['level'] {
  if (score >= 76) return '大吉';
  if (score >= 64) return '顺遂';
  if (score >= 52) return '平稳';
  if (score >= 40) return '起伏';
  return '谨守';
}

export function buildLifeCurve(
  bazi: BaziResult,
  ziwei: ZiweiResult,
  maxAge = 80
): LifeCurveSummary {
  const birthYear = bazi.trueSolarTime.adjustedDate.year;
  const dayMaster = bazi.pillars[2].stem;
  const points: LifeCurvePoint[] = [];

  for (let age = 1; age <= maxAge; age++) {
    const year = birthYear + age - 1;
    const ganZhi = SixtyCycleYear.fromYear(year).getSixtyCycle().getName();
    const stem = ganZhi[0] as HeavenlyStem;
    const branch = ganZhi[1] as EarthlyBranch;

    const daYun =
      bazi.daYunList.find((d) => age >= d.startAge && age <= d.endAge) ?? null;

    const bzEval = evaluateBaziYear(
      stem,
      branch,
      daYun,
      age,
      bazi.pillars,
      bazi.qianli
    );

    const zwYear = ziwei.yearlyMap[year];
    const ziweiScore = zwYear ? zwYear.score : 58;

    // 双盘融合：62% 《千里命稿》八字量化 + 38% 紫微大限流年四化
    const totalScore = Math.max(
      15,
      Math.min(96, Math.round(bzEval.score * 0.62 + ziweiScore * 0.38))
    );
    const level = scoreToLevel(totalScore);

    const citations: ClassicalCitation[] = [...bzEval.citations];
    if (zwYear) {
      citations.push({
        source: '紫微斗数',
        chapter: '大限流年四化',
        rule: `大限行「${zwYear.decadalPalaceName}宫」（${zwYear.decadalStem}干四化），流年入「${zwYear.yearlyPalaceName}宫」（${zwYear.yearlyStem}干四化）：${zwYear.highlights[0] ?? '星象平顺'}。`,
      });
    }

    const stemTenGod = getTenGod(dayMaster, stem);
    const branchTenGod = getTenGod(dayMaster, BRANCH_HIDDEN_STEMS[branch][0].stem);

    const summaryParts = [
      `${year}年（${age}岁 · ${ganZhi}流年，${stemTenGod}/${branchTenGod}）`,
      bzEval.daYunLiuNianRelation.split(' · ')[0],
      zwYear?.highlights[0] ?? '',
    ].filter(Boolean);

    points.push({
      age,
      year,
      ganZhi,
      stem,
      branch,
      stemTenGod,
      branchTenGod,
      daYunIndex: daYun ? daYun.index : -1,
      daYunGanZhi: daYun ? daYun.ganZhi : '童限',
      daYunHalf: bzEval.daYunHalf,
      baziScore: bzEval.score,
      ziweiScore,
      totalScore,
      level,
      daYunLiuNianRelation: bzEval.daYunLiuNianRelation,
      clashNotes: bzEval.clashNotes,
      ziweiHighlights: zwYear?.highlights ?? [],
      summary: summaryParts.join('；') + '。',
      citations,
    });
  }

  // 提取成年期（18~75岁）最具代表性的高峰、低谷与转折年
  const adultPoints = points.filter((p) => p.age >= 18 && p.age <= 75);
  const pickSpacedTop = (list: LifeCurvePoint[], asc: boolean, count: number) => {
    const sorted = [...list].sort((a, b) =>
      asc ? a.totalScore - b.totalScore : b.totalScore - a.totalScore
    );
    const picked: LifeCurvePoint[] = [];
    for (const item of sorted) {
      if (picked.every((p) => Math.abs(p.age - item.age) >= 6)) {
        picked.push(item);
        if (picked.length === count) break;
      }
    }
    return picked.sort((a, b) => a.age - b.age);
  };

  const peakYears = pickSpacedTop(adultPoints, false, 3);
  const valleyYears = pickSpacedTop(adultPoints, true, 3);

  const turningPoints: LifeCurvePoint[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const delta = Math.abs(curr.totalScore - prev.totalScore);
    if (
      curr.age >= 15 &&
      curr.age <= 75 &&
      (delta >= 13 || (curr.daYunIndex !== prev.daYunIndex && delta >= 8))
    ) {
      if (turningPoints.every((t) => Math.abs(t.age - curr.age) >= 5)) {
        turningPoints.push(curr);
      }
    }
  }

  const averageScore = Math.round(
    points.reduce((s, p) => s + p.totalScore, 0) / (points.length || 1)
  );

  return {
    points,
    peakYears,
    valleyYears,
    turningPoints: turningPoints.slice(0, 5),
    averageScore,
  };
}
