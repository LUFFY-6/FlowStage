import type { KaoyanProgramCutoff, MajorCategory } from "./universities-985-211";

export function kaoyanScoreScale(majorCode: string): 300 | 500 {
  return /^125/.test(majorCode) ? 300 : 500;
}

export function classifyKaoyanProgram(row: KaoyanProgramCutoff): MajorCategory {
  const { majorCode, majorName, direction, department } = row;
  const specialty = [majorName, direction].join(" ");
  if (/^(085410|085411|1405|0812Z3)/.test(majorCode)
    || /人工智能|智能科学与技术|数据科学|大数据技术与工程/.test(specialty)) {
    return "人工智能与数据科学";
  }
  if (/^(0714|070[12]|0252)/.test(majorCode) || /应用统计|统计学/.test(majorName)) {
    return "数理与统计";
  }
  if (/^(0812|0835|0839|08540[45]|085412|1452)/.test(majorCode)
    || /计算机|软件工程|网络空间安全|网络与信息安全|^密码/.test(specialty)) {
    return "计算机与软件";
  }
  if (majorCode === "085400" && /计算机|软件/.test(department)
    && !/通信|光电|集成电路|电子工程/.test(direction)) {
    return "计算机与软件";
  }
  if (/^(10|0831|085409|086002)/.test(majorCode)) return "医学与药学";
  if (majorCode === "085406") return "机械与自动化";
  if (/^(080[349]|0810|0854|1401)/.test(majorCode) || /电子信息|通信|集成电路/.test(majorName)) {
    return "电子信息与通信";
  }
  if (/^(02|12)/.test(majorCode)) return "经管与金融";
  if (/^(0802|0811|0855|0863)/.test(majorCode) || /机械|自动化|控制科学|机器人工程/.test(majorName)) {
    return "机械与自动化";
  }
  if (/^(0301|0351|0503|0552)/.test(majorCode)) return "法学与新闻传播";
  if (/^(04|0771|0784)/.test(majorCode)) return "教育与心理";
  if (/^(0703|0710|0713|08(05|17|22|30|32)|0856|0860|09)/.test(majorCode)) return "材料化工与生命科学";
  if (/^(081[3-5]|0833|085[139]|0862)/.test(majorCode)) return "土木与建筑";
  if (/^(080[78]|082[0357]|0858|0861)/.test(majorCode)) return "能源电气与交通";
  if (/^(13|1403|0872)/.test(majorCode)) return "艺术与设计";
  if (/^(01|03|05|06|1451)/.test(majorCode)) return "人文与语言";
  return "其他专业";
}

