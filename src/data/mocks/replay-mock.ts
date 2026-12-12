export interface ReplayRadarPoint {
  dimension: string;
  score: number;
  benchmark: number;
}

export interface TimelineSample {
  sec: number;
  timeLabel: string;
  audioAmp: number; // 0 - 100
  eyeStability: number; // 0 - 100
  wpm: number;
}

export interface TimelineAnomaly {
  id: string;
  sec: number;
  timeLabel: string;
  severity: "warning" | "critical";
  category: string;
  shortTitle: string;
  transcript: string;
  edgeDiagnosis: {
    eyeContact: string;
    speechRate: string;
    postureNote: string;
    fillerWords: string;
  };
  originalSnippet: string;
  highScoreRewrite: string;
  improvementTag: string;
}

export interface ReverseQuestionCard {
  id: string;
  stage: string;
  question: string;
  whyItWorks: string;
  avoidTip: string;
}

export interface ReplaySummaryData {
  overallScore: number;
  rankPercentile: string;
  sessionTitle: string;
  durationLabel: string;
  avgEyeContact: number;
  avgWpm: number;
  totalFillers: number;
  edgeFramesUploaded: number;
}

export interface SlideTimingRecord {
  page: number;
  title: string;
  actualSec: number;
  budgetSec: number;
}

export type ReplaySessionSource =
  | "real_voice"
  | "text_only"
  | "auto_demo"
  | "insufficient"
  | "legacy_unverified";

export const REPLAY_SOURCE_LABEL: Record<ReplaySessionSource, string> = {
  real_voice: "真实语音实测",
  text_only: "纯文字作答",
  auto_demo: "自动演示（不计入成绩）",
  insufficient: "数据不足",
  legacy_unverified: "来源未确认（旧版记录）",
};

export interface ReplayContentAudit {
  relevanceScore: number;
  argumentScore: number;
  evidenceScore: number;
  evidenceTier?: "material_supported" | "self_reported" | "insufficient";
  evidenceTierLabel?: string;
  isFabricated?: boolean;
  isOffTopic?: boolean;
  matchedQuote?: string | null;
  quoteSupports?: string;
  missingEvidence: string[];
  summaryNote: string;
}

export interface ReplayTurnAudit {
  turnIndex: number;
  questionId: string;
  questionTag?: string;
  questionText: string;
  answerText: string;
  score: number;
  relevanceScore: number;
  argumentScore: number;
  evidenceScore: number;
  evidenceTierLabel: string;
  isOffTopic: boolean;
  isFabricated: boolean;
  matchedQuote?: string | null;
  quoteSupports?: string;
  missingEvidence: string[];
  followUpQuestion?: string;
}

export interface ReplayTelemetryMeta {
  eyeMeasured: boolean;
  eyeSamples: number;
  speechMeasured: boolean;
  speechChars: number;
  answerCount: number;
  durationSec: number;
  insufficientReason?: string;
}

export interface ReplaySessionRecord {
  id: string;
  createdAt: string;
  mode: "interview" | "defense" | "script";
  track?: string;
  jobId?: string;
  isLiveRecord: boolean;
  sessionSource?: ReplaySessionSource;
  recordQuality?: "valid" | "insufficient" | "sample";
  scoredDimensions?: string[];
  contentAudit?: ReplayContentAudit;
  turnAudits?: ReplayTurnAudit[];
  questionId?: string;
  pptSlidePage?: number;
  telemetryMeta?: ReplayTelemetryMeta;
  workId?: string;
  workTitle?: string;
  workCategory?: "resume" | "ppt" | "script";
  summary: ReplaySummaryData;
  radarData: ReplayRadarPoint[];
  timelineSamples: TimelineSample[];
  anomalies: TimelineAnomaly[];
  fullTranscript: string;
  slideTimings?: SlideTimingRecord[];
}

export const REPLAY_SUMMARY: ReplaySummaryData = {
  overallScore: 87.6,
  rankPercentile: "超越 89% 同岗位候选人",
  sessionTitle: "前端开发暑期实习 · 防穿帮专项演练 #04",
  durationLabel: "04:12",
  avgEyeContact: 88.4,
  avgWpm: 194,
  totalFillers: 7,
  edgeFramesUploaded: 0,
};

export const REPLAY_RADAR_DATA: ReplayRadarPoint[] = [
  { dimension: "逻辑结构", score: 89, benchmark: 82 },
  { dimension: "眼神稳定", score: 86, benchmark: 80 },
  { dimension: "语速节奏", score: 82, benchmark: 84 },
  { dimension: "简历契合", score: 94, benchmark: 79 },
  { dimension: "抗压表现", score: 87, benchmark: 76 },
];

export const TIMELINE_SAMPLES: TimelineSample[] = [
  { sec: 0, timeLabel: "00:00", audioAmp: 22, eyeStability: 94, wpm: 175 },
  { sec: 12, timeLabel: "00:12", audioAmp: 58, eyeStability: 92, wpm: 184 },
  { sec: 24, timeLabel: "00:24", audioAmp: 74, eyeStability: 91, wpm: 190 },
  { sec: 36, timeLabel: "00:36", audioAmp: 66, eyeStability: 88, wpm: 192 },
  { sec: 48, timeLabel: "00:48", audioAmp: 82, eyeStability: 64, wpm: 238 },
  { sec: 60, timeLabel: "01:00", audioAmp: 71, eyeStability: 79, wpm: 210 },
  { sec: 72, timeLabel: "01:12", audioAmp: 64, eyeStability: 90, wpm: 188 },
  { sec: 84, timeLabel: "01:24", audioAmp: 49, eyeStability: 92, wpm: 182 },
  { sec: 96, timeLabel: "01:36", audioAmp: 18, eyeStability: 52, wpm: 112 },
  { sec: 108, timeLabel: "01:48", audioAmp: 55, eyeStability: 76, wpm: 174 },
  { sec: 120, timeLabel: "02:00", audioAmp: 78, eyeStability: 91, wpm: 192 },
  { sec: 132, timeLabel: "02:12", audioAmp: 72, eyeStability: 93, wpm: 189 },
  { sec: 144, timeLabel: "02:24", audioAmp: 85, eyeStability: 84, wpm: 226 },
  { sec: 156, timeLabel: "02:36", audioAmp: 68, eyeStability: 89, wpm: 196 },
  { sec: 168, timeLabel: "02:48", audioAmp: 61, eyeStability: 94, wpm: 185 },
  { sec: 180, timeLabel: "03:00", audioAmp: 75, eyeStability: 68, wpm: 218 },
  { sec: 192, timeLabel: "03:12", audioAmp: 69, eyeStability: 91, wpm: 188 },
  { sec: 204, timeLabel: "03:24", audioAmp: 73, eyeStability: 95, wpm: 182 },
  { sec: 216, timeLabel: "03:36", audioAmp: 64, eyeStability: 93, wpm: 179 },
  { sec: 228, timeLabel: "03:48", audioAmp: 52, eyeStability: 94, wpm: 176 },
  { sec: 240, timeLabel: "04:00", audioAmp: 40, eyeStability: 96, wpm: 172 },
  { sec: 252, timeLabel: "04:12", audioAmp: 24, eyeStability: 95, wpm: 168 },
];

export const TIMELINE_ANOMALIES: TimelineAnomaly[] = [
  {
    id: "anom-1",
    sec: 48,
    timeLabel: "00:48",
    severity: "warning",
    category: "语速偏快 · 视线右下偏移",
    shortTitle: "解释 Yjs 冲突合并时语速飙升至 238 字/分",
    transcript:
      "“然后就是那个 Yjs 底层其实是 CRDT 嘛，就是两个人在断网的时候改同一行，它那个客户端 ID 会比较大小，然后就合并掉了，反正不会冲突……”",
    edgeDiagnosis: {
      eyeContact: "64%（向屏幕右下角偏移 16°，持续 3.8 秒）",
      speechRate: "238 字/分（高于理想区间 170-200 字/分）",
      postureNote: "肩部轻微前倾，出现急于收尾的紧张微动作",
      fillerWords: "出现 3 次“那个 / 就是 / 反正”",
    },
    originalSnippet:
      "两个人在断网的时候改同一行，它那个客户端 ID 会比较大小，然后就合并掉了，反正不会冲突。",
    highScoreRewrite:
      "在断网并发编辑同一位置时，Yjs 会为每个字符操作分配全局唯一的（ClientID, Clock）二元组。重新上线交换状态向量后，双端按确定性全序规则排序合并，从而保证最终一致性且无需中心锁。",
    improvementTag: "结构化术语替代口语糊弄",
  },
  {
    id: "anom-2",
    sec: 96,
    timeLabel: "01:36",
    severity: "critical",
    category: "卡壳停顿 5.2 秒 · 触发提词",
    shortTitle: "被追问 65ms 压测口径时陷入停顿",
    transcript:
      "“嗯……65 毫秒的话，我当时是在……（停顿 5.2 秒，视线左上方游离）……其实主要是本地开了十几个窗口测出来的，大概是这么一个数。”",
    edgeDiagnosis: {
      eyeContact: "52%（明显回避镜头，回忆搜索态眼动）",
      speechRate: "112 字/分（包含 5.2 秒无声停顿）",
      postureNote: "右手托下巴短暂遮挡面部锚点",
      fillerWords: "出现 2 次“嗯…… / 大概”",
    },
    originalSnippet:
      "嗯……其实主要是本地开了十几个窗口测出来的，大概是这么一个数。",
    highScoreRewrite:
      "这个 65ms 口径我是分两步测得的：首先在局域网 Node 服务下用 20 个并发脚本持续发送编辑包，记录客户端 A 发出到客户端 B 收到更新的 RTT/2；最终取 500 次样本的 P95 约为 62-65ms。如果是公网跨区场景，延迟会随链路 RTT 线性增加。",
    improvementTag: "主动交代边界条件，反而建立资深感",
  },
  {
    id: "anom-3",
    sec: 144,
    timeLabel: "02:24",
    severity: "warning",
    category: "高频口头禅叠加",
    shortTitle: "讲述虚拟滚动高度回补时连用填充词",
    transcript:
      "“我们当时用 ResizeObserver 监听段落高度变化，然后呢就是算一下它和预估高度的差值，然后把 scrollTop 加上去，这样用户就感觉不到跳动了。”",
    edgeDiagnosis: {
      eyeContact: "84%（眼神良好，轻微眨眼频率上升）",
      speechRate: "226 字/分（节奏略赶，缺少句间停顿）",
      postureNote: "坐姿端正，手势辅助表达自然",
      fillerWords: "单句出现 2 次“然后呢 / 就是”",
    },
    originalSnippet:
      "用 ResizeObserver 监听段落高度变化，然后呢就是算一下差值，然后把 scrollTop 加上去。",
    highScoreRewrite:
      "针对动态高度导致的滚动条漂移，我采用三步锚定策略：第一，初始化维护预估高度前缀和；第二，节点进入视口后由 ResizeObserver 回写实际高度；第三，仅对视口上方已滚过节点的高度差值做 scrollTop 补偿，避免抖动。",
    improvementTag: "用“第一/第二/第三”替换“然后”",
  },
  {
    id: "anom-4",
    sec: 180,
    timeLabel: "03:00",
    severity: "warning",
    category: "眼神偏移 · 结论前置不足",
    shortTitle: "回答 sendBeacon 超限降级时铺垫过长",
    transcript:
      "“因为浏览器规定了 sendBeacon 好像有个大小限制，而且 Safari 有时候 unload 不触发，所以我们考虑了很多情况，最后决定切分一下再用 fetch……”",
    edgeDiagnosis: {
      eyeContact: "68%（扫视提词区超过 2.5 秒）",
      speechRate: "218 字/分（信息密度偏低）",
      postureNote: "抬头略晚，建议先定睛镜头再抛核心结论",
      fillerWords: "出现不确定措辞“好像”",
    },
    originalSnippet:
      "因为浏览器规定了 sendBeacon 好像有个大小限制，所以我们考虑了很多情况，最后决定切分一下。",
    highScoreRewrite:
      "结论先行：我设计了“48KB 切片 + visibilitychange 优先 + fetch keepalive 降级”三层兜底。原因在于 sendBeacon 受 64KB 载荷限制且移动端 unload 不可靠，提前在页面切后台时刷盘可把到达率稳在 98.8%。",
    improvementTag: "金字塔原理：结论先行，杜绝“好像”",
  },
];

export const REVERSE_INTERVIEW_CARDS: ReverseQuestionCard[] = [
  {
    id: "rev-1",
    stage: "一面 · 技术主程",
    question:
      "如果我有幸加入团队，前三个月您最希望实习生优先啃下哪一类技术债或核心业务模块？您会如何衡量我这三个月是否达到了超预期的产出？",
    whyItWorks:
      "直接展示结果导向与自驱力，同时让面试官在大脑中预先“演练”你入职后的画面。",
    avoidTip: "避免问“平时加班多不多”或官网一搜就能查到的基础业务介绍。",
  },
  {
    id: "rev-2",
    stage: "二面 · 架构/TL",
    question:
      "刚刚聊到贵团队也在做大型 Web 应用的性能治理，目前团队在首屏体感（如 INP）与研发迭代效率之间做权衡时，您觉得最大的工程挑战是什么？",
    whyItWorks:
      "顺承刚才聊过的监控与性能项目，把身份从“被考核的学生”切换为“平等探讨技术的同行”。",
    avoidTip: "提问时保持谦逊好奇，不要居高临下评价对方现有技术栈。",
  },
  {
    id: "rev-3",
    stage: "终面 · 部门负责人",
    question:
      "结合我今天整场面试的表现，您觉得我在工程深度或系统思维上还有哪一块短板，是建议我在正式入职前重点补齐的？",
    whyItWorks:
      "高情商获取真实反馈，同时强化“成长型思维（Growth Mindset）”的终面印象分。",
    avoidTip: "听到指出短板时切忌当场辩解，微笑记录并致谢即可。",
  },
];

export function buildReplayMarkdownReport(
  session?: ReplaySessionRecord | null
): string {
  const summary = session?.summary ?? REPLAY_SUMMARY;
  const radarData = session?.radarData ?? REPLAY_RADAR_DATA;
  const anomalies = session?.anomalies ?? TIMELINE_ANOMALIES;
  const source: ReplaySessionSource =
    session?.sessionSource ??
    (session?.recordQuality === "insufficient"
      ? "insufficient"
      : session?.isLiveRecord
      ? "legacy_unverified"
      : "auto_demo");
  const isInsufficient = source === "insufficient";
  const isAutoDemo = source === "auto_demo";
  const meta = session?.telemetryMeta;

  if (isInsufficient) {
    return [
      `# FlowStage 心流演练场 · 演练记录（数据不足）`,
      ``,
      `- **演练场次**：${summary.sessionTitle}`,
      `- **会话来源**：${REPLAY_SOURCE_LABEL[source]}`,
      `- **记录状态**：数据不足，无法评分`,
      `- **实际停留时长**：${summary.durationLabel}`,
      `- **缺测说明**：${meta?.insufficientReason || "本场未提交语音或文字作答"}`,
      `- **隐私审计**：端侧本地处理，上传视频帧数 ${summary.edgeFramesUploaded} 帧`,
      ``,
      `> 建议返回「演练舞台」开启语音或提交至少 1 轮有效作答后，再生成可追溯的多维复盘报告。`,
    ].join("\n");
  }

  const eyeText = isAutoDemo
    ? "未测（自动演示模式）"
    : meta && !meta.eyeMeasured
    ? "未测（未开启镜头视觉采样）"
    : `${summary.avgEyeContact}%`;
  const wpmText = isAutoDemo
    ? "未测（自动演示模式）"
    : meta && !meta.speechMeasured
    ? "未测（文字作答模式）"
    : `${summary.avgWpm} 字/分`;
  const scopeText =
    session?.scoredDimensions && session.scoredDimensions.length > 0
      ? `评分范围：${session.scoredDimensions.join("、")}`
      : "按本场已测项目计算";

  const lines: string[] = [
    `# FlowStage 心流演练场 · 多模态复盘报告`,
    ``,
    `- **演练场次**：${summary.sessionTitle}`,
    `- **会话来源**：${REPLAY_SOURCE_LABEL[source]}`,
    ...(session?.questionId ? [`- **对应题目 ID**：${session.questionId}`] : []),
    `- **综合评分**：${
      isAutoDemo
        ? "不计入个人成绩（自动演示）"
        : `${summary.overallScore} / 100（${scopeText}）`
    }`,
    `- **演练时长**：${summary.durationLabel}`,
    `- **眼神接触率**：${eyeText}`,
    `- **口述语速**：${wpmText}`,
    `- **口头禅计数**：${
      isAutoDemo || (meta && !meta.speechMeasured)
        ? "未测（未采集语音）"
        : `${summary.totalFillers} 次`
    }`,
    `- **隐私审计**：端侧本地推理，上传视频帧数 ${summary.edgeFramesUploaded} 帧`,
    ``,
    ...(session?.contentAudit
      ? [
          `## 内容质量三维核查`,
          `- **证据等级**：${session.contentAudit.evidenceTierLabel || "未标注"}`,
          `- **题目契合度**：${session.contentAudit.relevanceScore} 分`,
          `- **论证结构**：${session.contentAudit.argumentScore} 分`,
          `- **可核验证据**：${session.contentAudit.evidenceScore} 分${
            session.contentAudit.isFabricated ? "（检测到自述编造/未实测，计 0 分）" : ""
          }`,
          ...(session.contentAudit.matchedQuote
            ? [
                `- **原话依据**：「${session.contentAudit.matchedQuote}」${
                  session.contentAudit.quoteSupports
                    ? ` → ${session.contentAudit.quoteSupports}`
                    : ""
                }`,
              ]
            : []),
          ...(session.contentAudit.missingEvidence.length > 0
            ? [
                `- **缺失证据提示**：${session.contentAudit.missingEvidence.join("；")}`,
              ]
            : []),
          ``,
        ]
      : []),
    ...(session?.turnAudits && session.turnAudits.length > 0
      ? [
          `## 逐轮问答独立评分明细（共 ${session.turnAudits.length} 轮）`,
          ...session.turnAudits.flatMap((turn) => [
            `### 第 ${turn.turnIndex} 轮 · ${turn.score} 分（${turn.evidenceTierLabel}）`,
            `- **考官题目**：${turn.questionText}`,
            `- **候选人原话**：「${turn.answerText}」`,
            `- **三维拆解**：契合 ${turn.relevanceScore} · 论证 ${turn.argumentScore} · 证据 ${turn.evidenceScore}`,
            ...(turn.quoteSupports ? [`- **依据说明**：${turn.quoteSupports}`] : []),
            ...(turn.missingEvidence.length > 0
              ? [`- **补强建议**：${turn.missingEvidence.join("；")}`]
              : []),
            ...(turn.followUpQuestion
              ? [`- **本轮触发追问**：${turn.followUpQuestion}`]
              : []),
            ``,
          ]),
        ]
      : []),
    `## 五维能力评估`,
    ...radarData.map((item) => {
      const isEyeDim = item.dimension === "眼神稳定";
      const isSpeechDim = item.dimension === "语速节奏";
      const unmeasured =
        isAutoDemo ||
        (isEyeDim && meta && !meta.eyeMeasured) ||
        (isSpeechDim && meta && !meta.speechMeasured);
      return `- **${item.dimension}**：${
        unmeasured ? "未测" : `${item.score} 分`
      }（参考基准 ${item.benchmark} 分）`;
    }),
    ``,
    ...(session?.fullTranscript && !isAutoDemo
      ? [`## 本场真实作答转写摘录`, ``, session.fullTranscript, ``]
      : []),
    ...(anomalies.length > 0
      ? [
          `## 关键时间点诊断与高分重构示范`,
          ...anomalies.flatMap((a) => [
            `### [${a.timeLabel}] ${a.shortTitle}（${a.category}）`,
            `- **原话摘录**：${a.originalSnippet}`,
            `- **端侧姿态与语音诊断**：眼神 ${a.edgeDiagnosis.eyeContact}；语速 ${a.edgeDiagnosis.speechRate}；${a.edgeDiagnosis.postureNote}`,
            `- **高分重构示范**：${a.highScoreRewrite}`,
            ``,
          ]),
        ]
      : []),
  ];

  return lines.join("\n");
}

export const DEMO_REPLAY_HISTORY: ReplaySessionRecord[] = [
  {
    id: "demo-session-02",
    createdAt: "示例 · 第 2 场",
    mode: "interview",
    isLiveRecord: false,
    workId: "work-live-resume",
    workTitle: "陈思远 · 当前 A4 简历",
    workCategory: "resume",
    summary: REPLAY_SUMMARY,
    radarData: REPLAY_RADAR_DATA,
    timelineSamples: TIMELINE_SAMPLES,
    anomalies: TIMELINE_ANOMALIES,
    fullTranscript:
      "在断网并发编辑同一位置时，Yjs 会为每个字符操作分配全局唯一的（ClientID, Clock）二元组。重新上线交换状态向量后，双端按确定性全序规则排序合并，从而保证最终一致性且无需中心锁。",
  },
  {
    id: "demo-session-01",
    createdAt: "示例 · 第 1 场",
    mode: "interview",
    isLiveRecord: false,
    workId: "work-live-resume",
    workTitle: "陈思远 · 当前 A4 简历",
    workCategory: "resume",
    summary: {
      overallScore: 76.4,
      rankPercentile: "超越 64% 同岗位候选人",
      sessionTitle: "前端开发暑期实习 · 首次摸底演练 #01",
      durationLabel: "03:48",
      avgEyeContact: 74.2,
      avgWpm: 224,
      totalFillers: 13,
      edgeFramesUploaded: 0,
    },
    radarData: [
      { dimension: "逻辑结构", score: 75, benchmark: 82 },
      { dimension: "眼神稳定", score: 74, benchmark: 80 },
      { dimension: "语速节奏", score: 71, benchmark: 84 },
      { dimension: "简历契合", score: 86, benchmark: 79 },
      { dimension: "抗压表现", score: 76, benchmark: 76 },
    ],
    timelineSamples: TIMELINE_SAMPLES.map((s) => ({
      ...s,
      eyeStability: Math.max(48, s.eyeStability - 12),
      wpm: s.wpm + 22,
    })),
    anomalies: TIMELINE_ANOMALIES.slice(0, 2),
    fullTranscript:
      "然后就是那个 Yjs 底层其实是 CRDT 嘛，就是两个人在断网的时候改同一行，它那个客户端 ID 会比较大小，然后就合并掉了，反正不会冲突……",
  },
  {
    id: "demo-session-ppt",
    createdAt: "示例 · 答辩彩排",
    mode: "defense",
    isLiveRecord: false,
    workId: "work-live-ppt",
    workTitle: "传智杯国赛路演答辩 PPT",
    workCategory: "ppt",
    summary: {
      overallScore: 84.8,
      rankPercentile: "超越 83% 同赛道答辩队伍",
      sessionTitle: "传智杯国赛路演 · 5 分钟控时彩排",
      durationLabel: "04:52",
      avgEyeContact: 85.6,
      avgWpm: 188,
      totalFillers: 5,
      edgeFramesUploaded: 0,
    },
    radarData: [
      { dimension: "逻辑结构", score: 88, benchmark: 82 },
      { dimension: "眼神稳定", score: 85, benchmark: 80 },
      { dimension: "语速节奏", score: 86, benchmark: 84 },
      { dimension: "简历契合", score: 84, benchmark: 79 },
      { dimension: "抗压表现", score: 81, benchmark: 76 },
    ],
    timelineSamples: TIMELINE_SAMPLES,
    anomalies: TIMELINE_ANOMALIES.slice(1, 3),
    fullTranscript:
      "各位评委老师好，我们的作品 FlowStage 聚焦大学生求职与答辩演练场景，通过端侧零视频帧上传架构与防穿帮追问闭环解决备战痛点。",
    slideTimings: [
      { page: 1, title: "封面与背景痛点", actualSec: 52, budgetSec: 45 },
      { page: 2, title: "端侧隐私架构与技术路线", actualSec: 78, budgetSec: 65 },
      { page: 3, title: "核心功能闭环演示", actualSec: 68, budgetSec: 70 },
      { page: 4, title: "实测数据与推广价值", actualSec: 44, budgetSec: 50 },
    ],
  },
];
