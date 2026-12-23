import type {
  EarthlyBranch,
  HeavenlyStem,
  SeasonState,
  TenGod,
  TwelveStage,
  WuXing,
  YinYang,
} from './types';

export const STEMS: readonly HeavenlyStem[] = [
  '甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸',
];

export const BRANCHES: readonly EarthlyBranch[] = [
  '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥',
];

export const STEM_ELEMENT: Record<HeavenlyStem, WuXing> = {
  甲: '木', 乙: '木',
  丙: '火', 丁: '火',
  戊: '土', 己: '土',
  庚: '金', 辛: '金',
  壬: '水', 癸: '水',
};

export const STEM_YINYANG: Record<HeavenlyStem, YinYang> = {
  甲: '阳', 乙: '阴',
  丙: '阳', 丁: '阴',
  戊: '阳', 己: '阴',
  庚: '阳', 辛: '阴',
  壬: '阳', 癸: '阴',
};

export const BRANCH_ELEMENT: Record<EarthlyBranch, WuXing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木',
  辰: '土', 巳: '火', 午: '火', 未: '土',
  申: '金', 酉: '金', 戌: '土', 亥: '水',
};

export const BRANCH_YINYANG: Record<EarthlyBranch, YinYang> = {
  子: '阳', 丑: '阴', 寅: '阳', 卯: '阴',
  辰: '阳', 巳: '阴', 午: '阳', 未: '阴',
  申: '阳', 酉: '阴', 戌: '阳', 亥: '阴',
};

/** 五行相生：A 生 B */
export const WUXING_GENERATES: Record<WuXing, WuXing> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

/** 五行相克：A 克 B */
export const WUXING_CONTROLS: Record<WuXing, WuXing> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
};

/** 生我者（印星五行） */
export const WUXING_GENERATED_BY: Record<WuXing, WuXing> = {
  木: '水',
  火: '木',
  土: '火',
  金: '土',
  水: '金',
};

/** 克我者（官杀五行） */
export const WUXING_CONTROLLED_BY: Record<WuXing, WuXing> = {
  木: '金',
  火: '水',
  土: '木',
  金: '火',
  水: '土',
};

/**
 * 地支藏干（严格按《千里命稿》人元藏干表，顺序为 本气 / 中气 / 余气）
 */
export const BRANCH_HIDDEN_STEMS: Record<
  EarthlyBranch,
  Array<{ stem: HeavenlyStem; weight: number; role: '本气' | '中气' | '余气' }>
> = {
  子: [{ stem: '癸', weight: 1.0, role: '本气' }],
  丑: [
    { stem: '己', weight: 0.6, role: '本气' },
    { stem: '辛', weight: 0.25, role: '中气' },
    { stem: '癸', weight: 0.15, role: '余气' },
  ],
  寅: [
    { stem: '甲', weight: 0.6, role: '本气' },
    { stem: '丙', weight: 0.25, role: '中气' },
    { stem: '戊', weight: 0.15, role: '余气' },
  ],
  卯: [{ stem: '乙', weight: 1.0, role: '本气' }],
  辰: [
    { stem: '戊', weight: 0.6, role: '本气' },
    { stem: '乙', weight: 0.25, role: '中气' },
    { stem: '癸', weight: 0.15, role: '余气' },
  ],
  巳: [
    { stem: '丙', weight: 0.6, role: '本气' },
    { stem: '戊', weight: 0.25, role: '中气' },
    { stem: '庚', weight: 0.15, role: '余气' },
  ],
  午: [
    { stem: '丁', weight: 0.7, role: '本气' },
    { stem: '己', weight: 0.3, role: '中气' },
  ],
  未: [
    { stem: '己', weight: 0.6, role: '本气' },
    { stem: '丁', weight: 0.25, role: '中气' },
    { stem: '乙', weight: 0.15, role: '余气' },
  ],
  申: [
    { stem: '庚', weight: 0.6, role: '本气' },
    { stem: '壬', weight: 0.25, role: '中气' },
    { stem: '戊', weight: 0.15, role: '余气' },
  ],
  酉: [{ stem: '辛', weight: 1.0, role: '本气' }],
  戌: [
    { stem: '戊', weight: 0.6, role: '本气' },
    { stem: '辛', weight: 0.25, role: '中气' },
    { stem: '丁', weight: 0.15, role: '余气' },
  ],
  亥: [
    { stem: '壬', weight: 0.7, role: '本气' },
    { stem: '甲', weight: 0.3, role: '中气' },
  ],
};

/** 地支燥湿属性（《千里命稿》p.212） */
export const WET_BRANCHES: ReadonlySet<EarthlyBranch> = new Set(['丑', '辰', '申', '亥']);
export const DRY_BRANCHES: ReadonlySet<EarthlyBranch> = new Set(['寅', '巳', '午', '未', '戌']);

/** 四季五行旺相休囚死（《千里命稿·五行篇》） */
export const SEASON_WUXING_STATE: Record<EarthlyBranch, Record<WuXing, SeasonState>> = {
  // 春：寅卯（木旺）
  寅: { 木: '旺', 火: '相', 水: '休', 金: '囚', 土: '死' },
  卯: { 木: '旺', 火: '相', 水: '休', 金: '囚', 土: '死' },
  // 夏：巳午（火旺）
  巳: { 火: '旺', 土: '相', 木: '休', 水: '囚', 金: '死' },
  午: { 火: '旺', 土: '相', 木: '休', 水: '囚', 金: '死' },
  // 秋：申酉（金旺）
  申: { 金: '旺', 水: '相', 土: '休', 火: '囚', 木: '死' },
  酉: { 金: '旺', 水: '相', 土: '休', 火: '囚', 木: '死' },
  // 冬：亥子（水旺）
  亥: { 水: '旺', 木: '相', 金: '休', 土: '囚', 火: '死' },
  子: { 水: '旺', 木: '相', 金: '休', 土: '囚', 火: '死' },
  // 四季月：辰戌丑未（土旺）
  辰: { 土: '旺', 金: '相', 火: '休', 木: '囚', 水: '死' },
  未: { 土: '旺', 金: '相', 火: '休', 木: '囚', 水: '死' },
  戌: { 土: '旺', 金: '相', 火: '休', 木: '囚', 水: '死' },
  丑: { 土: '旺', 金: '相', 火: '休', 木: '囚', 水: '死' },
};

export const SEASON_STATE_FACTOR: Record<SeasonState, number> = {
  旺: 1.45,
  相: 1.2,
  休: 0.9,
  囚: 0.72,
  死: 0.58,
};

/** 十二长生（阳干顺行，阴干逆行） */
export const TWELVE_STAGES: readonly TwelveStage[] = [
  '长生', '沐浴', '冠带', '临官', '帝旺', '衰',
  '病', '死', '墓', '绝', '胎', '养',
];

const CHANGSHENG_START: Record<HeavenlyStem, EarthlyBranch> = {
  甲: '亥', 乙: '午',
  丙: '寅', 丁: '酉',
  戊: '寅', 己: '酉',
  庚: '巳', 辛: '子',
  壬: '申', 癸: '卯',
};

export function getTwelveStage(stem: HeavenlyStem, branch: EarthlyBranch): TwelveStage {
  const startIdx = BRANCHES.indexOf(CHANGSHENG_START[stem]);
  const targetIdx = BRANCHES.indexOf(branch);
  const isYang = STEM_YINYANG[stem] === '阳';
  const offset = isYang
    ? (targetIdx - startIdx + 12) % 12
    : (startIdx - targetIdx + 12) % 12;
  return TWELVE_STAGES[offset];
}

/** 十二长生得气权重（《千里命稿》：气盛为长生~帝旺，且帝旺盛极将衰微逊临官） */
export const TWELVE_STAGE_POWER: Record<TwelveStage, number> = {
  长生: 1.15,
  沐浴: 0.95,
  冠带: 1.1,
  临官: 1.25,
  帝旺: 1.2,
  衰: 0.85,
  病: 0.72,
  死: 0.62,
  墓: 0.78,
  绝: 0.58,
  胎: 0.75,
  养: 0.82,
};

/** 计算十神 */
export function getTenGod(dayMaster: HeavenlyStem, target: HeavenlyStem): TenGod {
  const dmEl = STEM_ELEMENT[dayMaster];
  const tEl = STEM_ELEMENT[target];
  const samePolarity = STEM_YINYANG[dayMaster] === STEM_YINYANG[target];

  if (dmEl === tEl) return samePolarity ? '比肩' : '劫财';
  if (WUXING_GENERATES[dmEl] === tEl) return samePolarity ? '食神' : '伤官';
  if (WUXING_CONTROLS[dmEl] === tEl) return samePolarity ? '偏财' : '正财';
  if (WUXING_CONTROLLED_BY[dmEl] === tEl) return samePolarity ? '七杀' : '正官';
  return samePolarity ? '偏印' : '正印';
}

/** 六十甲子纳音（《中国古代算命术》通识补充） */
const NAYIN_PAIRS: readonly string[] = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '砂中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];

export function getJiaZiIndex(stem: HeavenlyStem, branch: EarthlyBranch): number {
  const s = STEMS.indexOf(stem);
  const b = BRANCHES.indexOf(branch);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return i;
  }
  return 0;
}

export function getNaYin(stem: HeavenlyStem, branch: EarthlyBranch): string {
  const idx = getJiaZiIndex(stem, branch);
  return NAYIN_PAIRS[Math.floor(idx / 2)];
}

/** 旬空（空亡二支）：同旬十干对应两空支 */
export function getKongWang(stem: HeavenlyStem, branch: EarthlyBranch): [EarthlyBranch, EarthlyBranch] {
  const s = STEMS.indexOf(stem);
  const b = BRANCHES.indexOf(branch);
  const xunStartBranch = (b - s + 12) % 12;
  const kw1 = BRANCHES[(xunStartBranch + 10) % 12];
  const kw2 = BRANCHES[(xunStartBranch + 11) % 12];
  return [kw1, kw2];
}

/** 《千里命稿》五大实用神煞 + 《中国古代算命术》桃花/华盖 */
export const TIANYI_GUIREN: Record<HeavenlyStem, EarthlyBranch[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  壬: ['卯', '巳'], 癸: ['卯', '巳'],
  辛: ['午', '寅'],
};

export const WENCHANG_GUIREN: Record<HeavenlyStem, EarthlyBranch> = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
  己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
};

export const YIMA_MAP: Record<EarthlyBranch, EarthlyBranch> = {
  申: '寅', 子: '寅', 辰: '寅',
  寅: '申', 午: '申', 戌: '申',
  巳: '亥', 酉: '亥', 丑: '亥',
  亥: '巳', 卯: '巳', 未: '巳',
};

export const TIANDE_MAP: Record<EarthlyBranch, string> = {
  寅: '丁', 卯: '申', 辰: '壬', 巳: '辛',
  午: '亥', 未: '甲', 申: '癸', 酉: '寅',
  戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
};

export const YUEDE_MAP: Record<EarthlyBranch, HeavenlyStem> = {
  寅: '丙', 午: '丙', 戌: '丙',
  申: '壬', 子: '壬', 辰: '壬',
  亥: '甲', 卯: '甲', 未: '甲',
  巳: '庚', 酉: '庚', 丑: '庚',
};

export const TAOHUA_MAP: Record<EarthlyBranch, EarthlyBranch> = {
  申: '酉', 子: '酉', 辰: '酉',
  寅: '卯', 午: '卯', 戌: '卯',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};

export const HUAGAI_MAP: Record<EarthlyBranch, EarthlyBranch> = {
  申: '辰', 子: '辰', 辰: '辰',
  寅: '戌', 午: '戌', 戌: '戌',
  巳: '丑', 酉: '丑', 丑: '丑',
  亥: '未', 卯: '未', 未: '未',
};

/** 建禄与阳刃（严格按《千里命稿·外格篇》：仅甲卯、庚酉、壬子取月刃） */
export const LU_BRANCH: Record<HeavenlyStem, EarthlyBranch> = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
  己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
};

export const YANG_REN_BRANCH: Partial<Record<HeavenlyStem, EarthlyBranch>> = {
  甲: '卯',
  庚: '酉',
  壬: '子',
};

/** 天干五合与四冲 */
export const STEM_COMBINATIONS: Array<{ pair: [HeavenlyStem, HeavenlyStem]; element: WuXing }> = [
  { pair: ['甲', '己'], element: '土' },
  { pair: ['乙', '庚'], element: '金' },
  { pair: ['丙', '辛'], element: '水' },
  { pair: ['丁', '壬'], element: '木' },
  { pair: ['戊', '癸'], element: '火' },
];

export const STEM_CLASHES: Array<[HeavenlyStem, HeavenlyStem]> = [
  ['甲', '庚'],
  ['乙', '辛'],
  ['丙', '壬'],
  ['丁', '癸'],
];

/** 地支三会、三合、六冲、六合、相刑、六害 */
export const BRANCH_SANHUI: Array<{ branches: [EarthlyBranch, EarthlyBranch, EarthlyBranch]; element: WuXing }> = [
  { branches: ['寅', '卯', '辰'], element: '木' },
  { branches: ['巳', '午', '未'], element: '火' },
  { branches: ['申', '酉', '戌'], element: '金' },
  { branches: ['亥', '子', '丑'], element: '水' },
];

export const BRANCH_SANHE: Array<{
  branches: [EarthlyBranch, EarthlyBranch, EarthlyBranch];
  wangBranch: EarthlyBranch;
  element: WuXing;
}> = [
  { branches: ['申', '子', '辰'], wangBranch: '子', element: '水' },
  { branches: ['亥', '卯', '未'], wangBranch: '卯', element: '木' },
  { branches: ['寅', '午', '戌'], wangBranch: '午', element: '火' },
  { branches: ['巳', '酉', '丑'], wangBranch: '酉', element: '金' },
];

export const BRANCH_LIUCHONG: Array<[EarthlyBranch, EarthlyBranch]> = [
  ['子', '午'], ['丑', '未'], ['寅', '申'],
  ['卯', '酉'], ['辰', '戌'], ['巳', '亥'],
];

export const BRANCH_LIUHE: Array<{ pair: [EarthlyBranch, EarthlyBranch]; element: WuXing }> = [
  { pair: ['子', '丑'], element: '土' },
  { pair: ['寅', '亥'], element: '木' },
  { pair: ['卯', '戌'], element: '火' },
  { pair: ['辰', '酉'], element: '金' },
  { pair: ['巳', '申'], element: '水' },
  { pair: ['午', '未'], element: '土' },
];

export const BRANCH_LIUHAI: Array<[EarthlyBranch, EarthlyBranch]> = [
  ['子', '未'], ['丑', '午'], ['寅', '巳'],
  ['卯', '辰'], ['申', '亥'], ['酉', '戌'],
];

export const BRANCH_XING_PAIRS: Array<{ pair: [EarthlyBranch, EarthlyBranch]; label: string }> = [
  { pair: ['子', '卯'], label: '无礼之刑' },
  { pair: ['寅', '巳'], label: '无恩之刑' },
  { pair: ['巳', '申'], label: '无恩之刑' },
  { pair: ['寅', '申'], label: '无恩之刑' },
  { pair: ['丑', '戌'], label: '恃势之刑' },
  { pair: ['戌', '未'], label: '恃势之刑' },
  { pair: ['丑', '未'], label: '恃势之刑' },
  { pair: ['辰', '辰'], label: '自刑' },
  { pair: ['午', '午'], label: '自刑' },
  { pair: ['酉', '酉'], label: '自刑' },
  { pair: ['亥', '亥'], label: '自刑' },
];

/**
 * 十二月支人元分日司令用事表（《中国古代算命术》P76-77 完整原文歌诀）
 * 从当月交节日起按天累加
 */
export const MONTH_SILING_TABLE: Record<
  EarthlyBranch,
  Array<{ stem: HeavenlyStem; days: number }>
> = {
  寅: [{ stem: '戊', days: 7 }, { stem: '丙', days: 7 }, { stem: '甲', days: 16 }],
  卯: [{ stem: '甲', days: 10 }, { stem: '乙', days: 20 }],
  辰: [{ stem: '乙', days: 9 }, { stem: '癸', days: 3 }, { stem: '戊', days: 18 }],
  巳: [{ stem: '戊', days: 5 }, { stem: '庚', days: 9 }, { stem: '丙', days: 16 }],
  午: [{ stem: '丙', days: 10 }, { stem: '己', days: 9 }, { stem: '丁', days: 11 }],
  未: [{ stem: '丁', days: 9 }, { stem: '乙', days: 3 }, { stem: '己', days: 18 }],
  申: [{ stem: '己', days: 7 }, { stem: '戊', days: 3 }, { stem: '壬', days: 3 }, { stem: '庚', days: 17 }],
  酉: [{ stem: '庚', days: 10 }, { stem: '辛', days: 20 }],
  戌: [{ stem: '辛', days: 9 }, { stem: '丁', days: 3 }, { stem: '戊', days: 18 }],
  亥: [{ stem: '戊', days: 7 }, { stem: '甲', days: 5 }, { stem: '壬', days: 18 }],
  子: [{ stem: '壬', days: 10 }, { stem: '癸', days: 20 }],
  丑: [{ stem: '癸', days: 9 }, { stem: '辛', days: 3 }, { stem: '己', days: 18 }],
};

export function getMonthSiLingStem(monthBranch: EarthlyBranch, dayAfterJie: number): HeavenlyStem {
  const list = MONTH_SILING_TABLE[monthBranch];
  let acc = 0;
  for (const item of list) {
    acc += item.days;
    if (dayAfterJie <= acc) return item.stem;
  }
  return list[list.length - 1].stem;
}

/** 常用中国及海外主要城市经度（用于真太阳时换算） */
export interface CityOption {
  name: string;
  nameEn: string;
  longitude: number;
}

export const CITY_OPTIONS: CityOption[] = [
  { name: '标准东经120°（不校正经度）', nameEn: 'Standard 120°E (UTC+8)', longitude: 120.0 },
  { name: '北京', nameEn: 'Beijing', longitude: 116.41 },
  { name: '上海', nameEn: 'Shanghai', longitude: 121.47 },
  { name: '广州', nameEn: 'Guangzhou', longitude: 113.26 },
  { name: '深圳', nameEn: 'Shenzhen', longitude: 114.06 },
  { name: '杭州 / 嘉兴', nameEn: 'Hangzhou / Jiaxing', longitude: 120.15 },
  { name: '南京', nameEn: 'Nanjing', longitude: 118.80 },
  { name: '合肥', nameEn: 'Hefei', longitude: 117.23 },
  { name: '滁州 / 明光', nameEn: 'Chuzhou / Mingguang', longitude: 118.00 },
  { name: '苏州', nameEn: 'Suzhou', longitude: 120.58 },
  { name: '成都', nameEn: 'Chengdu', longitude: 104.07 },
  { name: '重庆', nameEn: 'Chongqing', longitude: 106.55 },
  { name: '武汉', nameEn: 'Wuhan', longitude: 114.31 },
  { name: '西安', nameEn: "Xi'an", longitude: 108.94 },
  { name: '郑州', nameEn: 'Zhengzhou', longitude: 113.62 },
  { name: '长沙', nameEn: 'Changsha', longitude: 112.94 },
  { name: '天津', nameEn: 'Tianjin', longitude: 117.20 },
  { name: '青岛', nameEn: 'Qingdao', longitude: 120.38 },
  { name: '沈阳', nameEn: 'Shenyang', longitude: 123.43 },
  { name: '哈尔滨', nameEn: 'Harbin', longitude: 126.64 },
  { name: '厦门', nameEn: 'Xiamen', longitude: 118.09 },
  { name: '昆明', nameEn: 'Kunming', longitude: 102.83 },
  { name: '兰州', nameEn: 'Lanzhou', longitude: 103.83 },
  { name: '乌鲁木齐', nameEn: 'Urumqi', longitude: 87.62 },
  { name: '拉萨', nameEn: 'Lhasa', longitude: 91.11 },
  { name: '香港', nameEn: 'Hong Kong', longitude: 114.17 },
  { name: '台北', nameEn: 'Taipei', longitude: 121.56 },
  { name: '新加坡', nameEn: 'Singapore', longitude: 103.82 },
];
