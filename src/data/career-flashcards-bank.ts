import { matchCareerRoleFamily } from "@/lib/career-role-matcher";

export interface FlashcardItem {
  id: string;
  track: string;
  question: string;
  keyPoints: string[];
  trapTip: string;
  isAiGenerated?: boolean;
}

type RoleDomain = "java-backend" | "frontend" | "ai-algo" | "qa-python" | "product" | "general";

const DOMAIN_BANKS: Record<RoleDomain, FlashcardItem[]> = {
  "java-backend": [
    {
      id: "java-1",
      track: "Java 核心",
      question: "ConcurrentHashMap 在 JDK 1.8 中如何实现高并发线程安全？为什么放弃分段锁？",
      keyPoints: [
        "底层采用 Node 数组 + 链表 + 红黑树（阈值 8 且数组长度 ≥ 64 树化），读写并发粒度细化到单个桶节点",
        "插入空桶使用 CAS 无锁写入，发生哈希冲突时仅对头节点加 synchronized 锁，大幅降低内存与锁竞争开销",
        "扩容时支持多线程协同迁移（ForwardingNode 标记），size() 采用类似 LongAdder 的分段计数思想",
      ],
      trapTip: "面试官常顺势追问 synchronized 锁升级过程（无锁→偏向→轻量→重量）及 HashMap 并发死循环问题。",
    },
    {
      id: "java-2",
      track: "MySQL 底层",
      question: "MySQL InnoDB 的 MVCC 如何实现可重复读？幻读在什么情况下仍会发生？",
      keyPoints: [
        "通过隐藏列 trx_id、roll_pointer 构建 Undo Log 版本链，结合事务启动时生成的 ReadView 实现快照读不加锁",
        "可重复读（RR）下仅在首次快照读生成一次 ReadView，从而保证同事务内多次普通 SELECT 结果一致",
        "当前读（SELECT ... FOR UPDATE / UPDATE）会读最新已提交记录，需配合临键锁（Next-Key Lock）防止幻读",
      ],
      trapTip: "不要只背定义，要能分清「快照读」与「当前读」混用时产生幻读的具体场景。",
    },
    {
      id: "java-3",
      track: "缓存与高并发",
      question: "高并发场景下 Redis 缓存击穿、穿透、雪崩怎么排查？缓存与 DB 双写一致如何兜底？",
      keyPoints: [
        "穿透用布隆过滤器 + 短 TTL 空值；击穿用互斥锁重建或逻辑过期异步刷新；雪崩给 TTL 加随机抖动 + 多级缓存",
        "常规读写优先采用 Cache Aside（先更新 DB，再删缓存），结合延迟双删或重试队列降低极端并发脏读概率",
        "强一致或高吞吐场景可订阅 MySQL Binlog（Canal）异步淘汰缓存，并配合熔断降级保护数据库",
      ],
      trapTip: "务必说明为什么是「先更新 DB 再删缓存」而不是「更新缓存」，以及删除失败怎么补偿。",
    },
    {
      id: "java-4",
      track: "JVM 与 Spring",
      question: "线上服务突发 Full GC 频繁或 CPU 飙高，你的标准排查定位链路是什么？",
      keyPoints: [
        "CPU 飙高：top -Hp 定位高耗线程 → printf '%x' 转十六进制 → jstack 抓取线程栈排查死循环/锁竞争",
        "内存/GC 异常：jstat -gcutil 看老年代与 FGC 频率 → jmap dump 堆快照 → MAT/Arthas 定位大对象与内存泄漏根因",
        "结合 Spring 事务/线程池排查连接池未释放、无界队列堆积或大查询一次性加载过多对象",
      ],
      trapTip: "结合 Arthas（trace / watch / dashboard）实战排查命令回答，会非常有工程资深感。",
    },
  ],
  frontend: [
    {
      id: "fe-1",
      track: "框架原理",
      question: "React Fiber 架构是如何解决长任务阻塞主线程卡顿问题的？",
      keyPoints: [
        "将同步递归 Diff 改为链表结构的增量可中断遍历（child / sibling / return 指针），随时暂停与恢复",
        "通过 Scheduler 优先级车道（Lane）在浏览器空闲时间片执行，用户输入等高优交互可打断低优渲染",
        "双缓冲树（current / workInProgress）确保 commit 阶段一次性切换，避免页面出现撕裂或半成品 UI",
      ],
      trapTip: "别只背概念，顺手结合自己项目里的长列表虚拟滚动或大表单卡顿优化案例佐证。",
    },
    {
      id: "fe-2",
      track: "性能优化",
      question: "首屏性能优化（LCP / INP）从输入 URL 到渲染完成有哪些可量化抓手？",
      keyPoints: [
        "网络层：preconnect 预连接、关键资源 preload、CDN 边缘缓存、HTTP/2 多路复用与 Brotli 压缩",
        "构建层：路由级懒加载、Tree-shaking、拆包剔除首屏非必要重型依赖",
        "渲染层：SSR/流式渲染、骨架屏防 CLS 布局偏移、图片 WebP/AVIF 与 fetchpriority='high'",
      ],
      trapTip: "面试官最爱追问优化前后的真实 Chrome Performance / Lighthouse 数值口径对比。",
    },
    {
      id: "fe-3",
      track: "浏览器机制",
      question: "浏览器事件循环（Event Loop）中微任务、宏任务与页面重绘渲染的执行顺序是怎样的？",
      keyPoints: [
        "每轮先执行一个宏任务（如 script / setTimeout），随后清空当前全部微任务队列（Promise.then / queueMicrotask）",
        "微任务清空后，浏览器按 60Hz/120Hz 节拍决定是否触发 requestAnimationFrame、Layout、Paint 与合成",
        "若微任务递归不断产生新微任务，会饿死渲染线程导致页面假死",
      ],
      trapTip: "建议能随手画出 Promise + setTimeout + async/await 混合输出顺序题的推导过程。",
    },
    {
      id: "fe-4",
      track: "工程与网络",
      question: "HTTP 强缓存与协商缓存如何协同工作？SPA 单页应用发版如何避免旧缓存白屏？",
      keyPoints: [
        "强缓存通过 Cache-Control: max-age 命中本地不发请求；过期后带 If-None-Match (ETag) 走协商缓存返回 304",
        "静态 JS/CSS 文件名带内容 Hash 配置长期强缓存（immutable），入口 index.html 必须配置 no-cache",
        "监听动态 import 分片加载失败（ChunkLoadError）并提示或自动刷新，防止发版瞬间旧路由白屏",
      ],
      trapTip: "从真实发版白屏事故切入讲缓存策略，比背诵请求头字段得分高得多。",
    },
  ],
  "ai-algo": [
    {
      id: "ai-1",
      track: "大模型 RAG",
      question: "大模型 RAG 系统检索不准、产生幻觉时，工程上怎么分阶段调优？",
      keyPoints: [
        "文档与召回层：语义分块 + 混合检索（BM25 关键词 + 稠密向量）+ Cross-Encoder Rerank 重排",
        "Query 与生成层：多轮改写/HyDE 扩展，Prompt 强约束「仅基于引用片段作答并标注出处」，无依据时拒答",
        "评测闭环：构建 Recall@K、Context Precision 与 Faithfulness 自动化评测集，量化每次调优收益",
      ],
      trapTip: "结合你实际做过的 Agent/RAG 项目说明召回准确率与端到端耗时之间的权衡。",
    },
    {
      id: "ai-2",
      track: "Transformer",
      question: "大模型推理为什么需要 KV Cache？长上下文场景下显存瓶颈怎么优化？",
      keyPoints: [
        "自回归解码每生成一个新 Token 都要对历史 Token 计算注意力，缓存历史 Key/Value 可避免重复矩阵乘法",
        "KV Cache 随序列长度与 Batch Size 线性增长，成为长文本推理显存与带宽核心瓶颈",
        "优化手段：PagedAttention 分页管理防碎片、GQA/MQA 共享 KV 头、KV 量化（INT8/FP8）与前缀缓存复用",
      ],
      trapTip: "面试官常追问 Prefill（计算密集）与 Decode（访存密集）两阶段的吞吐差异。",
    },
    {
      id: "ai-3",
      track: "Agent 架构",
      question: "构建生产级 AI Agent 时，如何解决工具调用幻觉、死循环与输出不稳定问题？",
      keyPoints: [
        "约束结构化输出：采用 Function Calling / JSON Schema 强校验，失败自动携带错误栈重试（上限 2~3 次）",
        "流程护栏：设置最大步数熔断、工具权限分级审批、关键状态持久化与确定性状态机编排",
        "可观测与评测：记录每步 Prompt/工具入参耗时与轨迹回放，基于真实坏例持续沉淀回归测试集",
      ],
      trapTip: "强调「确定性代码兜底 + 模型弹性决策」的混合架构，最受大厂 AI 应用团队青睐。",
    },
    {
      id: "ai-4",
      track: "微调与工程",
      question: "面对垂直业务需求，什么时候选 Prompt 工程、RAG，什么时候才应该做 LoRA 微调？",
      keyPoints: [
        "知识实时更新/需要可溯源引用 → 优先 RAG；通用推理与格式对齐 → 优先 System Prompt + Few-shot",
        "固定领域风格、极低延迟小模型替代、或复杂结构化指令遵循不足时 → 再考虑 SFT / LoRA 微调",
        "微调前必须先建设高质量去重数据配比与离线基线评测，防止灾难性遗忘",
      ],
      trapTip: "忌讳一上来就说「我微调了一个模型」，要展示成本意识与 ROI 判断。",
    },
  ],
  "qa-python": [
    {
      id: "qa-1",
      track: "Python 核心",
      question: "Python 的 GIL 全局解释器锁对并发有什么影响？IO 密集与 CPU 密集场景各怎么选？",
      keyPoints: [
        "CPython 中 GIL 保证同一时刻只有一个线程执行字节码，导致多线程无法利用多核做 CPU 密集计算",
        "IO 密集型（网络请求/文件读写）会释放 GIL，优先使用 asyncio 协程或线程池提升吞吐",
        "CPU 密集型采用 multiprocessing 多进程、C/C++ 扩展或 NumPy/PyTorch 底层释放 GIL 计算",
      ],
      trapTip: "补充说明 Python 3.13+ Free-threaded 实验特性会是一个不错的加分细节。",
    },
    {
      id: "qa-2",
      track: "质量保障",
      question: "如何为一个高并发核心交易/支付接口设计完整的测试与稳定性保障方案？",
      keyPoints: [
        "功能与边界：等价类/边界值、幂等重复提交、超时弱网、余额并发扣减与状态机非法流转",
        "性能与容灾：阶梯压测确定拐点 QPS 与 P99，验证限流熔断、依赖降级及主从切换恢复能力",
        "自动化闭环：CI 门禁集成接口契约测试与核心链路巡检，配合灰度放量与实时指标告警",
      ],
      trapTip: "测开面试重在展现「防线上故障」的系统化思维，而不只是写点点点用例。",
    },
    {
      id: "qa-3",
      track: "数据库与排查",
      question: "一条线上 SQL 突然变慢，怎么利用 EXPLAIN 和日志快速定位并优化？",
      keyPoints: [
        "查看慢查询日志定位高频高耗 SQL，用 EXPLAIN 重点看 type（是否全表 ALL）、key、rows 与 Extra",
        "排查索引失效常见诱因：隐式类型转换、最左前缀破坏、索引列套函数计算或回表代价过大",
        "结合覆盖索引、深分页游标改造、拆解大事务与读写分离，上线前在影子库压测验证",
      ],
      trapTip: "记住 EXPLAIN 里 Using filesort 和 Using temporary 往往是重点优化信号。",
    },
    {
      id: "qa-4",
      track: "容器与网络",
      question: "TCP 三次握手与四次挥手分别为什么不能少？线上出现大量 TIME_WAIT 怎么处理？",
      keyPoints: [
        "三次握手确保双方收发能力正常并同步初始序列号，防止已失效的历史连接请求突然到达造成资源浪费",
        "四次挥手因 TCP 全双工通信，服务端收到 FIN 后可能还有数据未发完，需先 ACK 再择机发 FIN",
        "大量 TIME_WAIT 多由短连接高频主动断开引起，优先改为长连接/连接池复用，配合合理内核参数调优",
      ],
      trapTip: "用「连接池复用」等业务层方案优先于盲目修改内核参数，更贴合工程实践。",
    },
  ],
  product: [
    {
      id: "pm-1",
      track: "需求与优先级",
      question: "业务方、老板和用户同时提出多个紧急需求，研发资源有限时你怎么排优先级？",
      keyPoints: [
        "回归当前季度北极星指标，使用 RICE / 价值-成本矩阵量化每个需求的预期收益、覆盖面与研发人日",
        "拆解需求真伪与 MVP 最小闭环，把可配置的低成本验证方案前置，避免一上来做重开发",
        "透明同步排期取舍依据，给出明确的非本期需求时间线，推动多方达成共识",
      ],
      trapTip: "最忌讳只答「谁官大听谁的」或空喊公式，要结合真实推进取舍案例。",
    },
    {
      id: "pm-2",
      track: "数据分析",
      question: "如果产品核心日活（DAU）或次日留存突然下跌 15%，你的标准异动排查思路是什么？",
      keyPoints: [
        "先排数据口径与埋点上报故障，再排除节假日、竞品大促、渠道停投等外部周期因素",
        "按维度下钻拆解：新老用户、端版本（iOS/Android/Web）、获客渠道与核心漏斗各环节转化率",
        "结合用户反馈与版本变更记录锁定根因，输出止损方案并复盘补齐监控预警",
      ],
      trapTip: "按「数据真实性 → 外部环境 → 内部维度拆解 → 漏斗定位」的顺序说最有条理。",
    },
    {
      id: "pm-3",
      track: "产品设计",
      question: "你平时最喜欢哪款 AI 或互联网产品？如果让你主导下一个大版本，你会怎么迭代？",
      keyPoints: [
        "先清晰定义目标人群与核心高频场景，拆解当前版本真正跑通的价值闭环与商业模式",
        "指出一个真实存在的体验断点或留存天花板（而非泛泛吐槽 UI），提出可验证的迭代方案",
        "给出上线后的核心观测指标（成功指标 + 护栏指标），避免为了做功能而做功能",
      ],
      trapTip: "切忌只夸优点或提天马行空的大改造，要展现克制、聚焦与数据验证意识。",
    },
    {
      id: "pm-4",
      track: "AI 产品落地",
      question: "设计 AI 类功能时，如何平衡大模型输出的不确定性与用户对稳定体验的预期？",
      keyPoints: [
        "通过场景约束降低自由度（结构化表单引导、预设模板、实时预览），把不确定性收敛在可控边界内",
        "提供清晰的过程反馈（流式生成、状态提示）与低成本人工纠偏机制（一键重生/局部编辑）",
        "建立用户采纳率、修改率与负反馈率指标体系，持续驱动 Prompt 与工作流迭代",
      ],
      trapTip: "结合 FlowStage 或你简历中做过的 AI 工具产品讲，说服力瞬间拉满。",
    },
  ],
  general: [
    {
      id: "gen-1",
      track: "代表作复盘",
      question: "请拆解你最满意的一份代表作或项目：目标受众、核心制约条件、你的关键决策与最终产出指标是什么？",
      keyPoints: [
        "先交代任务边界与受众痛点，不要跳过背景直接展示结果",
        "说明至少一个「放弃了 A 方案而选择 B 方案」的真实权衡依据",
        "用可复核的结果指标或用户/甲方反馈收尾，并反思下一次如何改进",
      ],
      trapTip: "跨岗或专项岗位（如视觉设计、运营、市场、综合职能）切忌套用研发八股文，重在还原决策链路。",
    },
    {
      id: "gen-2",
      track: "跨团队协作",
      question: "当合作方（如研发、业务或甲方）对你的专业方案提出强烈异议且排期紧张时，你如何推进落地？",
      keyPoints: [
        "先对齐共同目标与硬性约束（工期、成本、体验底线），把立场分歧转为问题拆解",
        "给出分层落地方案（MVP 保核心体验 + 后续迭代），用样例或小范围验证替代争论",
        "事后沉淀协作规范或交接清单，减少下一轮重复返工",
      ],
      trapTip: "不要把合作方描绘成不讲理的角色，面试官想看的是你的专业说服力与落地韧性。",
    },
    {
      id: "gen-3",
      track: "需求与优先级",
      question: "同时接到三个紧急需求但资源只够完成一个半，你的排期评估标准与向上沟通方式是什么？",
      keyPoints: [
        "按业务影响面、截止时间刚性、依赖阻塞程度建立量化排序依据",
        "带着「推荐排序 + 风险提示 + 备选降级方案」向上对齐，而不是把选择题抛回给主管",
        "同步给被延后的需求方明确预期与阶段交付节点",
      ],
      trapTip: "避免只说「加班全做完」，面试官更看重取舍判断与风险透明化。",
    },
    {
      id: "gen-4",
      track: "岗位场景演练",
      question: "如果入职前 30 天让你独立接手一个陌生模块，你会如何快速摸底并在首月交付可见成果？",
      keyPoints: [
        "第 1 周：通读历史文档/案例、访谈关键干系人，梳理高频痛点清单",
        "第 2~3 周：挑一个高感知、低风险的切入点做快速交付，建立团队信任",
        "第 4 周：复盘首月交付数据与流程卡点，输出可复用的标准化模板或改进提案",
      ],
      trapTip: "结合目标岗位 JD 中的核心职责举 1 个具体落地动作，避免空泛表态。",
    },
  ],
};

function detectRoleDomain(
  roleText: string,
  jdText: string,
  resumeTargetRole?: string
): {
  domain: RoleDomain;
  label: string;
  reason: string;
} {
  // 统一复用 career-role-matcher 优先级：明确岗位标题 > 主要职责 > 通用行为与场景
  const unified = matchCareerRoleFamily({
    jobTitle: roleText,
    jdText,
    resumeTargetRole,
  });

  if (unified.family === "frontend") {
    return { domain: "frontend", label: "前端工程题组", reason: unified.reason };
  }
  if (unified.family === "ai") {
    return { domain: "ai-algo", label: "AI 算法题组", reason: unified.reason };
  }
  if (unified.family === "product") {
    return { domain: "product", label: "产品经理题组", reason: unified.reason };
  }

  // 仅当标题明确为后端/测开时启用对应专项闪卡；未知/设计/职能岗位一律走通用行为与岗位场景题组
  const titleOnly = `${roleText} ${resumeTargetRole || ""}`.toLowerCase();
  if (/(java|后端|服务端|golang|go开发|c\+\+开发|分布式开发|微服务开发)/.test(titleOnly)) {
    return {
      domain: "java-backend",
      label: "后端工程题组",
      reason: `按明确岗位标题「${roleText}」命中后端工程闪卡`,
    };
  }
  if (/(测试开发|测开|qa工程师|python开发|运维开发|devops|数据分析师|数据开发)/.test(titleOnly)) {
    return {
      domain: "qa-python",
      label: "Python 与测开题组",
      reason: `按明确岗位标题「${roleText}」命中 Python 与测开闪卡`,
    };
  }

  return {
    domain: "general",
    label: unified.label,
    reason: unified.reason,
  };
}

export function matchPresetFlashcards(params: {
  roleTitle?: string;
  company?: string;
  jdText?: string;
  resumeTargetRole?: string;
}): { domainLabel: string; matchReason: string; cards: FlashcardItem[] } {
  const roleName = params.roleTitle?.trim() || "目标岗位";
  const companyName = params.company?.trim() || "目标团队";
  const { domain, label, reason } = detectRoleDomain(
    roleName,
    params.jdText || "",
    params.resumeTargetRole
  );

  const technicalCards = DOMAIN_BANKS[domain];

  const behavioralCards: FlashcardItem[] = [
    {
      id: `star-1-${domain}`,
      track: "行为STAR",
      question: `请讲一个与「${roleName}」相关、你在项目中遇到最棘手瓶颈或团队分歧并成功推进落地的经历？`,
      keyPoints: [
        "Situation/Task：先客观交代业务死线与瓶颈基线，不贬低队友、不甩锅需求",
        "Action：用数据、压测或原型 Demo 替代口头争论，提出折中落地与兜底方案",
        "Result：给出可验证的量化成果，并沉淀为后续复用的工程/协作规范",
      ],
      trapTip: "大厂重点考察你的推动共识能力与情绪稳定，切忌把分歧讲成「别人太菜」。",
    },
    {
      id: `star-2-${domain}`,
      track: "岗位动机",
      question: `为什么选择应聘「${companyName} · ${roleName}」？你相比其他同届候选人的核心优势是什么？`,
      keyPoints: [
        `业务契合：点出${companyName}在核心业务或技术栈上的真实场景，证明提前做过深度功课`,
        "证据链对齐：直接挑简历里 1~2 个最硬核的项目量化指标，一对一映射该岗位 JD 痛点",
        "即战力收口：强调自驱快学能力、工程规范以及稳定的到岗/实习周期",
      ],
      trapTip: "不要泛泛说「平台大想来学习」，要站在「我能帮团队快速解决什么问题」的角度作答。",
    },
  ];

  return {
    domainLabel: label,
    matchReason: reason,
    cards: [...technicalCards, ...behavioralCards],
  };
}
