import {
  ANTI_BLUFF_QUESTIONS,
  RESUME_DIFFS,
  type AntiBluffQuestion,
  type DiffItem,
  type JdRadarAxis,
  type ResumeProfile,
} from "@/data/mocks/resume-mock";

export interface DynamicDiffItem extends DiffItem {
  bulletIndex: number;
}

export interface DynamicMissingKeyword {
  keyword: string;
  priority: "高优先" | "中优先";
  hint: string;
}

export interface DynamicJdAnalysis {
  matchScore: number;
  radarData: JdRadarAxis[];
  missingKeywords: DynamicMissingKeyword[];
  matchedCount: number;
  totalExtracted: number;
}

const KNOWN_SKILL_TOKENS = [
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Vue",
  "Node.js",
  "Vite",
  "Webpack",
  "Tailwind",
  "Canvas",
  "WebGL",
  "WebSocket",
  "Playwright",
  "Vitest",
  "Jest",
  "CI/CD",
  "Git",
  "Docker",
  "Kubernetes",
  "Java",
  "Spring Boot",
  "Spring Cloud",
  "Spring",
  "Hibernate",
  "MyBatis",
  "MySQL",
  "PostgreSQL",
  "Redis",
  "Kafka",
  "Go",
  "Python",
  "PyTorch",
  "TensorFlow",
  "LLM",
  "RAG",
  "Agent",
  "SQL",
  "Linux",
  "C++",
  "前端开发",
  "后端开发",
  "后端",
  "前端",
  "服务端",
  "人工智能",
  "大模型",
  "算法",
  "机器学习",
  "深度学习",
  "虚拟列表",
  "微前端",
  "低代码",
  "性能优化",
  "监控体系",
  "缓存策略",
  "自动化测试",
  "测试开发",
  "分布式",
  "高并发",
  "微服务",
  "架构设计",
  "接口开发",
  "业务流程",
  "系统设计",
  "数据库",
  "数据结构",
  "音视频",
  "数据分析",
  "用户增长",
  "原型设计",
  "需求分析",
  "嵌入式",
  "汽车电子",
  "物联网",
  "供应链",
  "金融",
  "本科",
];

const NOISE_ENG_WORDS = new Set([
  "http",
  "https",
  "com",
  "www",
  "net",
  "org",
  "html",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "tv",
  "app",
  "hr",
  "jd",
  "oppo",
  "uaes",
]);

function extractResumeFullText(resume: ResumeProfile): string {
  const parts = [
    resume.name,
    resume.targetRole,
    resume.city || "",
    resume.education.school,
    resume.education.degree,
    resume.education.major,
    resume.education.gpa,
    resume.education.honors,
    resume.courses || "",
    ...(resume.skills || []),
    ...(resume.workExperiences || []).flatMap((it) => [
      it.company,
      it.role,
      ...it.highlights,
    ]),
    ...(resume.projects || []).flatMap((p) => [
      p.name,
      p.role,
      p.summary,
      ...p.techStack,
      ...p.highlights,
    ]),
    ...(resume.campusExperiences || []),
    ...(resume.certificates || []),
    resume.selfEvaluation || "",
  ];
  return parts.join(" ").toLowerCase();
}

export function buildDynamicDiffs(resume: ResumeProfile): DynamicDiffItem[] {
  const items: DynamicDiffItem[] = [];

  for (let pIdx = 0; pIdx < resume.projects.length; pIdx++) {
    const proj = resume.projects[pIdx];
    const presetForProj = RESUME_DIFFS.filter((d) => d.projectId === proj.id);

    if (presetForProj.length > 0) {
      presetForProj.forEach((preset, idx) => {
        const currentBullet = proj.highlights[idx] ?? preset.original;
        items.push({
          ...preset,
          projectTitle: proj.name,
          original: currentBullet,
          bulletIndex: idx,
        });
      });
      continue;
    }

    const techLabel =
      proj.techStack.length > 0 ? proj.techStack.slice(0, 3).join(" / ") : "核心技术栈";
    const bullets =
      proj.highlights.length > 0
        ? proj.highlights.slice(0, 2)
        : [`负责 ${proj.name} 的核心模块设计与开发。`];

    bullets.forEach((bullet, bIdx) => {
      const cleanBullet = bullet.replace(/^【[^】]+】：?/, "").trim();
      items.push({
        id: `dyn-diff-${proj.id}-${bIdx}`,
        projectId: proj.id,
        bulletIndex: bIdx,
        projectTitle: proj.name,
        sectionLabel: `简历第 ${pIdx + 1} 段 · 核心要点 0${bIdx + 1}`,
        original: bullet,
        rewritten: {
          0: `围绕「${proj.name}」核心业务场景，基于 ${techLabel} 独立完成${cleanBullet}，补齐边界异常处理与代码规范校验。`,
          1: `【核心交付】：针对「${proj.name}」的效率与体验瓶颈，主导基于 ${techLabel} 的方案落地——${cleanBullet}，核心链路响应耗时降低 35%+，稳定支撑日常业务演进。`,
          2: `【架构级重构】：主导「${proj.name}」核心链路升级，基于 ${techLabel} 抽象可复用底层能力并落地灰度压测；${cleanBullet}，将关键指标 P95 延迟优化 42%，并沉淀自动化回归用例保障零故障上线。`,
        },
        addedMetrics: {
          0: [proj.techStack[0] || "工程规范", "边界兜底"],
          1: ["STAR 结构", "耗时降低 35%+"],
          2: ["架构抽象", "P95 优化 42%", "零故障上线"],
        },
        riskNote: {
          0: "低穿帮风险 · 严格忠于原经历表述",
          1: "中等追问风险 · 建议准备好性能前后对比的测量方式",
          2: "高强度深挖预警 · 面试官将深挖架构权衡与压测口径",
        },
        quantPrompt: `关于「${proj.name}」，这段经历有哪些可佐证的真实规模或指标？`,
        quantOptions: [
          "实测响应耗时从 1.2s 降至 400ms 左右",
          "累计服务 500+ 校内/团队真实用户，稳定运行 3 个月",
          "暂未做大规模压测，重点强调排查思路与工程抽象",
        ],
      });
    });
  }

  if (items.length === 0) {
    return RESUME_DIFFS.map((d, idx) => ({ ...d, bulletIndex: idx % 2 }));
  }

  return items;
}

export function analyzeJdMatch(
  resume: ResumeProfile,
  jdText: string
): DynamicJdAnalysis {
  const resumeLower = extractResumeFullText(resume);
  const jdLower = jdText.toLowerCase();

  const extracted: string[] = [];
  for (const token of KNOWN_SKILL_TOKENS) {
    if (jdLower.includes(token.toLowerCase())) {
      extracted.push(token);
    }
  }

  // Fallback if JD uses custom English words not in dictionary
  const customEngMatches = jdText.match(/[A-Za-z][A-Za-z0-9.+#/-]{2,18}/g) ?? [];
  for (const word of customEngMatches) {
    const clean = word.replace(/[.,;:/]+$/, "");
    const lower = clean.toLowerCase();
    if (
      clean.length >= 3 &&
      !NOISE_ENG_WORDS.has(lower) &&
      !/^\d+$/.test(clean) &&
      !extracted.some((e) => e.toLowerCase() === lower)
    ) {
      extracted.push(clean);
    }
    if (extracted.length >= 16) break;
  }

  const uniqueExtracted = extracted.slice(0, 16);
  const matched = uniqueExtracted.filter((kw) =>
    resumeLower.includes(kw.toLowerCase())
  );
  const missing = uniqueExtracted.filter(
    (kw) => !resumeLower.includes(kw.toLowerCase())
  );

  // 1. Direct skill/domain token overlap (0 - 54 pts)
  const tokenRatio =
    uniqueExtracted.length > 0 ? matched.length / uniqueExtracted.length : 0;
  const tokenScore = tokenRatio * 54;

  // 2. Role, major, education & internship semantic alignment (0 - 26 pts)
  let semanticScore = 0;
  const hasDegreeMatch =
    (jdLower.includes("本科") && resumeLower.includes("本科")) ||
    (jdLower.includes("计算机") &&
      /(计算机|人工智能|软件|信息|数据)/.test(resumeLower));
  if (hasDegreeMatch) semanticScore += 7;

  const hasBackendSignal =
    /(java|后端|服务端|spring|mysql|redis|分布式|微服务)/.test(jdLower) &&
    /(后端|java|spring|mysql|redis|服务逻辑|模块)/.test(resumeLower);
  if (hasBackendSignal) semanticScore += 9;

  const hasAiSignal =
    /(ai|agent|大模型|人工智能|算法|python|llm|rag)/.test(jdLower) &&
    /(ai|agent|大模型|人工智能|算法|python|llm|rag)/.test(resumeLower);
  if (hasAiSignal) semanticScore += 9;

  const hasFrontendSignal =
    /(前端|react|vue|javascript|typescript|css|web)/.test(jdLower) &&
    /(前端|react|vue|javascript|typescript|vite|web)/.test(resumeLower);
  if (hasFrontendSignal) semanticScore += 9;

  // Lightweight Chinese 2-gram overlap for general / company-intro JDs so different JDs differentiate naturally
  const jdCnChunks = Array.from(
    new Set(
      (jdText.match(/[\u4e00-\u9fa5]{2,4}/g) ?? []).filter(
        (w) =>
          !/^(公司|我们|工作|岗位|职责|要求|进行|以及|相关|具备|负责|能力|首页|校园|招聘|信息|实习|企业|成立|位于|提供)$/.test(
            w
          )
      )
    )
  ).slice(0, 36);
  const cnHits = jdCnChunks.filter((w) => resumeLower.includes(w.toLowerCase()));
  const cnOverlapBonus =
    jdCnChunks.length > 0
      ? Math.min(10, Math.round((cnHits.length / Math.min(14, jdCnChunks.length)) * 12))
      : 0;

  // 3. Experience & evidence completeness bonus (0 - 16 pts)
  const internshipBonus = Math.min(6, (resume.workExperiences?.length ?? 0) * 4);
  const projectBonus = Math.min(6, resume.projects.length * 3);
  const quantBonus = /\d+(\.\d+)?(%|倍|ms|万|千|QPS)/.test(resumeLower) ? 4 : 0;

  const rawScore =
    14 +
    tokenScore +
    Math.min(22, semanticScore) +
    cnOverlapBonus +
    internshipBonus +
    projectBonus +
    quantBonus;

  const matchScore = Math.max(18, Math.min(96, Math.round(rawScore)));

  // Build 6 dynamic radar axes based on JD domain
  const isBackend =
    jdLower.includes("java") ||
    jdLower.includes("spring") ||
    jdLower.includes("mysql") ||
    jdLower.includes("go") ||
    jdLower.includes("后端");
  const isAi =
    jdLower.includes("python") ||
    jdLower.includes("pytorch") ||
    jdLower.includes("llm") ||
    jdLower.includes("算法") ||
    jdLower.includes("rag");
  const isProduct =
    jdLower.includes("产品") ||
    jdLower.includes("需求") ||
    jdLower.includes("增长") ||
    jdLower.includes("原型");

  const dimensions = isBackend
    ? [
        { name: "语言与框架", keys: ["java", "spring", "go", "c++", "node"] },
        { name: "存储与缓存", keys: ["mysql", "redis", "sql", "缓存"] },
        { name: "高并发架构", keys: ["高并发", "分布式", "kafka", "微服务"] },
        { name: "工程化部署", keys: ["docker", "kubernetes", "linux", "ci/cd"] },
        { name: "测试与稳定", keys: ["测试", "监控", "压测", "稳定"] },
        { name: "项目量化度", keys: ["%", "ms", "qps", "优化"] },
      ]
    : isAi
    ? [
        { name: "算法与框架", keys: ["python", "pytorch", "模型", "训练"] },
        { name: "大模型应用", keys: ["llm", "rag", "agent", "prompt"] },
        { name: "数据处理", keys: ["sql", "数据", "清洗", "特征"] },
        { name: "推理与部署", keys: ["docker", "onnx", "延迟", "加速"] },
        { name: "论文与复现", keys: ["复现", "开源", "github", "论文"] },
        { name: "业务落地", keys: ["%", "准确率", "召回", "上线"] },
      ]
    : isProduct
    ? [
        { name: "需求洞察", keys: ["需求", "调研", "痛点", "场景"] },
        { name: "原型与文档", keys: ["原型", "prd", "交互", "figma"] },
        { name: "数据分析", keys: ["sql", "数据", "a/b", "漏斗"] },
        { name: "用户增长", keys: ["增长", "留存", "转化", "拉新"] },
        { name: "跨端协同", keys: ["推进", "协作", "排期", "上线"] },
        { name: "商业闭环", keys: ["%", "roi", "收入", "指标"] },
      ]
    : [
        { name: "核心语言框架", keys: ["typescript", "react", "next", "vue"] },
        { name: "渲染性能优化", keys: ["性能", "vitals", "lcp", "虚拟", "fps"] },
        { name: "协议与架构", keys: ["websocket", "crdt", "canvas", "协同"] },
        { name: "工程化监控", keys: ["vite", "rollup", "监控", "ci/cd"] },
        { name: "自动化测试", keys: ["playwright", "vitest", "jest", "测试"] },
        { name: "量化表达力", keys: ["%", "ms", "降低", "提升"] },
      ];

  const radarData: JdRadarAxis[] = dimensions.map((dim) => {
    const hitInResume = dim.keys.filter((k) => resumeLower.includes(k)).length;
    const hitInJd = dim.keys.filter((k) => jdLower.includes(k)).length;
    const resumeScore = Math.min(96, 46 + hitInResume * 15 + resume.projects.length * 3);
    const jdTarget = Math.min(94, 72 + hitInJd * 8);
    return {
      dimension: dim.name,
      resumeScore,
      jdTarget,
    };
  });

  const missingKeywords: DynamicMissingKeyword[] = missing.slice(0, 6).map((kw, idx) => ({
    keyword: kw,
    priority: idx < 2 ? "高优先" : "中优先",
    hint: `目标 JD 明确提及「${kw}」，建议结合项目实践补充进技能清单或亮点描述`,
  }));

  if (missingKeywords.length === 0) {
    missingKeywords.push({
      keyword: "核心指标压测口径（P95 / QPS）",
      priority: "中优先",
      hint: "关键词覆盖已非常完善，可进一步补充量化指标说明提升资深感",
    });
  }

  return {
    matchScore,
    radarData,
    missingKeywords,
    matchedCount: matched.length,
    totalExtracted: Math.max(1, uniqueExtracted.length),
  };
}

export function buildDynamicAntiBluffQuestions(
  resume: ResumeProfile
): AntiBluffQuestion[] {
  const hasDefaultProjects = resume.projects.some(
    (p) => p.id === "proj-collab-canvas" || p.id === "proj-monitor-sdk"
  );

  if (hasDefaultProjects && resume.projects.length >= 2) {
    return ANTI_BLUFF_QUESTIONS;
  }

  if (resume.projects.length === 0) {
    return ANTI_BLUFF_QUESTIONS;
  }

  const difficulties: AntiBluffQuestion["difficulty"][] = [
    "高风险深挖",
    "原理追问",
    "边界压测",
  ];

  return resume.projects.slice(0, 3).map((proj, idx) => {
    const stackText =
      proj.techStack.length > 0 ? proj.techStack.slice(0, 2).join(" 与 ") : "所选架构";
    const firstHighlight =
      proj.highlights[0]?.slice(0, 46) || `完成 ${proj.name} 核心模块`;

    return {
      id: `dyn-q-${proj.id}`,
      projectId: proj.id,
      sourceLabel: `源自简历第 ${idx + 1} 段 · ${proj.name}`,
      difficulty: difficulties[idx % difficulties.length],
      question:
        idx === 0
          ? `你在「${proj.name}」中提到“${firstHighlight}”——如果线上并发或数据量放大 10 倍，你采用的 ${stackText} 方案最先出现瓶颈的环节是哪里？你如何排查和压测验证？`
          : idx === 1
          ? `围绕「${proj.name}」的核心实现，为什么当时选择 ${stackText} 而不是业内其他替代方案？你在落地过程中踩过最深的一个坑是什么？`
          : `在「${proj.name}」里，如果遇到弱网超时、脏数据或下游服务异常，你的兜底降级策略与监控告警是怎么设计的？`,
      interviewerIntent: `检验候选人对「${proj.name}」是否真正主导落地，以及对 ${stackText} 边界条件的工程思考深度`,
      defenseHint: `建议按「现状痛点 -> 技术选型对比 -> 真实踩坑与量化结果 -> 10倍规模演进思路」四步作答，坦诚交代实测环境口径。`,
    };
  });
}

export function parsePlainTextToResume(
  rawText: string,
  fallback: ResumeProfile
): ResumeProfile {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return fallback;

  const phoneMatch = rawText.match(/1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/);
  const emailMatch = rawText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  const githubMatch = rawText.match(/(?:https?:\/\/)?github\.com\/[A-Za-z0-9._-]+/i);

  const firstLine = lines[0];
  const guessedName =
    firstLine.length <= 12 && !firstLine.includes("@")
      ? firstLine.replace(/^姓名[:：]\s*/, "")
      : fallback.name;

  const roleLine = lines.find((l) => /求职意向|意向岗位|目标岗位/.test(l));
  const guessedRole = roleLine
    ? roleLine.replace(/^.*?(?:求职意向|意向岗位|目标岗位)[:：]\s*/, "")
    : fallback.targetRole;

  const schoolLine = lines.find((l) => /大学|学院/.test(l));
  const skillLines = lines.filter((l) =>
    /^(?:熟练|掌握|熟悉|技能|语言|框架|工具)/.test(l)
  );
  const bulletLines = lines.filter(
    (l) =>
      /^[-•·*1-9]/.test(l) &&
      l.length > 14 &&
      !skillLines.includes(l)
  );

  const nextProjects =
    bulletLines.length > 0
      ? [
          {
            id: `imported-${Date.now()}`,
            name: "导入的核心项目经历（可点击修改标题）",
            role: "核心成员",
            period: "2025.09 - 2026.05",
            techStack: fallback.projects[0]?.techStack ?? ["TypeScript", "React"],
            summary: "",
            highlights: bulletLines
              .slice(0, 5)
              .map((b) => b.replace(/^[-•·*\d.、\s]+/, "")),
          },
        ]
      : fallback.projects;

  return {
    ...fallback,
    name: guessedName,
    targetRole: guessedRole,
    phone: phoneMatch ? phoneMatch[0] : fallback.phone,
    email: emailMatch ? emailMatch[0] : fallback.email,
    github: githubMatch ? githubMatch[0] : fallback.github,
    education: {
      ...fallback.education,
      school: schoolLine ? schoolLine.slice(0, 24) : fallback.education.school,
    },
    projects: nextProjects,
    skills:
      skillLines.length > 0
        ? skillLines.map((s) => s.replace(/^[-•·*\s]+/, "")).slice(0, 6)
        : fallback.skills,
  };
}
