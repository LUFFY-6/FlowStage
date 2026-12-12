import { UNIVERSITIES_985_211, type UniversityRecord } from "./universities-985-211";

export const KAOYAN_UNIVERSITY_REGIONS = ["华北", "东南", "华南"] as const;
export type KaoyanUniversityRegion = UniversityRecord["region"] | (typeof KAOYAN_UNIVERSITY_REGIONS)[number];

type KaoyanUniversity = Pick<UniversityRecord, "id" | "name" | "tier" | "city" | "isSelfLine" | "strengths"> & {
  region: KaoyanUniversityRegion;
  softRank?: number;
};

// 211 工程 112 所，目录分列四组招生校区及单位，共 116 条。
// https://gaokao.eol.cn/daxue/zixun/202406/t20240623_2618484_1.shtml
const ADDITIONAL_UNIVERSITIES: [id: string, name: string, region: KaoyanUniversityRegion, city: string][] = [
  ["kaoyan-10005","北京工业大学","京津冀","北京"],
  ["kaoyan-10010","北京化工大学","京津冀","北京"],
  ["kaoyan-10022","北京林业大学","京津冀","北京"],
  ["kaoyan-10045","中央音乐学院","京津冀","北京"],
  ["kaoyan-10036","对外经济贸易大学","京津冀","北京"],
  ["kaoyan-10026","北京中医药大学","京津冀","北京"],
  ["kaoyan-10030","北京外国语大学","京津冀","北京"],
  ["kaoyan-11415","中国地质大学（北京）","京津冀","北京"],
  ["kaoyan-11413","中国矿业大学（北京）","京津冀","北京"],
  ["kaoyan-11414","中国石油大学（北京）","京津冀","北京"],
  ["kaoyan-10054","华北电力大学（北京）","京津冀","北京"],
  ["kaoyan-10043","北京体育大学","京津冀","北京"],
  ["kaoyan-10062","天津医科大学","京津冀","天津"],
  ["kaoyan-10080","河北工业大学","京津冀","天津"],
  ["kaoyan-10054-bd","华北电力大学（保定）","京津冀","保定"],
  ["kaoyan-10112","太原理工大学","华北","太原"],
  ["kaoyan-10126","内蒙古大学","华北","呼和浩特"],
  ["kaoyan-91030","海军军医大学","长三角","上海"],
  ["kaoyan-10271","上海外国语大学","长三角","上海"],
  ["kaoyan-10319","南京师范大学","长三角","南京"],
  ["kaoyan-10316","中国药科大学","长三角","南京"],
  ["kaoyan-10307","南京农业大学","长三角","南京"],
  ["kaoyan-10290","中国矿业大学","长三角","徐州"],
  ["kaoyan-10357","安徽大学","长三角","合肥"],
  ["kaoyan-10635","西南大学","西南","重庆"],
  ["kaoyan-10626","四川农业大学","西南","雅安/成都"],
  ["kaoyan-10673","云南大学","西南","昆明"],
  ["kaoyan-10657","贵州大学","西南","贵阳"],
  ["kaoyan-10694","西藏大学","西南","拉萨"],
  ["kaoyan-10140","辽宁大学","东北","沈阳"],
  ["kaoyan-10151","大连海事大学","东北","大连"],
  ["kaoyan-10184","延边大学","东北","延吉"],
  ["kaoyan-10200","东北师范大学","东北","长春"],
  ["kaoyan-10224","东北农业大学","东北","哈尔滨"],
  ["kaoyan-10225","东北林业大学","东北","哈尔滨"],
  ["kaoyan-10386","福州大学","东南","福州"],
  ["kaoyan-10403","南昌大学","东南","南昌"],
  ["kaoyan-10425","中国石油大学（华东）","环渤海","青岛"],
  ["kaoyan-10511","华中师范大学","华中","武汉"],
  ["kaoyan-10504","华中农业大学","华中","武汉"],
  ["kaoyan-10491","中国地质大学（武汉）","华中","武汉"],
  ["kaoyan-10542","湖南师范大学","华中","长沙"],
  ["kaoyan-10574","华南师范大学","珠三角","广州"],
  ["kaoyan-10593","广西大学","华南","南宁"],
  ["kaoyan-10589","海南大学","华南","海口"],
  ["kaoyan-10710","长安大学","西北","西安"],
  ["kaoyan-10718","陕西师范大学","西北","西安"],
  ["kaoyan-91032","空军军医大学","西北","西安"],
  ["kaoyan-10749","宁夏大学","西北","银川"],
  ["kaoyan-10743","青海大学","西北","西宁"],
  ["kaoyan-10755","新疆大学","西北","乌鲁木齐"],
  ["kaoyan-10759","石河子大学","西北","石河子"],
];

export const KAOYAN_UNIVERSITIES: KaoyanUniversity[] = [
  ...UNIVERSITIES_985_211,
  ...ADDITIONAL_UNIVERSITIES.map(([id, name, region, city]): KaoyanUniversity => ({
    id, name, tier: "211", region, city, isSelfLine: false, strengths: [],
  })),
];

export const OFFICIAL_ADMISSIONS_URLS: Record<string, string> = {
  tsinghua: "https://yz.tsinghua.edu.cn/",
  pku: "https://admission.pku.edu.cn/",
  zju: "https://www.grs.zju.edu.cn/yjszs/",
  sjtu: "https://yzb.sjtu.edu.cn/",
  fudan: "https://gsao.fudan.edu.cn/",
  nju: "https://yzb.nju.edu.cn/",
  ustc: "https://yz.ustc.edu.cn/",
  xjtu: "https://yz.xjtu.edu.cn/",
  hit: "https://yzb.hit.edu.cn/",
  ruc: "https://pgs.ruc.edu.cn/",
  buaa: "https://yzb.buaa.edu.cn/",
  bit: "https://grd.bit.edu.cn/",
  bnu: "https://yz.bnu.edu.cn/",
  nankai: "https://yzb.nankai.edu.cn/",
  tju: "https://yzb.tju.edu.cn/",
  tongji: "https://yz.tongji.edu.cn/",
  ecnu: "https://yjszs.ecnu.edu.cn/",
  seu: "https://yzb.seu.edu.cn/",
  whu: "https://gs.whu.edu.cn/",
  hust: "https://gszs.hust.edu.cn/",
  sysu: "https://graduate.sysu.edu.cn/",
  scut: "https://yz.scut.edu.cn/",
  scu: "https://yz.scu.edu.cn/",
  uestc: "https://yz.uestc.edu.cn/",
  cqu: "https://yz.cqu.edu.cn/",
  nwpu: "https://yzb.nwpu.edu.cn/",
  sdu: "https://www.yz.sdu.edu.cn/",
  xmu: "https://zs.xmu.edu.cn/",
  jlu: "https://zsb.jlu.edu.cn/",
  csu: "https://gra.csu.edu.cn/",
  hnu: "https://gra.hnu.edu.cn/",
  dlut: "https://gs.dlut.edu.cn/",
  neu: "https://yz.neu.edu.cn/",
  cau: "https://yz.cau.edu.cn/",
  ouc: "https://yz.ouc.edu.cn/",
  lzu: "https://yz.lzu.edu.cn/",
  nwafu: "https://yz.nwafu.edu.cn/",
  muc: "https://grs.muc.edu.cn/",
  nudt: "https://yjszs.nudt.edu.cn/",
  bupt: "https://yzb.bupt.edu.cn/",
  xidian: "https://yz.xidian.edu.cn/",
  sufe: "https://gs.sufe.edu.cn/",
  cufe: "https://gs.cufe.edu.cn/",
  cupl: "https://yjsy.cupl.edu.cn/",
  nuaa: "https://www.graduate.nuaa.edu.cn/",
  njust: "https://gs.njust.edu.cn/",
  suda: "https://yjs.suda.edu.cn/",
  shu: "https://yjszs.shu.edu.cn/",
  whut: "https://gd.whut.edu.cn/",
  "kaoyan-10635": "https://yz.swu.edu.cn/",
};

export function getOfficialAdmissionsUrl(universityId: string): string {
  return OFFICIAL_ADMISSIONS_URLS[universityId] || "https://yz.chsi.com.cn/";
}

