import {
  BRANCH_ELEMENT,
  BRANCH_HIDDEN_STEMS,
  BRANCH_LIUCHONG,
  BRANCH_LIUHAI,
  BRANCH_LIUHE,
  BRANCH_SANHE,
  BRANCH_SANHUI,
  BRANCH_XING_PAIRS,
  DRY_BRANCHES,
  getTenGod,
  LU_BRANCH,
  SEASON_STATE_FACTOR,
  SEASON_WUXING_STATE,
  STEM_CLASHES,
  STEM_COMBINATIONS,
  STEM_ELEMENT,
  TIANYI_GUIREN,
  TWELVE_STAGE_POWER,
  WENCHANG_GUIREN,
  WET_BRANCHES,
  WUXING_CONTROLLED_BY,
  WUXING_CONTROLS,
  WUXING_GENERATED_BY,
  WUXING_GENERATES,
  YANG_REN_BRANCH,
} from './constants';
import type {
  ClassicalCitation,
  DaYunStep,
  EarthlyBranch,
  HeavenlyStem,
  Pillar,
  QianliAnalysis,
  RelationItem,
  StrengthLevel,
  TenGod,
  WuXing,
} from './types';

const ALL_WUXING: readonly WuXing[] = ['木', '火', '土', '金', '水'];

function uniqueElements(list: WuXing[]): WuXing[] {
  return Array.from(new Set(list));
}

function isPairMatch<T>(a: T, b: T, pair: [T, T]): boolean {
  return (a === pair[0] && b === pair[1]) || (a === pair[1] && b === pair[0]);
}

/**
 * 1. 分析原局刑冲合害（严格遵循《千里命稿·补充篇》力量排序：三会 > 三合 > 六冲 > 六合 > 刑害，紧贴优先，旬空减力）
 */
export function analyzeRelations(pillars: [Pillar, Pillar, Pillar, Pillar]): RelationItem[] {
  const relations: RelationItem[] = [];
  const branches = pillars.map((p) => p.branch);
  const stems = pillars.map((p) => p.stem);
  const labels = pillars.map((p) => p.label);

  // 三会方合（最高权重 100）
  const activeSanHuiElements = new Set<WuXing>();
  for (const sh of BRANCH_SANHUI) {
    const idxs = sh.branches
      .map((b) => branches.indexOf(b))
      .filter((i) => i !== -1);
    if (idxs.length === 3) {
      activeSanHuiElements.add(sh.element);
      relations.push({
        type: '三会',
        participants: [...sh.branches],
        positions: idxs.map((i) => labels[i]),
        resultElement: sh.element,
        powerRank: 100,
        note: `${sh.branches.join('')}三会${sh.element}方，势最雄厚，见冲仍作合论（《千里命稿·补充篇》）`,
      });
    }
  }

  // 三合局（权重 85）与半三合（权重 70，须含中神旺支子/午/卯/酉）
  for (const sh of BRANCH_SANHE) {
    const idxs = sh.branches
      .map((b) => branches.indexOf(b))
      .filter((i) => i !== -1);
    if (idxs.length === 3) {
      relations.push({
        type: '三合',
        participants: [...sh.branches],
        positions: idxs.map((i) => labels[i]),
        resultElement: sh.element,
        powerRank: 85,
        note: `${sh.branches.join('')}三合${sh.element}局，聚气成势（中神为${sh.wangBranch}）`,
      });
    } else if (idxs.length === 2 && branches.includes(sh.wangBranch)) {
      const presentBranches = sh.branches.filter((b) => branches.includes(b));
      relations.push({
        type: '半合',
        participants: presentBranches,
        positions: idxs.map((i) => labels[i]),
        resultElement: sh.element,
        powerRank: 70,
        note: `${presentBranches.join('')}半合${sh.element}局（得中神${sh.wangBranch}引化）`,
      });
    }
  }

  // 地支两两关系（六冲 > 六合 > 相刑 > 六害）
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const b1 = branches[i];
      const b2 = branches[j];
      const adjacent = j - i === 1;
      const kwNote =
        pillars[i].isKongWang || pillars[j].isKongWang ? '（逢旬空，力量减轻）' : '';
      const posNote = adjacent ? '紧贴力强' : '间隔力缓';

      for (const pair of BRANCH_LIUCHONG) {
        if (isPairMatch(b1, b2, pair)) {
          relations.push({
            type: '六冲',
            participants: [b1, b2],
            positions: [labels[i], labels[j]],
            powerRank: adjacent ? 75 : 58,
            note: `${b1}${b2}六冲，${posNote}${kwNote}`,
          });
        }
      }

      for (const item of BRANCH_LIUHE) {
        if (isPairMatch(b1, b2, item.pair)) {
          relations.push({
            type: '六合',
            participants: [b1, b2],
            positions: [labels[i], labels[j]],
            resultElement: item.element,
            powerRank: adjacent ? 60 : 44,
            note: `${b1}${b2}六合（化倾向${item.element}），${posNote}${kwNote}`,
          });
        }
      }

      for (const xing of BRANCH_XING_PAIRS) {
        if (isPairMatch(b1, b2, xing.pair)) {
          relations.push({
            type: '相刑',
            participants: [b1, b2],
            positions: [labels[i], labels[j]],
            powerRank: adjacent ? 36 : 20,
            note: `${b1}${b2}${xing.label}，${adjacent ? '紧贴须防' : '间隔单见影响极微'}${kwNote}`,
          });
        }
      }

      for (const hai of BRANCH_LIUHAI) {
        if (isPairMatch(b1, b2, hai)) {
          relations.push({
            type: '六害',
            participants: [b1, b2],
            positions: [labels[i], labels[j]],
            powerRank: adjacent ? 26 : 14,
            note: `${b1}${b2}相害，${adjacent ? '紧贴微碍' : '间隔影响甚微'}${kwNote}`,
          });
        }
      }
    }
  }

  // 天干关系（紧贴优先；势均力敌时克力 > 合力）
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const s1 = stems[i];
      const s2 = stems[j];
      const adjacent = j - i === 1;
      const posNote = adjacent ? '紧贴' : '间隔';

      for (const c of STEM_CLASHES) {
        if (isPairMatch(s1, s2, c)) {
          relations.push({
            type: '天干相克',
            participants: [s1, s2],
            positions: [labels[i], labels[j]],
            powerRank: adjacent ? 55 : 35,
            note: `${s1}${s2}相克（${posNote}，势均时克力胜于合力）`,
          });
        }
      }

      for (const comb of STEM_COMBINATIONS) {
        if (isPairMatch(s1, s2, comb.pair)) {
          relations.push({
            type: '天干五合',
            participants: [s1, s2],
            positions: [labels[i], labels[j]],
            resultElement: comb.element,
            powerRank: adjacent ? 50 : 30,
            note: `${s1}${s2}五合（${posNote}，合向${comb.element}）`,
          });
        }
      }
    }
  }

  return relations.sort((a, b) => b.powerRank - a.powerRank);
}

/**
 * 2. 强弱定量计算（综合得令、地支藏干权重、天干党众、十二长生得气、旬空与合局加成）
 */
function computeElementAndStrength(
  pillars: [Pillar, Pillar, Pillar, Pillar],
  relations: RelationItem[]
): {
  elementScores: Record<WuXing, number>;
  strengthScore: number;
  strengthLevel: StrengthLevel;
  strengthCategory: '身强' | '中和' | '身弱';
  climateStatus: QianliAnalysis['climateStatus'];
} {
  const monthBranch = pillars[1].branch;
  const dayMaster = pillars[2].stem;
  const dmElement = STEM_ELEMENT[dayMaster];
  const seasonStates = SEASON_WUXING_STATE[monthBranch];

  const raw: Record<WuXing, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };

  // 天干分值（月干、时干紧贴日主，权重略高；日主自身不计入外力党众，单独作为基准）
  const stemWeights = [9, 12, 0, 12];
  pillars.forEach((p, idx) => {
    const w = stemWeights[idx];
    if (w > 0) {
      const factor = SEASON_STATE_FACTOR[seasonStates[p.stemElement]];
      raw[p.stemElement] += w * factor;
    }
  });

  // 地支藏干分值（《千里命稿》：月支最重，日支次之，时年稍轻；旬空打折）
  const branchWeights = [11, 28, 16, 13];
  pillars.forEach((p, idx) => {
    const kwFactor = p.isKongWang ? 0.72 : 1.0;
    const baseW = branchWeights[idx] * kwFactor;
    for (const h of p.hiddenStems) {
      const factor = SEASON_STATE_FACTOR[seasonStates[h.element]];
      raw[h.element] += baseW * h.weight * factor;
    }
  });

  // 三会 / 三合 / 半合 / 紧贴六合增旺对应五行
  for (const r of relations) {
    if (r.type === '三会' && r.resultElement) {
      raw[r.resultElement] += 20;
    } else if (r.type === '三合' && r.resultElement) {
      raw[r.resultElement] += 15;
    } else if (r.type === '半合' && r.resultElement) {
      raw[r.resultElement] += 11;
      // 若午戌半合火或卯戌/寅午助火，燥土戌/未化火不泄火
      if (r.resultElement === '火' && (r.participants.includes('戌') || r.participants.includes('未'))) {
        raw['土'] = Math.max(2, raw['土'] * 0.55);
      }
    } else if (r.type === '六合' && r.resultElement) {
      raw[r.resultElement] += r.powerRank >= 55 ? 7 : 4;
    }
  }

  // 燥土火库规则（《千里命稿》五行燥湿论：戌/未见巳午火且天干透木火时，燥土助火势）
  const branchSet = new Set(pillars.map((p) => p.branch));
  if (
    (branchSet.has('戌') || branchSet.has('未')) &&
    (branchSet.has('午') || branchSet.has('巳'))
  ) {
    raw['火'] += 8;
  }

  // 归一化五行占比（总和 100）
  const totalRaw = ALL_WUXING.reduce((s, el) => s + raw[el], 0) || 1;
  const elementScores: Record<WuXing, number> = {
    木: Math.round((raw.木 / totalRaw) * 1000) / 10,
    火: Math.round((raw.火 / totalRaw) * 1000) / 10,
    土: Math.round((raw.土 / totalRaw) * 1000) / 10,
    金: Math.round((raw.金 / totalRaw) * 1000) / 10,
    水: Math.round((raw.水 / totalRaw) * 1000) / 10,
  };

  // 日主同党（比劫 + 印枭）
  const sealEl = WUXING_GENERATED_BY[dmElement];
  const samePartyPct = (raw[dmElement] + raw[sealEl] * 0.9) / totalRaw;

  // 得令加成（月令旺相 vs 囚死）
  const dmSeason = seasonStates[dmElement];
  const seasonBonus =
    dmSeason === '旺'
      ? 11
      : dmSeason === '相'
      ? 6
      : dmSeason === '休'
      ? -1
      : dmSeason === '囚'
      ? -6
      : -10;

  // 十二长生得气（《千里命稿·强弱篇》：四支皆看通根得气，月日为重，年时次之）
  const stageBonus =
    (TWELVE_STAGE_POWER[pillars[1].twelveStage] - 0.92) * 9 +
    (TWELVE_STAGE_POWER[pillars[2].twelveStage] - 0.92) * 7 +
    (TWELVE_STAGE_POWER[pillars[0].twelveStage] - 0.92) * 5 +
    (TWELVE_STAGE_POWER[pillars[3].twelveStage] - 0.92) * 5;

  // 若月支本气为燥土/火库且已与局中巳午半合火，火日主不作休论反增旺势
  const hasFireSemiOrHex = relations.some(
    (r) => (r.type === '半合' || r.type === '六合' || r.type === '三合') && r.resultElement === dmElement
  );
  const groupBonus = hasFireSemiOrHex ? 5 : 0;

  const strengthScore = Math.max(
    5,
    Math.min(95, Math.round(samePartyPct * 100 + seasonBonus + stageBonus + groupBonus))
  );

  let strengthLevel: StrengthLevel;
  let strengthCategory: '身强' | '中和' | '身弱';
  if (strengthScore >= 72) {
    strengthLevel = '最强';
    strengthCategory = '身强';
  } else if (strengthScore >= 62) {
    strengthLevel = '中强';
    strengthCategory = '身强';
  } else if (strengthScore >= 54) {
    strengthLevel = '次强';
    strengthCategory = '身强';
  } else if (strengthScore >= 46) {
    strengthLevel = '中和';
    strengthCategory = '中和';
  } else if (strengthScore >= 39) {
    strengthLevel = '次弱';
    strengthCategory = '身弱';
  } else if (strengthScore >= 29) {
    strengthLevel = '中弱';
    strengthCategory = '身弱';
  } else {
    strengthLevel = '最弱';
    strengthCategory = '身弱';
  }

  // 燥湿气候评估（《千里命稿》p.212）
  const wetCount = pillars.filter((p) => WET_BRANCHES.has(p.branch)).length;
  const dryCount = pillars.filter((p) => DRY_BRANCHES.has(p.branch)).length;
  const isWinter = ['亥', '子', '丑'].includes(monthBranch);
  const isSummer = ['巳', '午', '未'].includes(monthBranch);

  let climateStatus: QianliAnalysis['climateStatus'] = '平和';
  if (isWinter && (wetCount >= 2 || elementScores.水 + elementScores.金 >= 45)) {
    climateStatus = '寒湿';
  } else if (isSummer && (dryCount >= 2 || elementScores.火 + elementScores.木 >= 45)) {
    climateStatus = '燥热';
  } else if (dryCount >= 3 || (dryCount >= 2 && elementScores.火 >= 28)) {
    climateStatus = '偏燥';
  } else if (wetCount >= 3 || (wetCount >= 2 && elementScores.水 >= 28)) {
    climateStatus = '偏湿';
  }

  return {
    elementScores,
    strengthScore,
    strengthLevel,
    strengthCategory,
    climateStatus,
  };
}

/**
 * 3. 格局判定（严格遵循《千里命稿·格局篇 & 外格篇》）
 */
function determinePattern(
  pillars: [Pillar, Pillar, Pillar, Pillar],
  elementScores: Record<WuXing, number>,
  strengthScore: number,
  relations: RelationItem[]
): {
  patternType: '正格' | '外格';
  patternName: string;
  patternBasis: string;
  specialMode?: 'zhuanwang' | 'congcai' | 'congsha' | 'conger' | 'huaqi' | 'jianlu' | 'yueren';
  huaQiElement?: WuXing;
} {
  const dayMaster = pillars[2].stem;
  const dmEl = STEM_ELEMENT[dayMaster];
  const monthBranch = pillars[1].branch;
  const otherStems = [pillars[0].stem, pillars[1].stem, pillars[3].stem];

  const officerEl = WUXING_CONTROLLED_BY[dmEl];
  const wealthEl = WUXING_CONTROLS[dmEl];
  const outputEl = WUXING_GENERATES[dmEl];
  const sealEl = WUXING_GENERATED_BY[dmEl];

  // A. 专旺五格（成方/成局且绝官杀，且同党极旺）
  const hasSameGroup = relations.some(
    (r) => (r.type === '三会' || r.type === '三合') && r.resultElement === dmEl
  );
  if ((strengthScore >= 78 || (hasSameGroup && strengthScore >= 70)) && elementScores[officerEl] < 6) {
    const map: Record<WuXing, string> = {
      木: '曲直仁寿格',
      火: '炎上格',
      土: '稼穑格',
      金: '从革格',
      水: '润下格',
    };
    return {
      patternType: '外格',
      patternName: map[dmEl],
      patternBasis: `日主${dmEl}气专旺（强弱分 ${strengthScore}）且绝官杀克伐，依《千里命稿·外格篇》入${map[dmEl]}。`,
      specialMode: 'zhuanwang',
    };
  }

  // B. 化气五格（月干或时干与日干紧贴五合，月令助化神，无克破无妒合）
  const adjacentStems: HeavenlyStem[] = [pillars[1].stem, pillars[3].stem];
  for (const comb of STEM_COMBINATIONS) {
    if (!comb.pair.includes(dayMaster)) continue;
    const partner = comb.pair[0] === dayMaster ? comb.pair[1] : comb.pair[0];
    const matchCount = adjacentStems.filter((s) => s === partner).length;
    if (matchCount === 1) {
      const monthStateOfHua = SEASON_WUXING_STATE[monthBranch][comb.element];
      const breakerEl = WUXING_CONTROLLED_BY[comb.element];
      const hasStrongBreaker = elementScores[breakerEl] >= 22;
      if ((monthStateOfHua === '旺' || monthStateOfHua === '相') && !hasStrongBreaker) {
        return {
          patternType: '外格',
          patternName: `${comb.pair.join('')}化${comb.element}格`,
          patternBasis: `日干${dayMaster}与紧贴之${partner}五合，月令得化神${comb.element}旺相且无克破，依《千里命稿·外格篇》成化气格。`,
          specialMode: 'huaqi',
          huaQiElement: comb.element,
        };
      }
    }
  }

  // C. 从格（《千里命稿·外格篇》：日主极弱无根、天干无透出比劫印星帮扶，顺从最旺之势）
  const hasBranchRoot = pillars.some((p) =>
    p.hiddenStems.some((h) => h.element === dmEl && h.role === '本气')
  );
  const supportStemCount = otherStems.filter((s) => {
    const el = STEM_ELEMENT[s];
    return el === dmEl || el === sealEl;
  }).length;
  if (
    strengthScore <= 22 &&
    !hasBranchRoot &&
    supportStemCount === 0 &&
    elementScores[sealEl] < 10
  ) {
    const candidates: Array<{ el: WuXing; mode: 'congcai' | 'congsha' | 'conger'; name: string }> = [
      { el: wealthEl, mode: 'congcai', name: '从财格' },
      { el: officerEl, mode: 'congsha', name: '从杀格' },
      { el: outputEl, mode: 'conger', name: '从儿格' },
    ];
    candidates.sort((a, b) => elementScores[b.el] - elementScores[a.el]);
    const top = candidates[0];
    if (elementScores[top.el] >= 36) {
      return {
        patternType: '外格',
        patternName: top.name,
        patternBasis: `日主极弱无根无印（强弱分 ${strengthScore}），全局${top.el}势独盛（${elementScores[top.el]}%），依《千里命稿·外格篇》论${top.name}。`,
        specialMode: top.mode,
      };
    }
  }

  // D. 建禄格 / 月刃格（《千里命稿》明确：仅甲卯、庚酉、壬子取月刃）
  if (LU_BRANCH[dayMaster] === monthBranch) {
    return {
      patternType: '外格',
      patternName: '建禄格',
      patternBasis: `月支${monthBranch}为日干${dayMaster}之临官禄地，依《千里命稿·外格篇》定为建禄格。`,
      specialMode: 'jianlu',
    };
  }
  if (YANG_REN_BRANCH[dayMaster] === monthBranch) {
    return {
      patternType: '外格',
      patternName: '月刃格',
      patternBasis: `${dayMaster}生${monthBranch}月，依《千里命稿·外格篇》（唯甲卯、庚酉、壬子取刃）定为月刃格。`,
      specialMode: 'yueren',
    };
  }

  // E. 正八格（月支本气透干优先 → 次取中余气透干 → 均不透则取月支人元有力非比劫者）
  const monthHidden = pillars[1].hiddenStems;
  const isRegularTenGod = (tg: TenGod) => tg !== '比肩' && tg !== '劫财' && tg !== '日主';

  // 1) 月支本气透干
  const primary = monthHidden[0];
  if (isRegularTenGod(primary.tenGod) && otherStems.includes(primary.stem)) {
    return {
      patternType: '正格',
      patternName: `${primary.tenGod}格`,
      patternBasis: `月支${monthBranch}本气${primary.stem}（${primary.tenGod}）透出天干，依《千里命稿·格局篇》取${primary.tenGod}格。`,
    };
  }

  // 2) 月支中气/余气透干
  for (let i = 1; i < monthHidden.length; i++) {
    const h = monthHidden[i];
    if (isRegularTenGod(h.tenGod) && otherStems.includes(h.stem)) {
      return {
        patternType: '正格',
        patternName: `${h.tenGod}格`,
        patternBasis: `月支${monthBranch}藏干${h.stem}（${h.role}·${h.tenGod}）透出天干，依《千里命稿·格局篇》取${h.tenGod}格。`,
      };
    }
  }

  // 3) 均不透干，取月支本气（若本气为比劫则顺取中/余气）
  const fallback = monthHidden.find((h) => isRegularTenGod(h.tenGod));
  if (fallback) {
    return {
      patternType: '正格',
      patternName: `${fallback.tenGod}格`,
      patternBasis: `月支${monthBranch}人元虽未透干，然${fallback.stem}（${fallback.role}·${fallback.tenGod}）当令主事，依《千里命稿·格局篇》取${fallback.tenGod}格。`,
    };
  }

  // 极端情况（如阴干月支唯藏比劫，如乙生卯月已入建禄，甲生寅月已入建禄，几乎不会落入此分支）
  const strongestOther = otherStems
    .map((s) => getTenGod(dayMaster, s))
    .find((tg) => isRegularTenGod(tg)) ?? '食神';
  return {
    patternType: '正格',
    patternName: `${strongestOther}格`,
    patternBasis: `月支纯气归比劫，择天干得力之${strongestOther}成格。`,
  };
}

/**
 * 4. 用神、相神与喜忌五行推导（扶抑 + 成格 + 调候）
 */
function determineYongShen(
  pillars: [Pillar, Pillar, Pillar, Pillar],
  elementScores: Record<WuXing, number>,
  strengthCategory: '身强' | '中和' | '身弱',
  climateStatus: QianliAnalysis['climateStatus'],
  patternInfo: ReturnType<typeof determinePattern>
): {
  yongShen: WuXing[];
  xiangShen: WuXing[];
  xiShen: WuXing[];
  jiShen: WuXing[];
  tiaoHouTip: string;
  yongShenReason: string;
} {
  const dmEl = STEM_ELEMENT[pillars[2].stem];
  const sealEl = WUXING_GENERATED_BY[dmEl]; // 印枭
  const outputEl = WUXING_GENERATES[dmEl]; // 食伤
  const wealthEl = WUXING_CONTROLS[dmEl]; // 财星
  const officerEl = WUXING_CONTROLLED_BY[dmEl]; // 官杀

  const monthBranch = pillars[1].branch;
  let tiaoHouTip = '气候中和，以扶抑成格为主。';
  if (climateStatus === '寒湿' || ['亥', '子', '丑'].includes(monthBranch)) {
    tiaoHouTip = '生于冬令寒湿，调候首喜见「火」暖局解冻。';
  } else if (climateStatus === '燥热' || ['巳', '午', '未'].includes(monthBranch)) {
    tiaoHouTip = '生于夏令炎燥，调候首喜见「水」润泽降温。';
  } else if (climateStatus === '偏燥') {
    tiaoHouTip = '原局地支偏燥，宜见「水」润局制燥。';
  } else if (climateStatus === '偏湿') {
    tiaoHouTip = '原局湿气较重，宜见「火/燥土」温煦舒气。';
  }

  let yongShen: WuXing[] = [];
  let xiangShen: WuXing[] = [];
  let xiShen: WuXing[] = [];
  let jiShen: WuXing[] = [];
  let yongShenReason = '';

  // 外格特殊取用（《千里命稿·外格篇》速查表）
  if (patternInfo.specialMode === 'zhuanwang') {
    yongShen = [dmEl];
    xiangShen = [sealEl, outputEl];
    xiShen = uniqueElements([dmEl, sealEl, outputEl]);
    jiShen = uniqueElements([officerEl, wealthEl]);
    yongShenReason = `${patternInfo.patternName}当顺其旺势，用${dmEl}，喜${sealEl}生助、${outputEl}泄秀，最忌${officerEl}逆势犯旺。`;
  } else if (patternInfo.specialMode === 'congcai') {
    yongShen = [wealthEl];
    xiangShen = [outputEl];
    xiShen = uniqueElements([wealthEl, outputEl, officerEl]);
    jiShen = uniqueElements([dmEl, sealEl]);
    yongShenReason = `从财格弃命从财，用${wealthEl}，喜${outputEl}生财，大忌${dmEl}比劫夺财、${sealEl}印星帮身破格。`;
  } else if (patternInfo.specialMode === 'congsha') {
    yongShen = [officerEl];
    xiangShen = [wealthEl];
    xiShen = uniqueElements([officerEl, wealthEl]);
    jiShen = uniqueElements([dmEl, sealEl, outputEl]);
    yongShenReason = `从杀格以顺官杀之威为要，用${officerEl}，喜${wealthEl}生助，忌${outputEl}逆制与${dmEl}/${sealEl}扶身。`;
  } else if (patternInfo.specialMode === 'conger') {
    yongShen = [outputEl];
    xiangShen = [wealthEl];
    xiShen = uniqueElements([outputEl, wealthEl, dmEl]);
    jiShen = uniqueElements([sealEl, officerEl]);
    yongShenReason = `从儿格重我儿又见儿，用${outputEl}，喜${wealthEl}转生、${dmEl}助旺，最忌${sealEl}枭印夺食。`;
  } else if (patternInfo.specialMode === 'huaqi' && patternInfo.huaQiElement) {
    const hua = patternInfo.huaQiElement;
    const genHua = WUXING_GENERATED_BY[hua];
    const breakHua = WUXING_CONTROLLED_BY[hua];
    yongShen = [hua];
    xiangShen = [genHua];
    xiShen = uniqueElements([hua, genHua, WUXING_GENERATES[hua]]);
    jiShen = uniqueElements([breakHua]);
    yongShenReason = `${patternInfo.patternName}以化神${hua}为用，喜${genHua}生扶，忌${breakHua}克破化气。`;
  } else if (strengthCategory === '身强') {
    // 身强扶抑：先查是否「印重为病」（《千里命稿·格局篇》：印旺身强，用财破印、食伤泄秀，官杀生印反助病，不作喜论）
    const isHeavySeal =
      elementScores[sealEl] >= 30 &&
      climateStatus !== '偏燥' &&
      climateStatus !== '燥热';

    const hasOfficer = elementScores[officerEl] >= 8;
    const hasWealth = elementScores[wealthEl] >= 8;
    const hasOutput = elementScores[outputEl] >= 10;

    if (isHeavySeal) {
      if (climateStatus === '寒湿' || ['亥', '子', '丑'].includes(monthBranch)) {
        // 寒湿印重（如冬木水泛）：调候火与破印土并重
        yongShen = [outputEl === '火' ? '火' : wealthEl];
        xiangShen = [yongShen[0] === wealthEl ? outputEl : wealthEl];
      } else {
        yongShen = [wealthEl];
        xiangShen = [outputEl];
      }
      xiShen = uniqueElements([...yongShen, ...xiangShen]);
      jiShen = uniqueElements([sealEl, dmEl, officerEl]);
      yongShenReason = `日主${dmEl}身强且印星（${sealEl} ${elementScores[sealEl]}%）过旺为病，依《千里命稿·格局篇》宜以「${yongShen.join('')}」与「${xiangShen.join('')}」泄秀破印，忌「${sealEl}」印星、「${dmEl}」比劫及「${officerEl}」官杀再生印助病。`;
    } else {
      if (climateStatus === '偏燥' || climateStatus === '燥热') {
        // 燥热身强优先取水/金（如梅兰芳：丁火木旺燥，取金水）
        const coolChoices = [officerEl, wealthEl, outputEl].filter((e) => e === '水' || e === '金');
        if (coolChoices.length > 0) {
          yongShen = [coolChoices[0]];
          xiangShen =
            coolChoices.length > 1 ? [coolChoices[1]] : [WUXING_GENERATED_BY[coolChoices[0]]];
        }
      }

      if (yongShen.length === 0) {
        if (hasOfficer && hasWealth) {
          yongShen = [officerEl];
          xiangShen = [wealthEl];
        } else if (hasWealth && elementScores[sealEl] > 25) {
          yongShen = [wealthEl];
          xiangShen = [outputEl];
        } else if (hasOutput) {
          yongShen = [outputEl];
          xiangShen = [wealthEl];
        } else if (hasOfficer) {
          yongShen = [officerEl];
          xiangShen = [wealthEl];
        } else {
          yongShen = [wealthEl];
          xiangShen = [officerEl];
        }
      }

      xiShen = uniqueElements([...yongShen, ...xiangShen, officerEl, wealthEl, outputEl]).slice(
        0,
        3
      );
      jiShen = uniqueElements([dmEl, sealEl]);
      yongShenReason = `日主${dmEl}身强，依《千里命稿》扶抑法宜克泄耗；以「${yongShen.join('')}」为用、「${xiangShen.join('')}」为相，忌「${jiShen.join('')}」再增旺势。`;
    }
  } else if (strengthCategory === '身弱') {
    // 身弱扶抑：官杀重取印化杀，财星重取比劫分财，食伤重取印制食伤
    if (elementScores[officerEl] >= elementScores[wealthEl] && elementScores[officerEl] >= 18) {
      yongShen = [sealEl];
      xiangShen = [dmEl];
      yongShenReason = `日主${dmEl}身弱而官杀偏重，依《千里命稿》宜以「${sealEl}」印星化杀生身，辅以「${dmEl}」比劫帮扶。`;
    } else if (elementScores[wealthEl] >= 22) {
      yongShen = [dmEl];
      xiangShen = [sealEl];
      yongShenReason = `日主${dmEl}身弱而财势偏旺，依《千里命稿》宜以「${dmEl}」比劫分财任重，「${sealEl}」印星生扶为相。`;
    } else {
      yongShen = [sealEl];
      xiangShen = [dmEl];
      yongShenReason = `日主${dmEl}失令身弱，依《千里命稿》扶抑法以「${sealEl}」印星生身、「${dmEl}」比劫助气为用相。`;
    }

    xiShen = uniqueElements([...yongShen, ...xiangShen]);
    // 若寒湿且火为调候且不严重破印，提示微火暖局（不与主用神冲突）
    jiShen = uniqueElements([officerEl, wealthEl, outputEl]).filter((e) => !xiShen.includes(e));
  } else {
    // 中和之命（《千里命稿》p.263）：最喜岁运阴阳互补、寒暖调候
    if (climateStatus === '寒湿' || ['亥', '子', '丑'].includes(monthBranch)) {
      yongShen = ['火'];
      xiangShen = [dmEl === '火' ? '木' : WUXING_GENERATED_BY['火']];
    } else if (climateStatus === '燥热' || ['巳', '午', '未'].includes(monthBranch)) {
      yongShen = ['水'];
      xiangShen = ['金'];
    } else {
      yongShen = [wealthEl];
      xiangShen = [sealEl];
    }
    xiShen = uniqueElements([...yongShen, ...xiangShen]);
    jiShen = [];
    yongShenReason = `日主${dmEl}不强不弱、近于中和（《千里命稿》中和篇）；平素以调候通关「${yongShen.join('')}」为要，行帮身大运喜财官流年，行财官大运喜帮身流年。`;
  }

  return { yongShen, xiangShen, xiShen, jiShen, tiaoHouTip, yongShenReason };
}

/**
 * 综合执行《千里命稿》原局完整推演
 */
export function analyzeQianli(pillars: [Pillar, Pillar, Pillar, Pillar]): QianliAnalysis {
  const dayMaster = pillars[2].stem;
  const dayMasterElement = STEM_ELEMENT[dayMaster];
  const monthBranch = pillars[1].branch;
  const seasonState = SEASON_WUXING_STATE[monthBranch][dayMasterElement];

  const relations = analyzeRelations(pillars);
  const { elementScores, strengthScore, strengthLevel, strengthCategory, climateStatus } =
    computeElementAndStrength(pillars, relations);

  const patternInfo = determinePattern(pillars, elementScores, strengthScore, relations);
  const yongInfo = determineYongShen(
    pillars,
    elementScores,
    strengthCategory,
    climateStatus,
    patternInfo
  );

  // 性情与事业提炼（基于《千里命稿·评断篇》日主五行 + 主导格局）
  const personalityMap: Record<WuXing, string> = {
    木: '仁厚有条理，重成长与担当；旺则耿直进取，弱则宜防犹疑。',
    火: '明朗重礼，思维敏捷有感染力；旺则急切直爽，弱则内敛细腻。',
    土: '敦厚守信，务实稳重；旺则固执慢热，弱则包容善融。',
    金: '果决重义，讲求原则与效率；旺则刚锐，弱则清秀谨慎。',
    水: '聪慧机敏，善变通与谋略；旺则思绪翻涌，弱则沉静细密。',
  };

  const careerMap: Record<WuXing, string> = {
    木: '教育文化、内容策划、设计研发、生态健康、品牌生长类领域',
    火: '科技光电、传媒演艺、AI/互联网、营销公关、能源创意类领域',
    土: '建筑空间、资产管理、供应链运营、咨询顾问、平台基建类领域',
    金: '金融风控、法务合规、精密工程、硬件制造、战略裁决类领域',
    水: '跨境贸易、算法数据、航运物流、投资研究、流动性与创意服务领域',
  };

  const primaryUseEl = yongInfo.yongShen[0] ?? dayMasterElement;

  // 原局特殊病药诊断（严格依据《千里命稿》补充篇 & 《中国古代算命术》P118/P172/P290）
  const specialDiagnoses: string[] = [];
  const allTenGods = new Set<TenGod>([
    pillars[0].stemTenGod,
    pillars[1].stemTenGod,
    pillars[3].stemTenGod,
    ...pillars.map((p) => p.hiddenStems[0].tenGod),
  ]);
  const hasZhengGuan = allTenGods.has('正官');
  const hasQiSha = allTenGods.has('七杀');
  const hasShiShang = allTenGods.has('食神') || allTenGods.has('伤官');
  const hasExposedWealth = [pillars[0], pillars[1], pillars[3]].some(
    (p) => p.stemTenGod === '正财' || p.stemTenGod === '偏财'
  );

  // 1. 官杀并见（《千里命稿·补充篇·官杀并见》）
  if (hasZhengGuan && hasQiSha) {
    if (strengthCategory === '身强' && hasShiShang && !hasExposedWealth) {
      specialDiagnoses.push(
        '官杀并见（正官+七杀）且身强带食伤而天干缺财通关（《千里命稿·官杀并见》：主多磨折，须待岁运财星通关制印）'
      );
    } else {
      specialDiagnoses.push('官杀并见（正官与七杀同见，事业与感情宜择专一之道，忌摇摆）');
    }
  }

  // 2. 贪合忘官（《中国古代算命术》P290：透干食伤或他干合去正官）
  const stemPillars = [pillars[0], pillars[1], pillars[3]];
  const zhengGuanPillar = stemPillars.find((p) => p.stemTenGod === '正官');
  if (zhengGuanPillar) {
    const partnerPillar = stemPillars.find(
      (p) =>
        p !== zhengGuanPillar &&
        STEM_COMBINATIONS.some((c) => isPairMatch(p.stem, zhengGuanPillar.stem, c.pair))
    );
    if (partnerPillar) {
      specialDiagnoses.push(
        `天干「${partnerPillar.stem}${zhengGuanPillar.stem}」相合羁绊正官（《中国古代算命术》P290 贪合忘官：宜防目标分散或好事多磨）`
      );
    }
  }

  // 3. 枭印夺食核验（《中国古代算命术》P118 陈素庵《命理约言》：紧贴为忌，干支远隔则不忌）
  const xiaoIndex = [0, 1, 3].find((i) => pillars[i].stemTenGod === '偏印');
  const shiIndex = [0, 1, 3].find((i) => pillars[i].stemTenGod === '食神');
  if (xiaoIndex !== undefined && shiIndex !== undefined) {
    if (Math.abs(xiaoIndex - shiIndex) === 1) {
      specialDiagnoses.push(
        '偏印与食神天干紧贴（枭印夺食，急需偏财制印护食，防发挥受阻）'
      );
    } else {
      specialDiagnoses.push(
        '偏印与食神分居远隔（《中国古代算命术》P118 干支异处不直接夺食，但岁运逢枭旺仍须以财制印）'
      );
    }
  }

  // 4. 生方逢冲（寅申 / 巳亥紧贴六冲，《中国古代算命术》P172 引《滴天髓》）
  const shengFangClash = relations.find(
    (r) =>
      r.type === '六冲' &&
      r.powerRank >= 70 &&
      (isPairMatch(r.participants[0], r.participants[1], ['寅', '申']) ||
        isPairMatch(r.participants[0], r.participants[1], ['巳', '亥']))
  );
  if (shengFangClash) {
    specialDiagnoses.push(
      `生方「${shengFangClash.participants.join('')}」紧贴逢冲（《中国古代算命术》P172 引《滴天髓》：生方怕动，主奔波变动、适合离乡外拓）`
    );
  }

  // 5. 喜用支逢旬空（《千里命稿·旬空》）
  const emptyGoodPillar = pillars.find(
    (p) =>
      p.isKongWang &&
      (yongInfo.yongShen.includes(p.branchElement) || yongInfo.xiangShen.includes(p.branchElement))
  );
  if (emptyGoodPillar) {
    specialDiagnoses.push(
      `${emptyGoodPillar.label}喜用支「${emptyGoodPillar.branch}」落旬空（《千里命稿·旬空》：吉神逢空虚而不实，须待岁运合冲填实方显其力）`
    );
  }

  return {
    dayMaster,
    dayMasterElement,
    seasonState,
    strengthScore,
    strengthLevel,
    strengthCategory,
    elementScores,
    climateStatus,
    patternType: patternInfo.patternType,
    patternName: patternInfo.patternName,
    patternBasis: patternInfo.patternBasis,
    yongShen: yongInfo.yongShen,
    xiangShen: yongInfo.xiangShen,
    xiShen: yongInfo.xiShen,
    jiShen: yongInfo.jiShen,
    tiaoHouTip: yongInfo.tiaoHouTip,
    yongShenReason: yongInfo.yongShenReason,
    relations,
    specialDiagnoses,
    eightStepSummary: {
      strength: `${dayMaster}日主生于${monthBranch}月（${seasonState}），综合强弱分 ${strengthScore}/100，属「${strengthLevel}（${strengthCategory}）」。`,
      pattern: `定为${patternInfo.patternType}·「${patternInfo.patternName}」：${patternInfo.patternBasis}`,
      yongShen: yongInfo.yongShenReason,
      xiJi:
        yongInfo.jiShen.length > 0
          ? `喜神：${yongInfo.xiShen.join('、')}；忌神：${yongInfo.jiShen.join('、')}。`
          : `命局近中和，岁运贵在动态平衡（喜用调候：${yongInfo.xiShen.join('、')}）。`,
      climate: `原局气候${climateStatus}；${yongInfo.tiaoHouTip}`,
      personality: `${dayMaster}（${dayMasterElement}）日主配合${patternInfo.patternName}：${personalityMap[dayMasterElement]}`,
      career: `依用神「${primaryUseEl}」方向择业，较契合${careerMap[primaryUseEl]}。`,
    },
  };
}

/**
 * 计算单个五行对命局用神喜忌的效用分（-18 ~ +18）
 */
export function getElementUtility(el: WuXing, qianli: QianliAnalysis): number {
  if (qianli.yongShen.includes(el)) return 18;
  if (qianli.xiangShen.includes(el)) return 14;
  if (qianli.xiShen.includes(el)) return 9;
  if (qianli.jiShen.includes(el)) {
    // 若为第一忌神，负向更强
    return qianli.jiShen[0] === el ? -16 : -12;
  }
  return 1; // 闲神平顺
}

/** 计算地支按藏干加权后的效用分 */
export function getBranchUtility(branch: EarthlyBranch, qianli: QianliAnalysis): number {
  const hidden = BRANCH_HIDDEN_STEMS[branch];
  let sum = 0;
  for (const h of hidden) {
    sum += getElementUtility(STEM_ELEMENT[h.stem], qianli) * h.weight;
  }
  return sum;
}

/**
 * 5. 大运评分（严格按《千里命稿·运限篇》：前五年 7干3支，后五年 3干7支；并查原局克合羁绊）
 */
export function evaluateDaYunStep(
  stem: HeavenlyStem,
  branch: EarthlyBranch,
  pillars: [Pillar, Pillar, Pillar, Pillar],
  qianli: QianliAnalysis
): {
  firstHalfScore: number;
  secondHalfScore: number;
  rating: '善运' | '平运' | '恶运';
  summary: string;
} {
  let stemUtil = getElementUtility(STEM_ELEMENT[stem], qianli);
  let branchUtil = getBranchUtility(branch, qianli);

  // 原局是否合克大运天干（《千里命稿》：利于用神而被原局他神克合，主平庸）
  const natalStems = [pillars[0].stem, pillars[1].stem, pillars[3].stem];
  const stemCombined = natalStems.some((ns) =>
    STEM_COMBINATIONS.some((c) => isPairMatch(ns, stem, c.pair))
  );
  if (stemCombined) {
    stemUtil *= 0.65;
  }

  // 原局冲合大运地支
  const natalBranches = pillars.map((p) => p.branch);
  const clashCount = natalBranches.filter((nb) =>
    BRANCH_LIUCHONG.some((pair) => isPairMatch(nb, branch, pair))
  ).length;
  if (clashCount > 0) {
    branchUtil -= clashCount * 3.5;
  }

  // 前五年 7干3支；后五年 3干7支（映射到 0..100，中枢 56）
  const firstRaw = 0.7 * stemUtil + 0.3 * branchUtil;
  const secondRaw = 0.3 * stemUtil + 0.7 * branchUtil;

  const firstHalfScore = Math.max(20, Math.min(92, Math.round(56 + firstRaw * 1.45)));
  const secondHalfScore = Math.max(20, Math.min(92, Math.round(56 + secondRaw * 1.45)));
  const avg = (firstHalfScore + secondHalfScore) / 2;

  const rating: '善运' | '平运' | '恶运' =
    avg >= 64 ? '善运' : avg <= 48 ? '恶运' : '平运';

  const stemEl = STEM_ELEMENT[stem];
  const branchEl = BRANCH_ELEMENT[branch];
  const trendNote =
    firstHalfScore - secondHalfScore >= 7
      ? '前五年天干发力更优，宜早布局'
      : secondHalfScore - firstHalfScore >= 7
      ? '后五年地支渐入佳境，厚积薄发'
      : '前后十年气势相对连贯';

  const summary = `${stem}${branch}大运（干${stemEl}/支${branchEl}）：${rating}，${trendNote}。`;

  return { firstHalfScore, secondHalfScore, rating, summary };
}

/**
 * 6. 单年流年 × 大运 12 关系评分（严格遵循《千里命稿·流年篇》）
 */
export function evaluateBaziYear(
  yearStem: HeavenlyStem,
  yearBranch: EarthlyBranch,
  daYun: DaYunStep | null,
  age: number,
  pillars: [Pillar, Pillar, Pillar, Pillar],
  qianli: QianliAnalysis
): {
  score: number;
  daYunHalf: '童限' | '前五年(7干3支)' | '后五年(3干7支)';
  daYunLiuNianRelation: string;
  clashNotes: string[];
  citations: ClassicalCitation[];
} {
  const citations: ClassicalCitation[] = [];
  const clashNotes: string[] = [];

  // 1) 流年干支并看（《千里命稿·流年篇》：并看干支自生自克；《补充篇》：旬空减力）
  const yStemEl = STEM_ELEMENT[yearStem];
  const yBranchEl = BRANCH_ELEMENT[yearBranch];
  let yStemUtil = getElementUtility(yStemEl, qianli);
  let yBranchUtil = getBranchUtility(yearBranch, qianli);

  // 旬空减力（《千里命稿》铁律：流年地支落原局日空亡，吉凶发力打折，喜用逢空易雷声大雨点小）
  const dayKongWangSet = new Set(
    pillars.filter((p) => p.isKongWang).map((p) => p.branch)
  );
  // 也从日柱直接计算空亡二支，防止原局四柱本身未含空亡支时漏判
  const dayStemIdx = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'].indexOf(
    pillars[2].stem
  );
  const dayBranchIdx = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(
    pillars[2].branch
  );
  const xunStart = (dayBranchIdx - dayStemIdx + 12) % 12;
  const allBranches: EarthlyBranch[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  dayKongWangSet.add(allBranches[(xunStart + 10) % 12]);
  dayKongWangSet.add(allBranches[(xunStart + 11) % 12]);

  if (dayKongWangSet.has(yearBranch)) {
    yBranchUtil *= 0.45;
    clashNotes.push(
      `流年支「${yearBranch}」落原局旬空（《千里命稿》：喜用逢空发力打折，易雷声大雨点小、临门卡顿）`
    );
  }

  // 干支自生/自克（利而另一字生助则吉倍，利而另一字克挫则吉减）
  if (WUXING_GENERATES[yStemEl] === yBranchEl || WUXING_GENERATES[yBranchEl] === yStemEl) {
    if (yStemUtil > 0 && yBranchUtil > 0) {
      yStemUtil *= 1.15;
      yBranchUtil *= 1.15;
    } else if (yStemUtil < 0 && yBranchUtil < 0) {
      yStemUtil *= 1.12;
      yBranchUtil *= 1.12;
    }
  } else if (WUXING_CONTROLS[yStemEl] === yBranchEl || WUXING_CONTROLS[yBranchEl] === yStemEl) {
    // 盖头/截脚，吉凶力减轻
    yStemUtil *= 0.85;
    yBranchUtil *= 0.85;
  }

  // 中和之命特别法则（《千里命稿》p.263：行帮身运喜财官年，行财官运喜帮身年）
  const dmEl = qianli.dayMasterElement;
  const sealEl = WUXING_GENERATED_BY[dmEl];
  let zhongheBonus = 0;
  if (qianli.strengthCategory === '中和' && daYun) {
    const dyIsSupport = [dmEl, sealEl].includes(STEM_ELEMENT[daYun.stem]);
    const yrIsSupport = [dmEl, sealEl].includes(yStemEl);
    if (dyIsSupport !== yrIsSupport) {
      zhongheBonus = 8;
      citations.push({
        source: '千里命稿',
        chapter: '强弱篇·中和论',
        rule: '中和之命行帮身运喜财官年、行财官运喜帮身年，岁运阴阳互补为吉。',
      });
    } else {
      zhongheBonus = -5;
    }
  }

  // 流年自身吉凶基准分（0..100）
  const yearBaseUtil = yStemUtil * 0.45 + yBranchUtil * 0.55 + zhongheBonus;
  const yearGood = yearBaseUtil >= 5;
  const yearBad = yearBaseUtil <= -5;

  // 2) 大运分（前五年7:3 / 后五年3:7；未起运童限以月柱为基）
  let daYunHalf: '童限' | '前五年(7干3支)' | '后五年(3干7支)' = '童限';
  let daYunScore = 56;
  let daYunRating: '善运' | '平运' | '恶运' = '平运';

  if (daYun) {
    const offsetInDaYun = age - daYun.startAge;
    if (offsetInDaYun < 5) {
      daYunHalf = '前五年(7干3支)';
      daYunScore = daYun.firstHalfScore;
    } else {
      daYunHalf = '后五年(3干7支)';
      daYunScore = daYun.secondHalfScore;
    }
    daYunRating = daYunScore >= 63 ? '善运' : daYunScore <= 49 ? '恶运' : '平运';

    citations.push({
      source: '千里命稿',
      chapter: '运限篇·大运折衷法',
      rule: `大运「${daYun.ganZhi}」行至${daYunHalf}，依原书前五年70%天干+30%地支、后五年30%天干+70%地支权重核算。`,
    });
  } else {
    citations.push({
      source: '千里命稿',
      chapter: '运限篇·童限',
      rule: '尚未交大运，依原局月令与流年干支论吉凶起伏。',
    });
  }

  // 3) 流年 × 大运 12 关系定性
  let daYunLiuNianRelation = '平运平年 · 稳步前行';
  let synergyAdjust = 0;

  if (daYunRating === '善运' && yearGood) {
    daYunLiuNianRelation = '善运善年 · 大吉顺遂';
    synergyAdjust = 6;
  } else if (daYunRating === '善运' && yearBad) {
    daYunLiuNianRelation = '善运恶年 · 吉凶互见（大势护航，防局部波折）';
    synergyAdjust = -2;
  } else if (daYunRating === '善运') {
    daYunLiuNianRelation = '善运平年 · 顺势积蓄';
    synergyAdjust = 2;
  } else if (daYunRating === '恶运' && yearGood) {
    daYunLiuNianRelation = '恶运善年 · 困中得救（把握年度窗口）';
    synergyAdjust = 3;
  } else if (daYunRating === '恶运' && yearBad) {
    daYunLiuNianRelation = '恶运恶年 · 谨守蓄势（忌冒进）';
    synergyAdjust = -7;
  } else if (daYunRating === '恶运') {
    daYunLiuNianRelation = '恶运平年 · 潜修守成';
    synergyAdjust = -2;
  } else if (yearGood) {
    daYunLiuNianRelation = '平运善年 · 乘机可为';
    synergyAdjust = 3;
  } else if (yearBad) {
    daYunLiuNianRelation = '平运恶年 · 审慎避险';
    synergyAdjust = -3;
  }

  citations.push({
    source: '千里命稿',
    chapter: '流年篇·岁运并论',
    rule: `流年「${yearStem}${yearBranch}」（干${yStemEl}/支${yBranchEl}）遇${daYun ? daYun.ganZhi + '大运' : '童限'}，属「${daYunLiuNianRelation.split(' · ')[0]}」。`,
  });

  // 4) 岁运冲合刑害修正
  let clashAdjust = 0;
  const dayPillar = pillars[2];
  const monthPillar = pillars[1];

  // 岁运并临
  if (daYun && daYun.stem === yearStem && daYun.branch === yearBranch) {
    clashNotes.push(`岁运并临（${yearStem}${yearBranch}双现），当年变动显著`);
    clashAdjust += yearGood ? 5 : -8;
  }

  // 天克地冲日柱 / 月柱
  const clashesDayBranch = BRANCH_LIUCHONG.some((p) => isPairMatch(dayPillar.branch, yearBranch, p));
  const clashesDayStem = STEM_CLASHES.some((p) => isPairMatch(dayPillar.stem, yearStem, p));
  if (clashesDayBranch && clashesDayStem) {
    clashNotes.push(`流年与日柱${dayPillar.ganZhi}天克地冲，主环境/情感/岗位大幅变动`);
    clashAdjust -= 9;
  } else if (clashesDayBranch) {
    clashNotes.push(`流年冲日支${dayPillar.branch}（夫妻宫/坐支动摇）`);
    clashAdjust -= 5;
  }

  const clashesMonthBranch = BRANCH_LIUCHONG.some((p) =>
    isPairMatch(monthPillar.branch, yearBranch, p)
  );
  if (clashesMonthBranch) {
    clashNotes.push(`流年冲月令提纲${monthPillar.branch}，事业或居所易有转折`);
    clashAdjust -= 4;
  }

  // 流年与大运地支相冲（岁运相冲）
  if (daYun && BRANCH_LIUCHONG.some((p) => isPairMatch(daYun.branch, yearBranch, p))) {
    clashNotes.push(`流年${yearBranch}冲大运${daYun.branch}（岁运交战），宜防计划生变`);
    clashAdjust -= 5;
  }

  // 流年与月干/年干五合（《中国古代算命术》P171：合去喜用减吉，合住忌神反减凶！）
  const combinesMonthStem = STEM_COMBINATIONS.some((c) =>
    isPairMatch(monthPillar.stem, yearStem, c.pair)
  );
  if (combinesMonthStem) {
    const isMonthJi = qianli.jiShen.includes(monthPillar.stemElement);
    if (monthPillar.stemTenGod === '正官' || !isMonthJi) {
      clashNotes.push(
        `流年干「${yearStem}」合绊月干「${monthPillar.stem}（${monthPillar.stemTenGod}）」，职场/事务推进易反复拖延`
      );
      clashAdjust -= 5;
    } else {
      clashNotes.push(
        `流年干「${yearStem}」合住月干忌神「${monthPillar.stem}」，反有去病减压之效`
      );
      clashAdjust += 3;
    }
  }

  // 流年干合住年干忌神（如丁壬合去忌神偏印）
  if (
    STEM_COMBINATIONS.some((c) => isPairMatch(pillars[0].stem, yearStem, c.pair)) &&
    qianli.jiShen.includes(pillars[0].stemElement)
  ) {
    clashNotes.push(
      `流年干「${yearStem}」合住年干忌神「${pillars[0].stem}（${pillars[0].stemTenGod}）」，有助解开原局掣肘`
    );
    clashAdjust += 4;
  }

  // 流年支逢原局天乙贵人 / 文昌（《千里命稿》五大实用神煞 & 《中国古代算命术》P137-139）
  if (TIANYI_GUIREN[dayPillar.stem].includes(yearBranch)) {
    clashNotes.push(`流年支「${yearBranch}」为日主天乙贵人，逢难易得助力`);
    clashAdjust += 3;
  }
  if (
    WENCHANG_GUIREN[dayPillar.stem] === yearBranch ||
    WENCHANG_GUIREN[pillars[0].stem] === yearBranch
  ) {
    clashNotes.push(`流年支「${yearBranch}」引动文昌，利学业考试、竞赛评优与作品表达`);
    clashAdjust += 3;
  }

  const clashesNatalStem = [pillars[0], pillars[1], pillars[3]].find((p) =>
    STEM_CLASHES.some((pair) => isPairMatch(p.stem, yearStem, pair))
  );
  if (clashesNatalStem) {
    clashNotes.push(
      `流年干「${yearStem}」与${clashesNatalStem.label}「${clashesNatalStem.stem}（${clashesNatalStem.stemTenGod}）」相克，发挥易受掣肘`
    );
    clashAdjust -= 4;
  }

  // 流年与原局地支自刑（辰辰/午午/酉酉/亥亥）
  const selfXingBranches: EarthlyBranch[] = ['辰', '午', '酉', '亥'];
  if (
    selfXingBranches.includes(yearBranch) &&
    pillars.some((p) => p.branch === yearBranch)
  ) {
    clashNotes.push(`流年「${yearBranch}${yearBranch}」自刑，内心易焦躁内耗、自我施压`);
    clashAdjust -= 4;
  }

  // 流年补成原局三合局或半合局（引动喜忌）
  const natalBranchSet = new Set(pillars.map((p) => p.branch));
  for (const sh of BRANCH_SANHE) {
    if (!sh.branches.includes(yearBranch)) continue;
    const othersPresent = sh.branches.filter((b) => b !== yearBranch && natalBranchSet.has(b));
    if (!natalBranchSet.has(yearBranch) && othersPresent.length === 2) {
      const isGoodEl = qianli.xiShen.includes(sh.element) || qianli.yongShen.includes(sh.element);
      clashNotes.push(
        `流年${yearBranch}与原局${othersPresent.join('')}合成${sh.element}局（${isGoodEl ? '助喜用' : '增忌神'}）`
      );
      clashAdjust += isGoodEl ? 7 : -6;
    } else if (
      !dayKongWangSet.has(yearBranch) &&
      othersPresent.length >= 1 &&
      (yearBranch === sh.wangBranch || othersPresent.includes(sh.wangBranch))
    ) {
      const isGoodEl = qianli.xiShen.includes(sh.element) || qianli.yongShen.includes(sh.element);
      if (isGoodEl) {
        clashNotes.push(
          `流年${yearBranch}与原局${othersPresent.join('')}半合${sh.element}局（助喜用发力）`
        );
        clashAdjust += 4;
      }
    }
  }

  // 合成年度八字分（大运占 58%，流年占 42%）
  const yearNormScore = Math.max(18, Math.min(94, 56 + yearBaseUtil * 1.45));
  const combined = daYunScore * 0.58 + yearNormScore * 0.42 + synergyAdjust + clashAdjust;
  const finalScore = Math.max(15, Math.min(96, Math.round(combined)));

  return {
    score: finalScore,
    daYunHalf,
    daYunLiuNianRelation,
    clashNotes,
    citations,
  };
}
