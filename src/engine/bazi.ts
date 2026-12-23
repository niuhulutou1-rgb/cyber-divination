import {
  ChildLimit,
  DefaultEightCharProvider,
  Gender as TymeGender,
  LunarHour,
  LunarSect2EightCharProvider,
  SolarTime,
} from 'tyme4ts';
import {
  BRANCH_ELEMENT,
  BRANCH_HIDDEN_STEMS,
  getKongWang,
  getMonthSiLingStem,
  getNaYin,
  getTenGod,
  getTwelveStage,
  HUAGAI_MAP,
  STEM_ELEMENT,
  TAOHUA_MAP,
  TIANDE_MAP,
  TIANYI_GUIREN,
  WENCHANG_GUIREN,
  YIMA_MAP,
  YUEDE_MAP,
} from './constants';
import { analyzeQianli, evaluateDaYunStep } from './qianli';
import { computeTrueSolarTime } from './solarTime';
import type {
  BaziResult,
  BirthInput,
  DaYunStep,
  EarthlyBranch,
  HeavenlyStem,
  HiddenStemInfo,
  Pillar,
} from './types';

function resolveSolarDateTime(input: BirthInput): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  if (input.calendarType === 'solar') {
    return {
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour,
      minute: input.minute,
    };
  }
  const monthVal = input.isLeapMonth ? -Math.abs(input.month) : Math.abs(input.month);
  const lunarHour = LunarHour.fromYmdHms(
    input.year,
    monthVal,
    input.day,
    input.hour,
    input.minute,
    0
  );
  const solar = lunarHour.getSolarTime();
  return {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    hour: solar.getHour(),
    minute: solar.getMinute(),
  };
}

function splitGanZhi(gz: string): [HeavenlyStem, EarthlyBranch] {
  return [gz[0] as HeavenlyStem, gz[1] as EarthlyBranch];
}

function computeShenShaForPillar(
  stem: HeavenlyStem,
  branch: EarthlyBranch,
  yearStem: HeavenlyStem,
  yearBranch: EarthlyBranch,
  monthBranch: EarthlyBranch,
  dayStem: HeavenlyStem,
  dayBranch: EarthlyBranch,
  isKongWang: boolean
): string[] {
  const tags = new Set<string>();

  // 1. 天乙贵人（以日干、年干查四支）
  if (
    TIANYI_GUIREN[dayStem].includes(branch) ||
    TIANYI_GUIREN[yearStem].includes(branch)
  ) {
    tags.add('天乙贵人');
  }
  // 2. 文昌贵人（以日干、年干查四支）
  if (WENCHANG_GUIREN[dayStem] === branch || WENCHANG_GUIREN[yearStem] === branch) {
    tags.add('文昌');
  }
  // 3. 驿马（以年支、日支查四支）
  if (YIMA_MAP[yearBranch] === branch || YIMA_MAP[dayBranch] === branch) {
    tags.add('驿马');
  }
  // 4. 天德贵人（以月支查四柱干或支）
  const td = TIANDE_MAP[monthBranch];
  if (td === stem || td === branch) {
    tags.add('天德');
  }
  // 5. 月德贵人（以月支查四柱天干）
  if (YUEDE_MAP[monthBranch] === stem) {
    tags.add('月德');
  }
  // 6. 桃花（《中国古代算命术》补充）
  if (TAOHUA_MAP[yearBranch] === branch || TAOHUA_MAP[dayBranch] === branch) {
    tags.add('桃花');
  }
  // 7. 华盖（《中国古代算命术》补充）
  if (HUAGAI_MAP[yearBranch] === branch || HUAGAI_MAP[dayBranch] === branch) {
    tags.add('华盖');
  }
  // 8. 旬空（《千里命稿》极重视）
  if (isKongWang) {
    tags.add('旬空');
  }

  return Array.from(tags);
}

export function calculateBazi(input: BirthInput): BaziResult {
  const baseSolar = resolveSolarDateTime(input);
  const trueSolarTime = computeTrueSolarTime(
    baseSolar.year,
    baseSolar.month,
    baseSolar.day,
    baseSolar.hour,
    baseSolar.minute,
    input.longitude,
    input.useTrueSolarTime
  );

  const adj = trueSolarTime.adjustedDate;

  // 切换早/晚子时流派（韦千里主张 23:00 换次日；朱傲骨主张日用今日时用明日）
  const prevProvider = LunarHour.provider;
  LunarHour.provider =
    input.ziHourMode === 'same_day'
      ? new LunarSect2EightCharProvider()
      : new DefaultEightCharProvider();

  try {
    const solarTime = SolarTime.fromYmdHms(
      adj.year,
      adj.month,
      adj.day,
      adj.hour,
      adj.minute,
      0
    );
    const lunarHour = solarTime.getLunarHour();
    const eightChar = lunarHour.getEightChar();

    const [yStem, yBranch] = splitGanZhi(eightChar.getYear().getName());
    const [mStem, mBranch] = splitGanZhi(eightChar.getMonth().getName());
    const [dStem, dBranch] = splitGanZhi(eightChar.getDay().getName());
    const [hStem, hBranch] = splitGanZhi(eightChar.getHour().getName());

    const dayKongWang = getKongWang(dStem, dBranch);
    const yearKongWang = getKongWang(yStem, yBranch);

    const buildPillar = (
      label: Pillar['label'],
      stem: HeavenlyStem,
      branch: EarthlyBranch
    ): Pillar => {
      const hiddenStems: HiddenStemInfo[] = BRANCH_HIDDEN_STEMS[branch].map((h) => ({
        stem: h.stem,
        element: STEM_ELEMENT[h.stem],
        tenGod: getTenGod(dStem, h.stem),
        weight: h.weight,
        role: h.role,
      }));
      const isKongWang =
        label !== '日柱' && dayKongWang.includes(branch);

      return {
        label,
        stem,
        branch,
        ganZhi: `${stem}${branch}`,
        stemElement: STEM_ELEMENT[stem],
        branchElement: BRANCH_ELEMENT[branch],
        stemTenGod: label === '日柱' ? '日主' : getTenGod(dStem, stem),
        hiddenStems,
        naYin: getNaYin(stem, branch),
        twelveStage: getTwelveStage(dStem, branch),
        isKongWang,
        shenSha: computeShenShaForPillar(
          stem,
          branch,
          yStem,
          yBranch,
          mBranch,
          dStem,
          dBranch,
          isKongWang
        ),
      };
    };

    const pillars: [Pillar, Pillar, Pillar, Pillar] = [
      buildPillar('年柱', yStem, yBranch),
      buildPillar('月柱', mStem, mBranch),
      buildPillar('日柱', dStem, dBranch),
      buildPillar('时柱', hStem, hBranch),
    ];

    // 《千里命稿》完整定性分析与用神喜忌
    const qianli = analyzeQianli(pillars);

    // 起大运（阳男阴女顺行，阴男阳女逆行；3日=1岁，1日=120天，1时辰=10天）
    const tymeGender = input.gender === 'male' ? TymeGender.MAN : TymeGender.WOMAN;
    const childLimit = ChildLimit.fromSolarTime(solarTime, tymeGender);
    const daYunDirection: '顺行' | '逆行' = childLimit.isForward() ? '顺行' : '逆行';

    const startYearCount = childLimit.getYearCount();
    const startMonthCount = childLimit.getMonthCount();
    const startDayCount = childLimit.getDayCount();

    const firstDecade = childLimit.getStartDecadeFortune();
    const startDaYunAge = firstDecade.getStartAge();
    const startDaYunDetail = `出生后 ${startYearCount}年${startMonthCount}个月${startDayCount}天起运（约${startDaYunAge}虚岁，依《千里命稿》3日=1岁法）`;

    const daYunList: DaYunStep[] = [];
    for (let i = 0; i < 9; i++) {
      const df = firstDecade.next(i);
      const [stem, branch] = splitGanZhi(df.getName());
      const startAge = df.getStartAge();
      const endAge = df.getEndAge();
      const startYear = df.getStartSixtyCycleYear().getYear();
      const endYear = startYear + 9;
      const evalRes = evaluateDaYunStep(stem, branch, pillars, qianli);

      daYunList.push({
        index: i,
        stem,
        branch,
        ganZhi: `${stem}${branch}`,
        stemTenGod: getTenGod(dStem, stem),
        branchTenGod: getTenGod(dStem, BRANCH_HIDDEN_STEMS[branch][0].stem),
        startAge,
        endAge,
        startYear,
        endYear,
        firstHalfScore: evalRes.firstHalfScore,
        secondHalfScore: evalRes.secondHalfScore,
        rating: evalRes.rating,
        summary: evalRes.summary,
      });
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const solarText = `${adj.year}-${pad(adj.month)}-${pad(adj.day)} ${pad(adj.hour)}:${pad(adj.minute)}`;
    const lunarText = lunarHour.toString();

    // 节气与月令分日司令（《中国古代算命术》P76-77）
    const termDay = solarTime.getSolarDay().getTermDay();
    const termName = termDay.getSolarTerm().getName();
    const isJie = termDay.getSolarTerm().isJie();
    const daysSinceTerm = termDay.getDayIndex() + 1;
    // 若落在中气之后，约需加上前一个节的 15 天偏移来推算当月分日司令
    const approxDaysSinceJie = isJie ? daysSinceTerm : daysSinceTerm + 15;
    const siLingStem = getMonthSiLingStem(mBranch, approxDaysSinceJie);
    const solarTermDetail = `${termName}第${daysSinceTerm}天 · ${mBranch}月${siLingStem}${STEM_ELEMENT[siLingStem]}司令（${getTenGod(dStem, siLingStem)}）`;

    return {
      solarText,
      lunarText,
      solarTermDetail,
      trueSolarTime,
      pillars,
      dayKongWang,
      yearKongWang,
      startDaYunAge,
      startDaYunDetail,
      daYunDirection,
      daYunList,
      qianli,
    };
  } finally {
    LunarHour.provider = prevProvider;
  }
}
