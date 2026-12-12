export type QuestionSourceType =
  | "verified_public"
  | "original_mock"
  | "user_generated";

export interface QuestionFollowUpTrigger {
  pattern: string;
  probe: string;
}

export interface StudioQuestion {
  id: string;
  sourceRef: string;
  tag: string;
  title: string;
  question: string;
  coachKeywords: {
    keyword: string;
    detail: string;
  }[];
  targetDurationSec: number;
  track?: string;
  sourceType?: QuestionSourceType;
  audience?: string;
  assessmentFocus?: string;
  observableRubric?: string[];
  followUpTriggers?: QuestionFollowUpTrigger[];
}

export interface DefenseSlide {
  id: string;
  pageNumber: number;
  title: string;
  subtitle: string;
  budgetSeconds: number;
  keyPoints: string[];
  judgeFocus: string;
  metricBadge: string;
}

export const STUDIO_QUESTIONS: StudioQuestion[] = [
  {
    id: "q-crdt-conflict",
    sourceRef: "源自简历第 1 段 · CloudDoc 协同工作台",
    tag: "防穿帮深度追问",
    title: "CRDT 断网并发合并与延迟压测口径",
    question:
      "你在简历中写到基于 Yjs 实现 20 人同屏编辑、同步延迟稳定在 65ms 以内。如果两位同学断网后修改了同一行代码，重新上线时如何保证顺序一致？65ms 具体是怎么测量出来的？",
    coachKeywords: [
      {
        keyword: "Lamport 时钟 + ClientID 决胜",
        detail: "说明 Yjs 通过逻辑时钟与唯一客户端 ID 对并发插入建立全序关系，消除冲突",
      },
      {
        keyword: "状态向量（State Vector）增量补齐",
        detail: "重连时仅交换缺失的版本区间而非全量文档，降低瞬时带宽峰值",
      },
      {
        keyword: "端到端 RTT/2 压测口径",
        detail: "坦诚交代 20 并发是在局域网 Node 服务下用脚本打点时间戳测得的 P95 均值",
      },
    ],
    targetDurationSec: 90,
  },
  {
    id: "q-virtual-scroll",
    sourceRef: "源自简历第 1 段 · 长文档虚拟列表",
    tag: "渲染原理追问",
    title: "动态高度虚拟滚动的锚点防抖动机制",
    question:
      "在万字长文档的动态高度虚拟列表中，用户快速拖动滚动条跨过大量未渲染块时，如何避免位置跳动和白屏闪烁？",
    coachKeywords: [
      {
        keyword: "预估高度表 + 二分查找定位",
        detail: "维护前缀和数组快速定位视口起始块索引，时间复杂度降至 O(log N)",
      },
      {
        keyword: "ResizeObserver 差值回补",
        detail: "节点真实渲染后比对预估高度差值，动态修正 scrollTop 防止视口跳动",
      },
      {
        keyword: "Overscan 缓冲区",
        detail: "在可视区域上下额外保留 5-8 个节点，吸收极速滚动时的帧间渲染延迟",
      },
    ],
    targetDurationSec: 75,
  },
  {
    id: "q-beacon-limit",
    sourceRef: "源自简历第 2 段 · PulseSight 监控 SDK",
    tag: "边界场景压测",
    title: "页面卸载阶段 sendBeacon 载荷超限兜底",
    question:
      "你用 sendBeacon 把卸载日志丢包率降到了 1.2%。如果崩溃瞬间产生超过 64KB 的批量堆栈，或者在移动端 Safari 切换后台时，你的 SDK 如何兜底？",
    coachKeywords: [
      {
        keyword: "visibilitychange 优先于 unload",
        detail: "移动端与现代浏览器不保证 unload 触发，优先在 hidden 状态立即刷盘上报",
      },
      {
        keyword: "48KB 安全阈值切片",
        detail: "队列聚合时按 48KB 切分批次，留出 Header 冗余避免触发浏览器静默丢弃",
      },
      {
        keyword: "fetch keepalive + 本地暂存",
        detail: "单次失败写入 localStorage，下次启动空闲期通过 requestIdleCallback 补发",
      },
    ],
    targetDurationSec: 80,
  },
];

export const DEFENSE_SLIDES: DefenseSlide[] = [
  {
    id: "slide-1",
    pageNumber: 1,
    title: "项目背景与大学生求职演练痛点",
    subtitle: "FlowStage · 端侧隐私优先的 AI 职业赋能工作台",
    budgetSeconds: 45,
    keyPoints: [
      "简历过度包装导致一面即穿帮，缺乏“改写-押题”闭环",
      "传统视频模拟面试需上传原始画面，大学生隐私顾虑强",
      "缺乏多模态量化复盘，难以定位眼神飘忽与口头禅节点",
    ],
    judgeFocus: "评委关注：痛点是否来自真实调研，切入点是否差异化",
    metricBadge: "开场控时 45s",
  },
  {
    id: "slide-2",
    pageNumber: 2,
    title: "端侧零视频上传架构与遥测流水线",
    subtitle: "MediaPipe WASM 本地特征提取 + 脱敏数值 JSON 上云",
    budgetSeconds: 60,
    keyPoints: [
      "468 维面部网格与虹膜追踪 100% 运行在本地浏览器沙箱",
      "仅提取标量指标（眼神接触率、语速 WPM、停顿时长）",
      "相比视频流上传节省 99.4% 上行带宽，推理延迟 < 18ms",
    ],
    judgeFocus: "评委关注：端侧性能瓶颈与隐私保护的技术证明",
    metricBadge: "技术亮点 60s",
  },
  {
    id: "slide-3",
    pageNumber: 3,
    title: "Git Diff 防穿帮精修与多轨复盘闭环",
    subtitle: "三档力度可控改写 + 实时卡壳提词 + 帧级时间轴诊断",
    budgetSeconds: 55,
    keyPoints: [
      "简历每采纳一条强化描述，自动同步绑定防穿帮压测题",
      "演练卡壳超 5 秒触发柔和关键词提示，不打断心流节奏",
      "复盘中心实现音频波形、眼神曲线与高分示范三轨对齐",
    ],
    judgeFocus: "评委关注：产品闭环完整度与实际落地转化效果",
    metricBadge: "演示收口 55s",
  },
];

export const EDGE_PRIVACY_PAYLOAD_SAMPLE = `{
  "session_id": "fs_20261126_9a4f",
  "privacy_mode": "EDGE_ONLY_ZERO_FRAME_UPLOAD",
  "video_frames_uploaded": 0,
  "audio_raw_bytes_uploaded": 0,
  "telemetry_tick_ms": 250,
  "metrics": {
    "eye_contact_ratio": 0.914,
    "head_yaw_deg": -2.3,
    "speech_rate_wpm": 186,
    "filler_word_delta": 0,
    "pause_duration_ms": 420
  }
}`;
