export type CalendarType = 'solar' | 'lunar';
export type Gender = 'male' | 'female';
export type ZiHourMode = 'next_day' | 'same_day'; // 韦千里主张 23:00 换日 (next_day)；朱傲骨主张日用今日时用明日 (same_day)

export type WuXing = '木' | '火' | '土' | '金' | '水';
export type YinYang = '阳' | '阴';

export type HeavenlyStem = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';
export type EarthlyBranch = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥';

export type TenGod =
  | '比肩'
  | '劫财'
  | '食神'
  | '伤官'
  | '偏财'
  | '正财'
  | '七杀'
  | '正官'
  | '偏印'
  | '正印'
  | '日主';

export type TwelveStage =
  | '长生'
  | '沐浴'
  | '冠带'
  | '临官'
  | '帝旺'
  | '衰'
  | '病'
  | '死'
  | '墓'
  | '绝'
  | '胎'
  | '养';

export type SeasonState = '旺' | '相' | '休' | '囚' | '死';

export type StrengthLevel =
  | '最强'
  | '中强'
  | '次强'
  | '中和'
  | '次弱'
  | '中弱'
  | '最弱';

export interface BirthInput {
  name?: string;
  calendarType: CalendarType;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  isLeapMonth?: boolean;
  gender: Gender;
  /** 出生地经度（东经为正），默认 120°E（北京时间标准经度） */
  longitude: number;
  cityName?: string;
  useTrueSolarTime: boolean;
  ziHourMode: ZiHourMode;
}

export interface TrueSolarTimeResult {
  originalDate: { year: number; month: number; day: number; hour: number; minute: number };
  adjustedDate: { year: number; month: number; day: number; hour: number; minute: number };
  longitudeOffsetMinutes: number;
  equationOfTimeMinutes: number;
  totalOffsetMinutes: number;
}

export interface HiddenStemInfo {
  stem: HeavenlyStem;
  element: WuXing;
  tenGod: TenGod;
  weight: number;
  role: '本气' | '中气' | '余气';
}

export interface Pillar {
  label: '年柱' | '月柱' | '日柱' | '时柱';
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  ganZhi: string;
  stemElement: WuXing;
  branchElement: WuXing;
  stemTenGod: TenGod;
  hiddenStems: HiddenStemInfo[];
  naYin: string;
  twelveStage: TwelveStage;
  isKongWang: boolean;
  shenSha: string[];
}

export interface DaYunStep {
  index: number;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  ganZhi: string;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  /** 前五年（7干:3支）评分与判定 */
  firstHalfScore: number;
  /** 后五年（3干:7支）评分与判定 */
  secondHalfScore: number;
  rating: '善运' | '平运' | '恶运';
  summary: string;
}

export interface RelationItem {
  type: '三会' | '三合' | '半合' | '六冲' | '六合' | '相刑' | '六害' | '天干五合' | '天干相克';
  participants: string[];
  positions: string[];
  resultElement?: WuXing;
  powerRank: number;
  note: string;
}

export interface QianliAnalysis {
  /** 1. 强弱定量分析 */
  dayMaster: HeavenlyStem;
  dayMasterElement: WuXing;
  seasonState: SeasonState;
  strengthScore: number; // 0 ~ 100, 50为中和
  strengthLevel: StrengthLevel;
  strengthCategory: '身强' | '中和' | '身弱';
  elementScores: Record<WuXing, number>;
  climateStatus: '偏燥' | '偏湿' | '寒湿' | '燥热' | '平和';
  /** 2. 格局判定 */
  patternType: '正格' | '外格';
  patternName: string;
  patternBasis: string;
  /** 3 & 4. 用神、相神与喜忌 */
  yongShen: WuXing[];
  xiangShen: WuXing[];
  xiShen: WuXing[];
  jiShen: WuXing[];
  tiaoHouTip: string;
  yongShenReason: string;
  /** 5. 原局刑冲合害（按《千里命稿》力量排序） */
  relations: RelationItem[];
  /** 5.5 原局病药与特殊格局诊断（《千里命稿》&《中国古代算命术》） */
  specialDiagnoses: string[];
  /** 6. 命局摘要（《千里命稿》八步评断要点） */
  eightStepSummary: {
    strength: string;
    pattern: string;
    yongShen: string;
    xiJi: string;
    climate: string;
    personality: string;
    career: string;
  };
}

export interface BaziResult {
  solarText: string;
  lunarText: string;
  /** 节气司令用事（《中国古代算命术》P76-77） */
  solarTermDetail: string;
  trueSolarTime: TrueSolarTimeResult;
  pillars: [Pillar, Pillar, Pillar, Pillar]; // 年、月、日、时
  dayKongWang: [EarthlyBranch, EarthlyBranch];
  yearKongWang: [EarthlyBranch, EarthlyBranch];
  startDaYunAge: number;
  startDaYunDetail: string; // e.g. "3岁4个月起运（3日=1岁，1日=120天）"
  daYunDirection: '顺行' | '逆行';
  daYunList: DaYunStep[];
  qianli: QianliAnalysis;
}

export interface ZiweiStarInfo {
  name: string;
  type: 'major' | 'minor' | 'adjective';
  brightness?: string;
  mutagen?: string; // 禄/权/科/忌
}

export interface ZiweiPalaceInfo {
  index: number; // 0..11 in iztro order (寅=0 .. 丑=11)
  name: string;
  heavenlyStem: string;
  earthlyBranch: string;
  isBodyPalace: boolean;
  isOriginalPalace: boolean;
  majorStars: ZiweiStarInfo[];
  minorStars: ZiweiStarInfo[];
  adjectiveStars: string[];
  decadalRange: [number, number]; // 大限起止虚岁
  changsheng12: string;
  /** 三方四正宫位索引（含本宫、对宫、三合二宫） */
  sanFangSiZheng: number[];
}

export interface ZiweiYearHoroscope {
  year: number;
  age: number;
  decadalPalaceIndex: number;
  decadalPalaceName: string;
  decadalStem: string;
  decadalMutagen: Record<string, string>; // 禄/权/科/忌 -> 星名
  yearlyPalaceIndex: number;
  yearlyPalaceName: string;
  yearlyStem: string;
  yearlyMutagen: Record<string, string>;
  score: number; // 0 ~ 100
  highlights: string[];
}

export interface ZiweiResult {
  soulStar: string; // 命主
  bodyStar: string; // 身主
  fiveElementsClass: string; // 五行局
  chineseDate: string;
  lunarDate: string;
  solarDate: string;
  timeRange: string;
  zodiac: string;
  sign: string;
  palaces: ZiweiPalaceInfo[];
  soulPalaceIndex: number;
  bodyPalaceIndex: number;
  /** 年度紫微运势（与人生曲线对齐） */
  yearlyMap: Record<number, ZiweiYearHoroscope>;
}

export interface ClassicalCitation {
  source: '千里命稿' | '中国古代算命术' | '紫微斗数';
  chapter: string;
  rule: string;
}

export interface LifeCurvePoint {
  age: number; // 虚岁 1..80
  year: number; // 公历年份
  ganZhi: string;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  daYunIndex: number; // -1 表示未起大运（童限）
  daYunGanZhi: string;
  daYunHalf: '童限' | '前五年(7干3支)' | '后五年(3干7支)';
  baziScore: number; // 0 ~ 100
  ziweiScore: number; // 0 ~ 100
  totalScore: number; // 0 ~ 100 (双盘融合)
  level: '大吉' | '顺遂' | '平稳' | '起伏' | '谨守';
  daYunLiuNianRelation: string; // 善运善年/恶运善年等12关系
  clashNotes: string[];
  ziweiHighlights: string[];
  summary: string;
  citations: ClassicalCitation[];
}

export interface LifeCurveSummary {
  points: LifeCurvePoint[];
  peakYears: LifeCurvePoint[];
  valleyYears: LifeCurvePoint[];
  turningPoints: LifeCurvePoint[];
  averageScore: number;
}

export interface FullReadingResult {
  input: BirthInput;
  bazi: BaziResult;
  ziwei: ZiweiResult;
  curve: LifeCurveSummary;
  generatedAt: string;
}

export interface PresetCase {
  id: string;
  name: string;
  nameEn: string;
  subtitle: string;
  subtitleEn: string;
  sourceNote: string;
  input: BirthInput;
}
