import { astro } from 'iztro';
import type {
  BaziResult,
  BirthInput,
  ZiweiPalaceInfo,
  ZiweiResult,
  ZiweiStarInfo,
  ZiweiYearHoroscope,
} from './types';

const LUCKY_MINORS = new Set([
  '左辅', '右弼', '文昌', '文曲', '天魁', '天钺', '禄存', '天马',
]);
const SHA_MINORS = new Set([
  '擎羊', '陀罗', '火星', '铃星', '地空', '地劫',
]);
const BRIGHTNESS_SCORE: Record<string, number> = {
  庙: 4.5,
  旺: 3.0,
  得: 1.8,
  利: 0.8,
  平: 0,
  不: -1.5,
  陷: -3.0,
};

function hourToIztroTimeIndex(hour: number): number {
  if (hour === 0) return 0; // 早子时
  if (hour === 23) return 12; // 晚子时
  return Math.floor((hour + 1) / 2);
}

function getSanFangSiZheng(index: number): number[] {
  return [index, (index + 6) % 12, (index + 4) % 12, (index + 8) % 12];
}

function findStarPalaceIndex(palaces: ZiweiPalaceInfo[], starName: string): number {
  for (const p of palaces) {
    if (
      p.majorStars.some((s) => s.name === starName) ||
      p.minorStars.some((s) => s.name === starName)
    ) {
      return p.index;
    }
  }
  return -1;
}

function scorePalaceCluster(palaces: ZiweiPalaceInfo[], centerIdx: number): number {
  const sfsz = getSanFangSiZheng(centerIdx);
  let score = 0;

  sfsz.forEach((idx, rank) => {
    const weight = rank === 0 ? 1.0 : rank === 1 ? 0.65 : 0.45; // 本宫最重、对宫次之、三合辅助
    const p = palaces[idx];
    for (const s of p.majorStars) {
      if (s.brightness && BRIGHTNESS_SCORE[s.brightness] !== undefined) {
        score += BRIGHTNESS_SCORE[s.brightness] * weight;
      }
      if (s.mutagen === '禄') score += 4 * weight;
      else if (s.mutagen === '权') score += 2.5 * weight;
      else if (s.mutagen === '科') score += 2 * weight;
      else if (s.mutagen === '忌') score -= 4 * weight;
    }
    for (const m of p.minorStars) {
      if (LUCKY_MINORS.has(m.name)) score += 1.6 * weight;
      else if (SHA_MINORS.has(m.name)) score -= 2.1 * weight;
    }
  });

  return score;
}

export function calculateZiwei(
  input: BirthInput,
  bazi: BaziResult,
  maxAge = 80
): ZiweiResult {
  const adj = bazi.trueSolarTime.adjustedDate;
  const solarStr = `${adj.year}-${adj.month}-${adj.day}`;
  const timeIndex = hourToIztroTimeIndex(adj.hour);
  const genderStr = input.gender === 'male' ? '男' : '女';

  const ast = astro.bySolar(solarStr, timeIndex, genderStr, true, 'zh-CN');

  const palaces: ZiweiPalaceInfo[] = ast.palaces.map((p, idx) => {
    const majorStars: ZiweiStarInfo[] = p.majorStars.map((s) => ({
      name: s.name,
      type: 'major',
      brightness: s.brightness || undefined,
      mutagen: s.mutagen || undefined,
    }));
    const minorStars: ZiweiStarInfo[] = p.minorStars.map((s) => ({
      name: s.name,
      type: 'minor',
      brightness: s.brightness || undefined,
      mutagen: s.mutagen || undefined,
    }));
    const adjectiveStars = p.adjectiveStars.map((s) => s.name);

    return {
      index: idx,
      name: p.name,
      heavenlyStem: p.heavenlyStem,
      earthlyBranch: p.earthlyBranch,
      isBodyPalace: p.isBodyPalace,
      isOriginalPalace: p.isOriginalPalace,
      majorStars,
      minorStars,
      adjectiveStars,
      decadalRange: [p.decadal.range[0], p.decadal.range[1]],
      changsheng12: p.changsheng12,
      sanFangSiZheng: getSanFangSiZheng(idx),
    };
  });

  const soulPalaceIndex = Math.max(
    0,
    palaces.findIndex((p) => p.name === '命宫')
  );
  const bodyPalaceIndex = Math.max(
    0,
    palaces.findIndex((p) => p.isBodyPalace)
  );

  // 逐年推演 1..maxAge 虚岁的大限 + 流年四化运势
  const yearlyMap: Record<number, ZiweiYearHoroscope> = {};
  const mutagenLabels = ['禄', '权', '科', '忌'] as const;

  for (let age = 1; age <= maxAge; age++) {
    const targetYear = adj.year + age - 1;
    const h = ast.horoscope(`${targetYear}-06-15`);
    const decIdx = h.decadal.index;
    const yrIdx = h.yearly.index;

    const decMutagen: Record<string, string> = {};
    h.decadal.mutagen.forEach((star, i) => {
      if (mutagenLabels[i] && star) decMutagen[mutagenLabels[i]] = star;
    });

    const yrMutagen: Record<string, string> = {};
    h.yearly.mutagen.forEach((star, i) => {
      if (mutagenLabels[i] && star) yrMutagen[mutagenLabels[i]] = star;
    });

    const decSfsz = getSanFangSiZheng(decIdx);
    const yrSfsz = getSanFangSiZheng(yrIdx);

    const decBase = scorePalaceCluster(palaces, decIdx);
    const yrBase = scorePalaceCluster(palaces, yrIdx);

    let mutagenDelta = 0;
    const highlights: string[] = [];

    const checkMutagen = (
      scopeLabel: string,
      mutagenMap: Record<string, string>,
      targetSfsz: number[],
      centerIdx: number,
      weight: number
    ) => {
      const luStar = mutagenMap['禄'];
      const quanStar = mutagenMap['权'];
      const keStar = mutagenMap['科'];
      const jiStar = mutagenMap['忌'];

      if (luStar) {
        const idx = findStarPalaceIndex(palaces, luStar);
        if (targetSfsz.includes(idx)) {
          mutagenDelta += 8.5 * weight;
          highlights.push(`${scopeLabel}${luStar}化禄照命`);
        }
      }
      if (quanStar) {
        const idx = findStarPalaceIndex(palaces, quanStar);
        if (targetSfsz.includes(idx)) {
          mutagenDelta += 5.5 * weight;
          highlights.push(`${scopeLabel}${quanStar}化权入三方`);
        }
      }
      if (keStar) {
        const idx = findStarPalaceIndex(palaces, keStar);
        if (targetSfsz.includes(idx)) {
          mutagenDelta += 4.5 * weight;
          highlights.push(`${scopeLabel}${keStar}化科增贵`);
        }
      }
      if (jiStar) {
        const idx = findStarPalaceIndex(palaces, jiStar);
        if (idx === centerIdx || idx === (centerIdx + 6) % 12) {
          mutagenDelta -= 9.5 * weight;
          highlights.push(`${scopeLabel}${jiStar}化忌冲照命迁线`);
        } else if (targetSfsz.includes(idx)) {
          mutagenDelta -= 5.0 * weight;
          highlights.push(`${scopeLabel}${jiStar}化忌入三合`);
        }
      }
    };

    checkMutagen('大限', decMutagen, decSfsz, decIdx, 0.75);
    checkMutagen('流年', yrMutagen, yrSfsz, yrIdx, 1.0);

    // 大限与流年双化忌同冲流年命迁线
    const decJiPalace = decMutagen['忌'] ? findStarPalaceIndex(palaces, decMutagen['忌']) : -1;
    const yrJiPalace = yrMutagen['忌'] ? findStarPalaceIndex(palaces, yrMutagen['忌']) : -1;
    const yrAxis = [yrIdx, (yrIdx + 6) % 12];
    if (yrAxis.includes(decJiPalace) && yrAxis.includes(yrJiPalace)) {
      mutagenDelta -= 6;
      highlights.push('大限流年化忌叠冲，宜以静制动');
    }

    // 流年化忌直击本命命宫或本命官禄宫（即便不在流年三方，本人体感压力依然明显）
    const natalCareerIdx = palaces.findIndex((p) => p.name === '官禄');
    if (yrJiPalace === soulPalaceIndex) {
      mutagenDelta -= 10;
      highlights.push(`流年${yrMutagen['忌']}化忌直冲本命命宫，易感心累卡顿`);
    } else if (yrJiPalace === natalCareerIdx && yrJiPalace !== -1) {
      mutagenDelta -= 7;
      highlights.push(`流年${yrMutagen['忌']}化忌入本命官禄宫，事业推进需防波折`);
    }

    // 流年官禄宫空宫独坐煞星（如陀罗/擎羊/空劫），求职或事业流程易拖延打转
    const yrCareerPalace = palaces[(yrIdx + 4) % 12];
    if (yrCareerPalace && yrCareerPalace.majorStars.length === 0) {
      const careerSha = yrCareerPalace.minorStars
        .filter((m) => SHA_MINORS.has(m.name))
        .map((m) => m.name);
      if (careerSha.length > 0) {
        mutagenDelta -= 6;
        highlights.push(`流年官禄宫无主星遇${careerSha.join('、')}，求职/事业易拖延磨人`);
      }
    }

    // 双禄或禄权科同会
    const decLuPalace = decMutagen['禄'] ? findStarPalaceIndex(palaces, decMutagen['禄']) : -1;
    const yrLuPalace = yrMutagen['禄'] ? findStarPalaceIndex(palaces, yrMutagen['禄']) : -1;
    if (yrSfsz.includes(decLuPalace) && yrSfsz.includes(yrLuPalace)) {
      mutagenDelta += 6;
      highlights.push('双禄会照流年三方，机缘丰厚');
    }

    const rawScore = 58 + decBase * 0.55 + yrBase * 0.45 + mutagenDelta;
    const score = Math.max(18, Math.min(95, Math.round(rawScore)));

    const decPalaceName = palaces[decIdx]?.name ?? '命宫';
    const yrPalaceName = palaces[yrIdx]?.name ?? '命宫';

    if (highlights.length === 0) {
      highlights.push(`大限行${decPalaceName}宫，流年入${yrPalaceName}宫，星曜平顺`);
    }

    yearlyMap[targetYear] = {
      year: targetYear,
      age,
      decadalPalaceIndex: decIdx,
      decadalPalaceName: decPalaceName,
      decadalStem: h.decadal.heavenlyStem,
      decadalMutagen: decMutagen,
      yearlyPalaceIndex: yrIdx,
      yearlyPalaceName: yrPalaceName,
      yearlyStem: h.yearly.heavenlyStem,
      yearlyMutagen: yrMutagen,
      score,
      highlights: highlights.slice(0, 4),
    };
  }

  return {
    soulStar: ast.soul,
    bodyStar: ast.body,
    fiveElementsClass: ast.fiveElementsClass,
    chineseDate: ast.chineseDate,
    lunarDate: ast.lunarDate,
    solarDate: ast.solarDate,
    timeRange: ast.timeRange,
    zodiac: ast.zodiac,
    sign: ast.sign,
    palaces,
    soulPalaceIndex,
    bodyPalaceIndex,
    yearlyMap,
  };
}
