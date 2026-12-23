import { WUXING_CONTROLLED_BY, WUXING_CONTROLS, WUXING_GENERATES } from './constants';
import type {
  FullReadingResult,
  LifeCurvePoint,
  WuXing,
  ZiweiPalaceInfo,
} from './types';

export interface CausalInsight {
  conclusion: string;
  reason: string;
}

export interface DimensionAnalysis {
  id: 'career' | 'wealth' | 'love' | 'family' | 'friends' | 'children' | 'health' | 'spirit';
  title: string;
  titleEn: string;
  headline: string;
  items: CausalInsight[];
}

function getPalace(result: FullReadingResult, name: string): ZiweiPalaceInfo {
  return (
    result.ziwei.palaces.find((p) => p.name === name) ?? result.ziwei.palaces[0]
  );
}

function getEffectiveStars(
  result: FullReadingResult,
  palace: ZiweiPalaceInfo
): { stars: string[]; borrowed: boolean; fullText: string } {
  if (palace.majorStars.length > 0) {
    const stars = palace.majorStars.map((s) => s.name);
    const fullText = palace.majorStars
      .map((s) => `${s.name}${s.brightness ?? ''}${s.mutagen ? '化' + s.mutagen : ''}`)
      .join('、');
    return { stars, borrowed: false, fullText };
  }
  const oppIdx = palace.sanFangSiZheng[1];
  const opp = result.ziwei.palaces[oppIdx];
  const stars = opp.majorStars.map((s) => s.name);
  const fullText = `本宫空宫，借对宫（${opp.name}）${opp.majorStars.map((s) => `${s.name}${s.brightness ?? ''}${s.mutagen ? '化' + s.mutagen : ''}`).join('、')}`;
  return { stars, borrowed: true, fullText };
}

function hasAny(list: string[], targets: string[]): boolean {
  return targets.some((t) => list.includes(t));
}

function describePalaceMinors(palace: ZiweiPalaceInfo): string {
  const names = palace.minorStars.map((m) => m.name);
  return names.length > 0 ? names.join('、') : '无显著辅煞';
}

const CAREER_INDUSTRY_MAP: Record<WuXing, string> = {
  木: '教育文化、内容策划、设计研发、健康生态、品牌成长类行业',
  火: 'AI/互联网科技、传媒创意、品牌营销、视觉设计、光电能源类行业',
  土: '资产管理、建筑空间、供应链运营、咨询顾问、平台基建类行业',
  金: '金融风控、法务合规、精密制造、硬科技工程、战略决策类行业',
  水: '算法数据、跨境贸易、投资研究、物流航运、咨询与创意服务类行业',
};

const WUXING_DIRECTION_MAP: Record<WuXing, string> = {
  木: '东方、东南方',
  火: '南方、东南方',
  土: '中部或本地核心枢纽城市',
  金: '西方、西北方',
  水: '北方、沿海或近水城市',
};

const WUXING_ORGAN_MAP: Record<WuXing, { organ: string; symptom: string }> = {
  木: { organ: '肝胆与筋骨神经', symptom: '肩颈酸紧、用眼疲劳、情绪憋闷或偏头痛' },
  火: { organ: '心血管与睡眠循环', symptom: '心火偏亢或末梢循环偏凉、多梦浅眠' },
  土: { organ: '脾胃与消化代谢', symptom: '脾胃虚寒、吃生冷易胀、湿气偏重或易困倦' },
  金: { organ: '呼吸系统与皮肤大肠', symptom: '换季呼吸道敏感、鼻咽偏干或皮肤易过敏' },
  水: { organ: '肾气泌尿与内分泌保暖', symptom: '畏寒怕冷、腰腹酸乏、水湿代谢偏慢' },
};

/**
 * 纯前端本地确定性「八大维度因果解析引擎」
 * 严格遵循《千里命稿》+《中国古代算命术》+ 紫微十二宫，每一条结论都明确给出「因为遇到了什么」
 */
export function buildEightDimensions(
  result: FullReadingResult,
  selectedPoint: LifeCurvePoint
): DimensionAnalysis[] {
  const { bazi, ziwei, curve, input } = result;
  const q = bazi.qianli;
  const isFemale = input.gender === 'female';

  const soulP = getPalace(result, '命宫');
  const careerP = getPalace(result, '官禄');
  const wealthP = getPalace(result, '财帛');
  const loveP = getPalace(result, '夫妻');
  const parentsP = getPalace(result, '父母');
  const siblingP = getPalace(result, '兄弟');
  const homeP = getPalace(result, '田宅');
  const friendP = getPalace(result, '仆役');
  const travelP = getPalace(result, '迁移');
  const childP = getPalace(result, '子女');
  const healthP = getPalace(result, '疾厄');
  const spiritP = getPalace(result, '福德');

  const soulEff = getEffectiveStars(result, soulP);
  const careerEff = getEffectiveStars(result, careerP);
  const wealthEff = getEffectiveStars(result, wealthP);
  const loveEff = getEffectiveStars(result, loveP);
  const parentsEff = getEffectiveStars(result, parentsP);
  const friendEff = getEffectiveStars(result, friendP);
  const childEff = getEffectiveStars(result, childP);
  const healthEff = getEffectiveStars(result, healthP);
  const spiritEff = getEffectiveStars(result, spiritP);

  const primaryUse = q.yongShen[0] ?? q.dayMasterElement;
  const secondaryUse = q.xiangShen[0];
  const goodDaYuns = bazi.daYunList.filter((d) => d.rating === '善运' && d.startAge >= 18 && d.startAge <= 65);
  const bestDaYun = [...bazi.daYunList]
    .filter((d) => d.startAge >= 18 && d.startAge <= 65)
    .sort((a, b) => (b.firstHalfScore + b.secondHalfScore) - (a.firstHalfScore + a.secondHalfScore))[0];

  const hasYiMa = bazi.pillars.some((p) => p.shenSha.includes('驿马'));
  const hasDayHourClash = q.relations.some(
    (r) => r.type === '六冲' && r.positions.includes('日柱') && r.positions.includes('时柱')
  );
  const hasGuanShaMix = q.specialDiagnoses.some((d) => d.includes('官杀并见'));
  const hasTanHeGuan = q.specialDiagnoses.some((d) => d.includes('贪合忘官'));

  const currentYear = new Date().getFullYear();
  const focusPt =
    curve.points.find((p) => p.year === selectedPoint.year) ??
    curve.points.find((p) => p.year === currentYear) ??
    curve.points[24];
  const nextPt = curve.points.find((p) => p.year === focusPt.year + 1);
  const zwFocus = ziwei.yearlyMap[focusPt.year];

  // ---------------- 1. 事业 ----------------
  const careerItems: CausalInsight[] = [];
  if (careerP.isBodyPalace) {
    careerItems.push({
      conclusion: '事业与自我价值感是你人生最核心的支点，独立做事比依附他人更有安全感',
      reason: `紫微身宫直接落在官禄宫（${careerEff.fullText}），代表后天重心与成就感高度集中在职业发展上`,
    });
  } else {
    careerItems.push({
      conclusion: `事业格局以「${q.patternName}」为底色，更适合凭专业路径稳步建立个人壁垒`,
      reason: `八字依《千里命稿·格局篇》定为${q.patternName}，叠加紫微官禄宫见${careerEff.fullText}（辅星：${describePalaceMinors(careerP)}）`,
    });
  }

  careerItems.push({
    conclusion: `优先考虑${CAREER_INDUSTRY_MAP[primaryUse]}${secondaryUse ? `，或融合「${secondaryUse}」属性的管理/平台岗位` : ''}；发展方位偏利${WUXING_DIRECTION_MAP[primaryUse]}`,
    reason: `依《中国古代算命术》P199–202 用神择业法，你的第一用神为「${primaryUse}」${secondaryUse ? `、相神为「${secondaryUse}」` : ''}${hasYiMa || hasDayHourClash ? '，且八字带驿马/地支逢冲，走出去到更大城市比守原地机会多' : ''}`,
  });

  if (
    careerP.majorStars.some((s) => s.mutagen === '忌') ||
    hasGuanShaMix ||
    hasTanHeGuan
  ) {
    careerItems.push({
      conclusion: '职场上容易对自己要求过高、反复内耗，早年也易遇岗位职责摇摆或流程卡顿',
      reason: `${careerP.majorStars.some((s) => s.mutagen === '忌') ? `官禄宫逢「${careerP.majorStars.find((s) => s.mutagen === '忌')?.name}化忌」易自我施压较真；` : ''}${hasGuanShaMix ? '八字官杀并见（《千里命稿》主多磨折）；' : ''}${hasTanHeGuan ? '天干合绊正官（《中国古代算命术》P290 贪合忘官），' : ''}遇事聚焦单一核心目标、借好搭档托底最易破局`,
    });
  }

  if (focusPt) {
    const focusBlockers = [
      ...focusPt.clashNotes.filter((n) => n.includes('空') || n.includes('绊') || n.includes('冲') || n.includes('刑')),
      ...focusPt.ziweiHighlights.filter((h) => h.includes('忌') || h.includes('陀罗')),
    ];
    careerItems.push({
      conclusion: `${focusPt.year}年（${focusPt.age}岁）整体属于「${focusPt.level}（${focusPt.totalScore}分）」节奏${nextPt && nextPt.totalScore - focusPt.totalScore >= 8 ? `，进入 ${nextPt.year} 年立春后（${nextPt.totalScore}分）会明显松动上扬` : ''}`,
      reason:
        focusBlockers.length > 0
          ? `当年遇到了：${focusBlockers.slice(0, 2).join('；')}，推进项目或求职容易临门卡顿，切忌因节奏慢自我否定`
          : `当年处于${focusPt.daYunGanZhi}大运（${focusPt.daYunHalf}），${focusPt.daYunLiuNianRelation}${zwFocus ? `，紫微流年行${zwFocus.yearlyPalaceName}宫` : ''}`,
    });
  }

  if (bestDaYun) {
    careerItems.push({
      conclusion: `人生最亮眼的事业主升期在 ${goodDaYuns.length > 1 ? `${goodDaYuns[0].startAge}–${goodDaYuns[goodDaYuns.length - 1].endAge} 岁` : `${bestDaYun.startAge}–${bestDaYun.endAge} 岁`}（尤以 ${bestDaYun.startAge}–${bestDaYun.endAge} 岁「${bestDaYun.ganZhi}」大运为最）`,
      reason: `该阶段大运干支顺应你的用神「${q.xiShen.join('、')}」（前五年 ${bestDaYun.firstHalfScore} 分 / 后五年 ${bestDaYun.secondHalfScore} 分），努力更容易直接兑现为职级与影响力`,
    });
  }

  // ---------------- 2. 钱财 ----------------
  const wealthEl = WUXING_CONTROLS[q.dayMasterElement];
  const wealthPct = q.elementScores[wealthEl];
  const wealthItems: CausalInsight[] = [];

  if (wealthPct < 10) {
    wealthItems.push({
      conclusion: '早年钱财多来去流动、较难单靠省钱攒大钱，中后期靠专业变现与大运补财起家',
      reason: `八字财星五行「${wealthEl}」原局仅占 ${wealthPct}% 且多藏于地支，需借用神「${primaryUse}」生财或在走入喜用大运后把现金流做厚`,
    });
  } else {
    wealthItems.push({
      conclusion: '原局自带财气根基，具备靠务实经营与专业能力稳定积累资产的底子',
      reason: `八字财星「${wealthEl}」占 ${wealthPct}%，配合紫微财帛宫见${wealthEff.fullText}`,
    });
  }

  wealthItems.push({
    conclusion: hasAny(wealthEff.stars, ['紫微', '天府', '武曲', '太阴', '禄存'])
      ? '赚钱方式偏向「凭核心专业、项目统筹、管理话语权或长期资产复利」拿高回报'
      : '赚钱方式偏向灵活变通、靠信息差、创意服务或多元副业拓宽收入来源',
    reason: `紫微财帛宫落${wealthP.heavenlyStem}${wealthP.earthlyBranch}，见${wealthEff.fullText}（辅星：${describePalaceMinors(wealthP)}），且 ${wealthP.decadalRange[0]}–${wealthP.decadalRange[1]} 岁大限行财帛宫，为重点进财窗口`,
  });

  const homeEff = getEffectiveStars(result, homeP);
  const homeHasSha = homeP.minorStars.some((m) => ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'].includes(m.name));
  wealthItems.push({
    conclusion: hasAny(homeEff.stars, ['太阴', '天府', '天同', '紫微', '天梁'])
      ? `未来房产与家宅底子不错，大概率能置办舒服宜居的房子${homeHasSha ? '，但买房或装修时要防急躁扯皮' : ''}`
      : '居住环境前期易随工作城市变动，中后期逐步置业安稳',
    reason: `紫微田宅宫见${homeEff.fullText}（辅星：${describePalaceMinors(homeP)}），依紫微田宅论决定中晚年不动产质感`,
  });

  if (curve.valleyYears.length > 0) {
    wealthItems.push({
      conclusion: `以下年份严防冲动投资、盲目借贷或大额折腾：${curve.valleyYears.map((v) => `${v.year}年(${v.age}岁)`).join('、')}`,
      reason: `这几年岁运遇到原局忌神「${q.jiShen.join('、') || '冲克'}」集中发力，按《千里命稿》恶运恶年宜守成保现金流`,
    });
  }

  // ---------------- 3. 感情 ----------------
  const loveItems: CausalInsight[] = [];
  const spouseStarsText = isFemale ? '官杀（正官/七杀）' : '财星（正财/偏财）';
  const hasHongLuan =
    soulP.adjectiveStars.includes('红鸾') ||
    soulP.adjectiveStars.includes('天喜') ||
    travelP.adjectiveStars.includes('红鸾') ||
    travelP.adjectiveStars.includes('天喜');

  loveItems.push({
    conclusion: hasAny(loveEff.stars, ['武曲', '贪狼', '紫微', '七杀', '太阳', '天府'])
      ? '你会更欣赏有本事、有主见、能并肩成长的伴侣，不易被空口甜言蜜语糊弄'
      : '你看重情绪共鸣、温和陪伴与生活细节里的真心体贴',
    reason: `紫微夫妻宫见${loveEff.fullText}${hasHongLuan ? '，且命迁线带红鸾/天喜，自身并不缺人缘与吸引力' : ''}`,
  });

  if (hasDayHourClash || hasGuanShaMix || loveEff.borrowed) {
    loveItems.push({
      conclusion: '早年感情容易遇到沟通拉锯、异地聚少离多，或在两种不同类型之间犹豫，不宜草率早婚',
      reason: `${hasDayHourClash ? '八字日支（夫妻宫）与时支紧贴六冲（《中国古代算命术》P223 主早年情感易动摇）；' : ''}${hasGuanShaMix && isFemale ? '女命官杀并见（《千里命稿·女命篇》主早年择偶易摇摆）；' : ''}${loveEff.borrowed ? '紫微夫妻宫空宫借对宫，易受事业节奏与现实条件牵动，' : ''}晚一点定型反而更稳固`,
    });
  } else {
    loveItems.push({
      conclusion: '感情底色相对平稳，相处重在日常分工透明与情绪互相托底',
      reason: `八字日支夫妻宫无剧烈紧贴相冲，以${spouseStarsText}结合用神看，选三观契合、彼此尊重独立空间的对象最长久`,
    });
  }

  loveItems.push({
    conclusion: `${loveP.decadalRange[0]}–${loveP.decadalRange[1]} 岁这十年，亲密关系与婚姻成家是你人生的重点主题`,
    reason: `紫微大限行至夫妻宫（${loveP.heavenlyStem}${loveP.earthlyBranch}），且遇流年引动夫妻宫或天乙贵人/合日支之年，最容易出现认真定心的缘分`,
  });

  // ---------------- 4. 亲情 ----------------
  const familyItems: CausalInsight[] = [];
  const parentsHasSha = parentsP.minorStars.some((m) => ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'].includes(m.name));
  const yearMonthGood =
    q.xiShen.includes(bazi.pillars[0].stemElement) || q.xiShen.includes(bazi.pillars[1].stemElement);

  familyItems.push({
    conclusion: parentsHasSha
      ? '你和父母本质感情深、长辈心肠善，但深聊观念时容易卡壳或互相固执，保持「一碗汤的距离」反而最亲密'
      : '与父母整体缘分较顺，长辈在你成长与人生选择上多给正面支持',
    reason: `紫微父母宫见${parentsEff.fullText}（辅星：${describePalaceMinors(parentsP)}），${parentsHasSha ? '遇煞星易有代际沟通摩擦；' : ''}${yearMonthGood ? '八字年月带喜用，能得长辈一定护持' : '八字年月以忌神为主（《中国古代算命术》P218 论祖荫有限），更偏白手靠自己打拼'}`,
  });

  const sibHasMa = siblingP.minorStars.some((m) => m.name === '天马');
  familyItems.push({
    conclusion: sibHasMa
      ? '与同辈/兄弟姐妹（如有）各有各的天地，可能不在同一城市，平时不黏腻但关键事能商量'
      : '同辈与平辈亲友关系相对平和，彼此保持独立边界最舒服',
    reason: `紫微兄弟宫见${getEffectiveStars(result, siblingP).fullText}（辅星：${describePalaceMinors(siblingP)}）`,
  });

  // ---------------- 5. 友情 ----------------
  const friendsItems: CausalInsight[] = [];
  const friendBright = friendP.majorStars.some((s) => s.brightness === '庙' || s.brightness === '旺');
  const travelGuiRen = travelP.minorStars.some((m) => ['天魁', '天钺', '左辅', '右弼'].includes(m.name));

  friendsItems.push({
    conclusion: friendBright
      ? '朋友不在多而在精，身边很容易结识见识广、口才好、能给你带来信息和启发的高质量朋友'
      : '交友重慢热和真心，与其勉强混圈子，不如深交两三个能互相托底的挚友',
    reason: `紫微仆役/交友宫见${friendEff.fullText}（辅星：${describePalaceMinors(friendP)}）`,
  });

  friendsItems.push({
    conclusion: travelGuiRen
      ? '越往外走、越主动接触跨界或外地专业圈子，越容易撞见拉你一把的贵人；但合作时涉及钱和权责务必写清'
      : '人际合作宜慢不宜急，避免因说话太直或口头承诺引发误会',
    reason: `迁移宫见${getEffectiveStars(result, travelP).fullText}（辅星：${describePalaceMinors(travelP)}）${friendEff.stars.includes('巨门') ? '；交友宫见「巨门」主口才也主口舌，遇大限流年化忌时须防信息误解' : ''}`,
  });

  // ---------------- 6. 子女 ----------------
  const childEl = isFemale
    ? WUXING_GENERATES[q.dayMasterElement]
    : WUXING_CONTROLLED_BY[q.dayMasterElement];
  const childIsGood = q.yongShen.includes(childEl) || q.xiShen.includes(childEl);
  const childItems: CausalInsight[] = [
    {
      conclusion: childIsGood
        ? '与子女缘分温暖深厚，未来孩子大概率聪明灵秀、懂事贴心，晚年能享子女福气'
        : '子女个性独立、有自己的想法，适合用平等尊重的沟通方式陪伴成长',
      reason: `依《中国古代算命术》P225（${isFemale ? '女命以食伤为子女' : '男命以官杀为子女'}），你的子女星五行「${childEl}」${childIsGood ? '正好是命局喜用神' : '须靠后天平和引导'}，叠加紫微子女宫见${childEff.fullText}（辅星：${describePalaceMinors(childP)}）`,
    },
    {
      conclusion:
        childEff.borrowed || hasDayHourClash
          ? '生育观念偏向晚育、少子精养（重质量不重数量），备孕前注意先把身体和作息调顺'
          : '亲子缘分顺畅，家庭育儿节奏相对从容',
      reason: `${childEff.borrowed ? '紫微子女宫空宫借对宫，' : ''}${hasDayHourClash ? '八字日时相冲（时柱为子女宫），' : ''}且 ${childP.decadalRange[0]}–${childP.decadalRange[1]} 岁大限行子女宫，是亲子与家庭温暖感最浓的阶段`,
    },
  ];

  // ---------------- 7. 身体 ----------------
  const sortedEls = (Object.entries(q.elementScores) as Array<[WuXing, number]>).sort(
    (a, b) => a[1] - b[1]
  );
  const weakestEl = sortedEls[0][0];
  const strongestEl = sortedEls[sortedEls.length - 1][0];
  const hasTianLiang = healthEff.stars.includes('天梁') || healthP.adjectiveStars.includes('解神');

  const healthItems: CausalInsight[] = [
    {
      conclusion: hasTianLiang
        ? '先天体质恢复力强，有「逢凶化吉、遇良医」的平安底子，只要不长期透支，中晚年体格稳健'
        : '整体健康取决于日常作息与情绪节律，规律体检与适度运动是最大护身符',
      reason: `紫微疾厄宫见${healthEff.fullText}（杂曜含：${healthP.adjectiveStars.slice(0, 3).join('、') || '平和'}）`,
    },
    {
      conclusion: `重点养护「${WUXING_ORGAN_MAP[weakestEl].organ}」（防${WUXING_ORGAN_MAP[weakestEl].symptom}），同时防「${strongestEl}」偏旺带来的连锁负担`,
      reason: `依《中国古代算命术》P195–198 五行脏腑经络论，你原局「${weakestEl}」最弱（${q.elementScores[weakestEl]}%）、「${strongestEl}」最旺（${q.elementScores[strongestEl]}%）${hasDayHourClash ? '，且地支紧贴相冲易在高压期引发睡眠/肩颈/神经紧绷' : ''}`,
    },
    {
      conclusion:
        q.climateStatus === '寒湿' || q.climateStatus === '偏湿'
          ? '日常养生核心是「温热祛湿」：少冰饮生冷、多热食泡脚、多晒太阳出汗运动'
          : q.climateStatus === '燥热' || q.climateStatus === '偏燥'
          ? '日常养生核心是「清润降燥」：少熬夜辛辣、多补水滋阴、保持情绪降温'
          : '日常养生核心是「饮食有节、作息规律」，避免情绪大起大落伤神',
      reason: `原局气候判定为「${q.climateStatus}」，按《中国古代算命术》P198 调候养生法，用日常饮食作息反补命局气候最见效`,
    },
  ];

  // ---------------- 8. 精神世界 ----------------
  const hasKongJie =
    soulP.minorStars.some((m) => m.name === '地空' || m.name === '地劫') ||
    spiritP.minorStars.some((m) => m.name === '地空' || m.name === '地劫');

  const spiritItems: CausalInsight[] = [
    {
      conclusion: hasKongJie
        ? '你内心有很强的独立审美、洞察力与「精神抽离感」，讨厌浮夸虚伪，常在热闹里突然想一个人安静待着'
        : '你内心世界丰富细腻，对美感、逻辑与自我成长有着持续的探索欲',
      reason: `紫微命宫见${soulEff.fullText}（辅星：${describePalaceMinors(soulP)}）叠加八字「${q.dayMaster}${q.dayMasterElement}日主 + ${q.patternName}」，天生思想有深度、不随大流`,
    },
    {
      conclusion: hasAny(spiritEff.stars, ['天府', '太阴', '天同', '天相'])
        ? '表面独立洒脱，骨子里其实非常看重踏实、秩序与温暖质感，内心常在「想自由破局」和「想稳妥可控」之间拉扯'
        : '精神能量充沛、想法多，压力大时最容易因为思虑过快而在深夜反复内耗',
      reason: `紫微福德宫（管内心幸福感与精神底色）见${spiritEff.fullText}（辅星：${describePalaceMinors(spiritP)}），两股力量叠加让你既追求意义感又看重现实退路`,
    },
    {
      conclusion: '最治愈你的方式，是把脑子里的灵感落地成一件看得见的作品或实在成果，并好好照顾自己的一日三餐与独处空间',
      reason: `顺应命局第一用神「${primaryUse}」的表达/创造力${soulP.adjectiveStars.includes('天厨') ? '与命宫「天厨」对生活美食质感的偏爱' : ''}，化内耗为输出，精神状态会立刻明亮起来`,
    },
  ];

  return [
    {
      id: 'career',
      title: '事业',
      titleEn: 'Career',
      headline: careerItems[0].conclusion,
      items: careerItems,
    },
    {
      id: 'wealth',
      title: '钱财',
      titleEn: 'Wealth',
      headline: wealthItems[0].conclusion,
      items: wealthItems,
    },
    {
      id: 'love',
      title: '感情',
      titleEn: 'Romance',
      headline: loveItems[0].conclusion,
      items: loveItems,
    },
    {
      id: 'family',
      title: '亲情',
      titleEn: 'Family',
      headline: familyItems[0].conclusion,
      items: familyItems,
    },
    {
      id: 'friends',
      title: '友情',
      titleEn: 'Friends',
      headline: friendsItems[0].conclusion,
      items: friendsItems,
    },
    {
      id: 'children',
      title: '子女',
      titleEn: 'Children',
      headline: childItems[0].conclusion,
      items: childItems,
    },
    {
      id: 'health',
      title: '身体',
      titleEn: 'Health',
      headline: healthItems[0].conclusion,
      items: healthItems,
    },
    {
      id: 'spirit',
      title: '精神世界',
      titleEn: 'Inner World',
      headline: spiritItems[0].conclusion,
      items: spiritItems,
    },
  ];
}
