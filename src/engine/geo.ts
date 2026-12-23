/**
 * 轻量纯本地出生地经度智能匹配表（零网络请求、零 API 费用）
 * 支持用户输入省市区镇全称（如「安徽省滁州市明光市苏巷镇」），自动精确匹配东经度用于真太阳时换算
 */

interface GeoEntry {
  keywords: string[];
  label: string;
  longitude: number;
}

const CITY_GEO_ENTRIES: GeoEntry[] = [
  // 直辖市 & 港澳台
  { keywords: ['北京'], label: '北京', longitude: 116.41 },
  { keywords: ['上海'], label: '上海', longitude: 121.47 },
  { keywords: ['天津'], label: '天津', longitude: 117.20 },
  { keywords: ['重庆'], label: '重庆', longitude: 106.55 },
  { keywords: ['香港'], label: '香港', longitude: 114.17 },
  { keywords: ['澳门'], label: '澳门', longitude: 113.54 },
  { keywords: ['台北', '新北', '基隆'], label: '台北', longitude: 121.56 },
  { keywords: ['高雄', '台南', '台中', '台湾'], label: '台湾', longitude: 120.68 },

  // 安徽
  { keywords: ['明光', '苏巷', '滁州', '天长', '全椒', '来安', '定远', '凤阳'], label: '安徽·滁州/明光', longitude: 118.00 },
  { keywords: ['合肥'], label: '安徽·合肥', longitude: 117.23 },
  { keywords: ['芜湖', '马鞍山'], label: '安徽·芜湖', longitude: 118.43 },
  { keywords: ['蚌埠', '淮南'], label: '安徽·蚌埠', longitude: 117.39 },
  { keywords: ['安庆', '池州', '铜陵'], label: '安徽·安庆', longitude: 117.06 },
  { keywords: ['黄山', '宣城'], label: '安徽·黄山', longitude: 118.34 },
  { keywords: ['阜阳', '亳州'], label: '安徽·阜阳', longitude: 115.81 },
  { keywords: ['宿州', '淮北'], label: '安徽·宿州', longitude: 116.96 },
  { keywords: ['六安'], label: '安徽·六安', longitude: 116.52 },

  // 江苏
  { keywords: ['南京'], label: '江苏·南京', longitude: 118.80 },
  { keywords: ['苏州', '昆山', '常熟'], label: '江苏·苏州', longitude: 120.58 },
  { keywords: ['无锡', '常州'], label: '江苏·无锡', longitude: 120.31 },
  { keywords: ['南通', '盐城'], label: '江苏·南通', longitude: 120.89 },
  { keywords: ['扬州', '镇江', '泰州'], label: '江苏·扬州', longitude: 119.41 },
  { keywords: ['徐州', '宿迁', '连云港', '淮安'], label: '江苏·徐州', longitude: 117.28 },

  // 浙江
  { keywords: ['杭州', '余杭'], label: '浙江·杭州', longitude: 120.15 },
  { keywords: ['嘉兴', '湖州', '绍兴'], label: '浙江·嘉兴', longitude: 120.76 },
  { keywords: ['宁波', '舟山'], label: '浙江·宁波', longitude: 121.55 },
  { keywords: ['温州', '台州', '丽水'], label: '浙江·温州', longitude: 120.70 },
  { keywords: ['金华', '义乌', '衢州'], label: '浙江·金华', longitude: 119.65 },

  // 广东 & 广西 & 海南
  { keywords: ['广州', '佛山'], label: '广东·广州', longitude: 113.26 },
  { keywords: ['深圳', '东莞', '惠州'], label: '广东·深圳', longitude: 114.06 },
  { keywords: ['珠海', '中山', '江门'], label: '广东·珠海', longitude: 113.58 },
  { keywords: ['汕头', '潮州', '揭阳', '梅州'], label: '广东·汕头', longitude: 116.68 },
  { keywords: ['湛江', '茂名', '阳江'], label: '广东·湛江', longitude: 110.36 },
  { keywords: ['南宁', '柳州', '桂林', '北海'], label: '广西·南宁', longitude: 108.37 },
  { keywords: ['海口', '三亚'], label: '海南·海口', longitude: 110.20 },

  // 福建 & 江西
  { keywords: ['福州', '宁德', '莆田'], label: '福建·福州', longitude: 119.30 },
  { keywords: ['厦门', '泉州', '漳州'], label: '福建·厦门', longitude: 118.09 },
  { keywords: ['南昌', '九江', '景德镇', '上饶', '赣州', '吉安'], label: '江西·南昌', longitude: 115.86 },

  // 山东 & 河北 & 河南 & 山西
  { keywords: ['济南', '淄博', '泰安', '济宁', '聊城'], label: '山东·济南', longitude: 117.12 },
  { keywords: ['青岛', '烟台', '威海', '潍坊', '临沂', '日照'], label: '山东·青岛', longitude: 120.38 },
  { keywords: ['石家庄', '保定', '邯郸', '邢台', '沧州', '廊坊'], label: '河北·石家庄', longitude: 114.51 },
  { keywords: ['唐山', '秦皇岛', '承德', '张家口'], label: '河北·唐山', longitude: 118.18 },
  { keywords: ['郑州', '洛阳', '开封', '新乡', '南阳', '商丘', '安阳', '许昌'], label: '河南·郑州', longitude: 113.62 },
  { keywords: ['太原', '大同', '运城', '临汾', '晋中'], label: '山西·太原', longitude: 112.55 },

  // 湖北 & 湖南
  { keywords: ['武汉', '黄石', '孝感', '黄冈', '荆州', '襄阳', '宜昌'], label: '湖北·武汉', longitude: 114.31 },
  { keywords: ['长沙', '株洲', '湘潭', '衡阳', '岳阳', '常德', '郴州'], label: '湖南·长沙', longitude: 112.94 },

  // 四川 & 贵州 & 云南 & 西藏
  { keywords: ['成都', '绵阳', '德阳', '乐山', '眉山', '南充', '宜宾', '泸州'], label: '四川·成都', longitude: 104.07 },
  { keywords: ['贵阳', '遵义', '毕节'], label: '贵州·贵阳', longitude: 106.63 },
  { keywords: ['昆明', '大理', '丽江', '曲靖'], label: '云南·昆明', longitude: 102.83 },
  { keywords: ['拉萨', '日喀则', '林芝'], label: '西藏·拉萨', longitude: 91.11 },

  // 西北：陕西、甘肃、青海、宁夏、新疆
  { keywords: ['西安', '咸阳', '宝鸡', '渭南', '延安', '汉中'], label: '陕西·西安', longitude: 108.94 },
  { keywords: ['兰州', '天水', '酒泉', '敦煌'], label: '甘肃·兰州', longitude: 103.83 },
  { keywords: ['西宁'], label: '青海·西宁', longitude: 101.78 },
  { keywords: ['银川'], label: '宁夏·银川', longitude: 106.23 },
  { keywords: ['乌鲁木齐', '昌吉', '吐鲁番', '石河子'], label: '新疆·乌鲁木齐', longitude: 87.62 },
  { keywords: ['喀什', '伊犁', '阿克苏', '克拉玛依'], label: '新疆·喀什/北疆', longitude: 81.32 },

  // 东北 & 内蒙古
  { keywords: ['沈阳', '大连', '鞍山', '锦州', '丹东'], label: '辽宁·沈阳', longitude: 123.43 },
  { keywords: ['长春', '吉林', '延边'], label: '吉林·长春', longitude: 125.32 },
  { keywords: ['哈尔滨', '齐齐哈尔', '大庆', '牡丹江', '佳木斯'], label: '黑龙江·哈尔滨', longitude: 126.64 },
  { keywords: ['呼和浩特', '包头', '鄂尔多斯'], label: '内蒙古·呼和浩特', longitude: 111.75 },
  { keywords: ['赤峰', '通辽', '呼伦贝尔'], label: '内蒙古·东部', longitude: 118.90 },

  // 常见海外城市
  { keywords: ['新加坡', 'singapore'], label: '新加坡', longitude: 103.82 },
  { keywords: ['东京', 'tokyo', '大阪', '日本'], label: '日本·东京', longitude: 139.69 },
  { keywords: ['首尔', 'seoul', '韩国'], label: '韩国·首尔', longitude: 126.98 },
  { keywords: ['吉隆坡', '马来西亚'], label: '马来西亚·吉隆坡', longitude: 101.69 },
  { keywords: ['伦敦', 'london', '英国'], label: '英国·伦敦', longitude: -0.13 },
  { keywords: ['纽约', 'new york'], label: '美国·纽约', longitude: -74.01 },
  { keywords: ['洛杉矶', 'los angeles', '旧金山'], label: '美国·洛杉矶', longitude: -118.24 },
  { keywords: ['悉尼', 'sydney', '墨尔本', '澳大利亚'], label: '澳大利亚·悉尼', longitude: 151.21 },
];

/** 省级兜底经度（当用户输入具体县镇未收录，但包含省名时精准回退至该省中心经度） */
const PROVINCE_FALLBACKS: GeoEntry[] = [
  { keywords: ['安徽'], label: '安徽', longitude: 117.28 },
  { keywords: ['江苏'], label: '江苏', longitude: 119.40 },
  { keywords: ['浙江'], label: '浙江', longitude: 120.15 },
  { keywords: ['广东'], label: '广东', longitude: 113.26 },
  { keywords: ['广西'], label: '广西', longitude: 108.37 },
  { keywords: ['福建'], label: '福建', longitude: 118.30 },
  { keywords: ['江西'], label: '江西', longitude: 115.86 },
  { keywords: ['山东'], label: '山东', longitude: 118.00 },
  { keywords: ['河北'], label: '河北', longitude: 115.48 },
  { keywords: ['河南'], label: '河南', longitude: 113.62 },
  { keywords: ['山西'], label: '山西', longitude: 112.55 },
  { keywords: ['湖北'], label: '湖北', longitude: 114.31 },
  { keywords: ['湖南'], label: '湖南', longitude: 112.94 },
  { keywords: ['四川'], label: '四川', longitude: 104.07 },
  { keywords: ['贵州'], label: '贵州', longitude: 106.63 },
  { keywords: ['云南'], label: '云南', longitude: 102.83 },
  { keywords: ['陕西'], label: '陕西', longitude: 108.94 },
  { keywords: ['甘肃'], label: '甘肃', longitude: 103.83 },
  { keywords: ['青海'], label: '青海', longitude: 101.78 },
  { keywords: ['宁夏'], label: '宁夏', longitude: 106.23 },
  { keywords: ['新疆'], label: '新疆', longitude: 87.62 },
  { keywords: ['西藏'], label: '西藏', longitude: 91.11 },
  { keywords: ['辽宁'], label: '辽宁', longitude: 123.43 },
  { keywords: ['吉林'], label: '吉林', longitude: 125.32 },
  { keywords: ['黑龙江'], label: '黑龙江', longitude: 126.64 },
  { keywords: ['内蒙古', '内蒙'], label: '内蒙古', longitude: 111.75 },
  { keywords: ['海南'], label: '海南', longitude: 110.20 },
];

export interface ResolvedLocation {
  matched: boolean;
  label: string;
  longitude: number;
}

export function resolveBirthPlace(rawInput: string): ResolvedLocation {
  const q = rawInput.trim().toLowerCase();
  if (!q) {
    return { matched: false, label: '标准东经120°', longitude: 120.0 };
  }

  for (const entry of CITY_GEO_ENTRIES) {
    if (entry.keywords.some((kw) => q.includes(kw.toLowerCase()))) {
      return { matched: true, label: entry.label, longitude: entry.longitude };
    }
  }

  for (const entry of PROVINCE_FALLBACKS) {
    if (entry.keywords.some((kw) => q.includes(kw.toLowerCase()))) {
      return { matched: true, label: entry.label, longitude: entry.longitude };
    }
  }

  return { matched: false, label: '默认东经120°（未匹配具体城市）', longitude: 120.0 };
}
