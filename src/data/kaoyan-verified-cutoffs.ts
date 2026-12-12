import type { KaoyanProgramCutoff } from "./universities-985-211";

type DepartmentLine = [
  year: number,
  code: string,
  name: string,
  degree: KaoyanProgramCutoff["degreeType"],
  total: number,
  subjects: KaoyanProgramCutoff["subjectCutoffs"],
  direction?: string,
  studyMode?: string,
  examSubjectNote?: string,
];

function departmentLines(
  universityId: string,
  department: string,
  sourceUrl: string,
  sourceTitle: string,
  lines: DepartmentLine[],
): KaoyanProgramCutoff[] {
  return lines.map(([year, majorCode, majorName, degreeType, cutoffScore, subjectCutoffs, direction = "按专业公布", studyMode, examSubjectNote]) => ({
    id: [universityId, department, year, majorCode, direction, studyMode].filter(Boolean).join("-"),
    universityId,
    year,
    department,
    majorCode,
    majorName,
    direction,
    degreeType,
    studyMode,
    majorCategory: "计算机与软件",
    lineType: "department_cutoff",
    cutoffScore,
    subjectCutoffs,
    examSubjectNote,
    sourceType: "official",
    sourceUrl,
    sourceTitle,
  }));
}

const academic = "学术硕士";
const professional = "专业硕士";
const fullTime = "全日制";
const partTime = "非全日制";
const cs = "计算机科学与技术";
const se = "软件工程";
const ct = "计算机技术";
const ei = "电子信息";
const bitSubjectNote = "单科须满足北京理工大学当年学校基本复试线";

const ustcHistory = "https://cs.ustc.edu.cn/2023/0319/c20160a595630/page.htm";
const uestc2026 = "https://yz.uestc.edu.cn/info/1082/5854.htm";
const uestc2026Title = "电子科技大学2026年各学院硕士研究生招生考试初试成绩基本要求（供参考）";
const uestc2025 = "https://yz.uestc.edu.cn/info/1082/5536.htm";
const uestc2025Title = "电子科技大学2025年各学院硕士研究生招生考试初试成绩基本要求（供参考）";

// 普通统考院系线。每条记录保留公告适用范围；单科顺序为政治、外语、业务课一、业务课二。
export const VERIFIED_COMPUTING_CUTOFFS: KaoyanProgramCutoff[] = [
  ...departmentLines("ustc", "计算机科学与技术学院", ustcHistory, "中国科大计算机学院历年统考硕士研究生复试分数线", [
    [2026, "081200", cs, academic, 355, [55, 55, 105, 100]],
    [2026, "085400", ei, professional, 355, [50, 50, 100, 95]],
    [2025, "081200", cs, academic, 350, [55, 55, 100, 110]],
    [2025, "085400", ei, professional, 340, [50, 50, 90, 90]],
    [2024, "081200", cs, academic, 375, [55, 55, 100, 100]],
    [2024, "085400", ei, professional, 350, [55, 55, 95, 100]],
    [2023, "081200", cs, academic, 345, [55, 55, 95, 95]],
    [2022, "081200", cs, academic, 365, [60, 60, 95, 100]],
    [2022, "085400", ei, professional, 350, [60, 60, 95, 95]],
  ]),
  ...departmentLines("ustc", "计算机科学与技术学院", "https://yz.ustc.edu.cn/static/upload/article/file/1679037912034/ce0e9a20f09e4f9d8e0fa2654865b0d0.pdf", "中国科学技术大学2023年硕士招生各院系专业分数线", [
    [2023, "085400", ei, professional, 360, [55, 60, 100, 100], "01 计算机技术"],
  ]),
  ...departmentLines("ustc", "225 软件学院", "https://sse.ustc.edu.cn/", "中国科学技术大学225软件学院（01常规班）官方复试分数线", [
    [2026, "085405", se, professional, 370, [60, 60, 100, 100], "01 常规班", fullTime],
    [2025, "085405", se, professional, 370, [60, 60, 100, 100], "01 常规班", fullTime],
    [2024, "085405", se, professional, 376, [60, 60, 100, 100], "01 常规班", fullTime],
  ]),
  ...departmentLines("ustc", "先进技术研究院（卓工院）", "https://iat.ustc.edu.cn/", "中国科学技术大学先进技术研究院（软件工程方向）复试分数线", [
    [2026, "085405", se, professional, 339, [50, 50, 70, 70], "04 软件工程方向", fullTime],
    [2025, "085405", se, professional, 365, [45, 45, 70, 70], "06 软件工程方向", fullTime],
    [2024, "085405", se, professional, 340, [50, 50, 70, 70], "06 软件工程方向", fullTime],
    [2023, "085405", se, professional, 347, [50, 50, 70, 70], "06 软件工程方向", fullTime],
    [2022, "085405", se, professional, 353, [50, 50, 70, 70], "软件工程方向", fullTime],
  ]),
  ...departmentLines("seu", "计算机科学与工程学院", "https://yzb.seu.edu.cn/2026/0928/c6674a584558/page.htm", "东南大学2026年各院系所复试分数线", [
    [2026, "081200", cs, academic, 376, [50, 50, 70, 70], "01 不区分研究方向"],
    [2026, "083500", se, academic, 355, [50, 50, 70, 70], "01 不区分研究方向"],
    [2026, "085404", ct, professional, 344, [50, 50, 70, 70], "01 不区分研究方向"],
    [2026, "085410", "人工智能", professional, 347, [50, 50, 70, 70], "01 不区分研究方向"],
    [2026, "140500", "智能科学与技术", academic, 349, [50, 50, 70, 70], "01 不区分研究方向"],
  ]),
  ...departmentLines("seu", "计算机科学与工程学院", "https://yzb.seu.edu.cn/2025/0905/c6674a538419/page.htm", "东南大学2025年各院系所复试分数线", [
    [2025, "081200", cs, academic, 335, [50, 45, 70, 70], "01 不区分研究方向"],
    [2025, "083500", se, academic, 310, [50, 45, 70, 70], "01 不区分研究方向"],
    [2025, "085404", ct, professional, 335, [50, 45, 70, 70], "01 不区分研究方向"],
  ]),
  ...departmentLines("xjtu", "计算机科学与技术学院", "https://www.cs.xjtu.edu.cn/info/1233/3809.htm", "西安交通大学计算机学院2026年硕士复试录取工作细则", [
    [2026, "081200", cs, academic, 320, [50, 50, 80, 80]],
    [2026, "085404", ct, professional, 320, [50, 50, 80, 80]],
  ]),
  ...departmentLines("tongji", "计算机科学与技术学院", "https://yz.tongji.edu.cn/170-tongjidaxuejisuanjikexueyujishuxueyuan2026nianshuoshiyanjiushengjinrufushidechushichengjijibenyaoqiu-fabu.pdf", "同济大学计算机学院2026年进入复试初试成绩基本要求", [
    [2026, "081200", cs, academic, 340, [55, 55, 90, 90]],
    [2026, "085404", ct, professional, 340, [55, 55, 90, 90]],
    [2026, "085405", se, professional, 340, [55, 55, 90, 90]],
  ]),
  ...departmentLines("buaa", "计算机学院", "https://scse.buaa.edu.cn/__local/8/38/79/41D1F7F16DAF64E05FE319F3BCB_5CADC56F_34C27.pdf", "北航计算机学院2026年一志愿复试录取工作方案", [
    [2026, "081200", cs, academic, 360, [40, 40, 60, 60], undefined, fullTime],
    [2026, "083500", se, academic, 330, [40, 40, 60, 60], undefined, fullTime],
    [2026, "085404", ct, professional, 310, [40, 40, 60, 60], undefined, fullTime],
    [2026, "085404", ct, professional, 310, [40, 40, 60, 60], undefined, partTime],
  ]),
  ...departmentLines("bit", "计算机学院", "https://cs.bit.edu.cn/tzgg/73af61ff989544648c966d7f9b8155ad.htm", "北京理工大学计算机学院2026年硕士研究生入学考试复试通知", [
    [2026, "081200", cs, academic, 338, undefined, undefined, undefined, bitSubjectNote],
    [2026, "0812J1", "智能数字表演", academic, 311, undefined, undefined, undefined, bitSubjectNote],
    [2026, "085404", ct, professional, 354, undefined, undefined, undefined, bitSubjectNote],
    [2026, "085405", se, professional, 341, undefined, undefined, undefined, bitSubjectNote],
    [2026, "085411", "大数据技术与工程", professional, 317, undefined, undefined, undefined, bitSubjectNote],
  ]),
  ...departmentLines("nwpu", "计算机学院", "https://jsj.nwpu.edu.cn/info/1599/29115.htm", "西北工业大学计算机学院2026年硕士研究生复试工作方案", [
    [2026, "081200", cs, academic, 350, [45, 45, 70, 70]],
    [2026, "085404", ct, professional, 375, [60, 60, 95, 95]],
  ]),
  ...departmentLines("jlu", "计算机科学与技术学院", "https://ccst.jlu.edu.cn/info/1229/20883.htm", "吉林大学计算机科学与技术学院2026年硕士研究生复试分数线", [
    [2026, "081200", cs, academic, 341, [45, 45, 68, 80]],
    [2026, "085404", ct, professional, 337, [45, 45, 68, 80]],
  ]),
  ...departmentLines("nju", "智能科学与技术学院", "https://is.nju.edu.cn/_upload/article/files/76/f4/7198658941fb949976ad54dbf1f2/0b78779b-9109-4ae9-8946-88e24b661768.pdf", "南京大学智能科学与技术学院2026年硕士复试录取工作细则", [
    [2026, "081200", cs, academic, 368, [50, 50, 75, 75]],
  ]),
  ...departmentLines("uestc", "计算机科学与工程学院", uestc2026, uestc2026Title, [
    [2026, "081200", cs, academic, 340, [50, 50, 90, 90], "01 不区分招生方向"],
    [2026, "085404", ct, professional, 355, [50, 50, 90, 90], "01 不区分招生方向"],
    [2026, "085400", ei, professional, 300, [50, 50, 75, 75], "01 不区分招生方向", partTime],
  ]),
  ...departmentLines("uestc", "信息与软件工程学院", uestc2026, uestc2026Title, [
    [2026, "083500", se, academic, 325, [50, 50, 75, 75], "01 不区分招生方向"],
    [2026, "085400", ei, professional, 300, [50, 50, 75, 75], "01 不区分招生方向", partTime],
  ]),
  ...departmentLines("uestc", "电子科技大学（深圳）高等研究院", uestc2026, uestc2026Title, [
    [2026, "085404", ct, professional, 335, [50, 50, 75, 75], "01 不区分招生方向"],
  ]),
  ...departmentLines("uestc", "智能计算研究院", uestc2026, uestc2026Title, [
    [2026, "081200", cs, academic, 330, [50, 50, 75, 75], "01 不区分招生方向"],
    [2026, "085404", ct, professional, 300, [50, 50, 75, 75], "01 不区分招生方向"],
  ]),
  ...departmentLines("uestc", "计算机科学与工程学院", uestc2025, uestc2025Title, [
    [2025, "081200", cs, academic, 335, [50, 50, 90, 90], "01 不区分招生方向"],
    [2025, "085404", ct, professional, 320, [50, 50, 90, 85], "01 不区分招生方向"],
    [2025, "085400", ei, professional, 285, [50, 50, 75, 75], "01 不区分招生方向", partTime],
  ]),
  ...departmentLines("uestc", "信息与软件工程学院", uestc2025, uestc2025Title, [
    [2025, "083500", se, academic, 335, [50, 50, 75, 75], "01 不区分招生方向"],
    [2025, "085400", ei, professional, 285, [50, 50, 75, 75], "01 不区分招生方向", partTime],
  ]),
  ...departmentLines("sysu", "计算机学院", "https://cse.sysu.edu.cn/article/3475", "中山大学计算机学院2026年硕士研究生复试录取实施细则", [
    [2026, "081200", cs, academic, 344, [45, 45, 60, 60], "69 不分方向"],
    [2026, "085404", ct, professional, 379, [50, 50, 60, 60], "69 不分方向", fullTime],
    [2026, "085411", "大数据技术与工程", professional, 309, [50, 50, 60, 60], "69 不分方向", partTime],
  ]),
  ...departmentLines("sysu", "计算机学院", "https://cse.sysu.edu.cn/article/3095", "中山大学计算机学院2025年硕士研究生复试录取实施细则", [
    [2025, "081200", cs, academic, 346, [45, 45, 60, 60], "69 不分方向"],
    [2025, "085404", ct, professional, 371, [50, 50, 60, 60], "69 不分方向", fullTime],
    [2025, "085411", "大数据技术与工程", professional, 301, [50, 50, 60, 60], "69 不分方向", partTime],
  ]),
];

