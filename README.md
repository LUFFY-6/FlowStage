# FlowStage · 心流演练场

> 面向高校学子六大发展赛道（**求职冲刺 / 竞赛答辩 / 保研推免 / 考研择校 / 考公考编 / 出国留学**）的全链路 AI 备战演练工作站 — 集「岗位与招录雷达 · 6 赛道实时资讯 · 高定简历 · 文档拆解引导 PPT · 端侧视觉演练 · 量化复盘 · AI 领航 Agent」于一体。
>
> **在线公网演示地址**：http://119.13.88.44（中国香港 BGP 免备案直连；评委账号登录 `/login` 后自动解锁服务端托管在线大模型专线，免填任何 API Key）

---

## 系统架构与底座复用设计

```mermaid
flowchart TB
  subgraph Tracks["六大高校发展赛道（上层场景复用）"]
    T1["求职冲刺 /career"]
    T2["竞赛答辩 /ppt"]
    T3["保研推免 /baoyan"]
    T4["考研择校 /kaoyan"]
    T5["考公考编 /kaogong"]
    T6["出国留学 /abroad"]
  end

  subgraph Core["共享 AI 演练与文档引擎底座"]
    C1["高定简历工坊 /resume\n（Word/PDF 导出 + 两阶段防穿帮核验）"]
    C2["蓝图 PPT 工坊 /ppt\n（107 套原生模板解析 + 防溢字质检）"]
    C3["端侧多模态舞台 /studio\n（MediaPipe 478 点人脸网格 + Web Audio 韵律）"]
    C4["多维量化复盘 /replay\n（赛道隔离档案 + 逐句润色对比）"]
    C5["AI 领航官 Ctrl+J\n（SSE 流式 + MCP JSON-RPC 2.0 + 双模 RAG）"]
  end

  subgraph Persist["隐私合规与双写持久化"]
    P1["PII 隐私脱敏\n（手机号/邮箱/身份证本地掩码）"]
    P2["浏览器端侧缓存\n（LocalStorage + IndexedDB）"]
    P3["轻量服务端持久化\n（/api/state-sync 原子落盘）"]
  end

  Tracks --> Core --> Persist
```

---

## 核心亮点

1. **三角色多 Agent 评委席 & 证据驱动防穿帮闭环（`/defense-lab`）**
   - 围绕「材料体检表（独立滚动 + 原文锚点定位）→ 三角色评委席（`证据核验官 / 深度追问官 / 主审统筹官`）→ 三联复盘」构建完整答辩防穿帮闭环。
   - 支持 **VLM 多模态实验图表 / 扫描件 OCR 与图文数值冲突检测**，自动抽取坐标轴与数值并入库 RAG 锚点。
   - 演练阶段端侧融合 **MediaPipe 478 点人脸网格视线追踪** + **Web Audio F0 基频语速韵律分析**，0 字节视频帧上传，并作为跨模态遥测实时注入评委席决策。
2. **全语料双模 RAG + 诚实消融基准（`npm run eval:rag`）**
   - 全量分批索引（解除 32-chunk 截断），结合 **查询改写（Query Rewrite）+ 稠密/稀疏并集 RRF 融合 + 二阶段 Rerank 重排**。
   - 80 题零数据泄露中文消融评测实测：`raw_bm25` Recall@5 `61.7%` → `rewrite_rrf_rerank` Recall@5 **`91.7%`**（同义改写 + 跨页提升 **+45.0 个百分点**，拒答忠诚度 **100%**，p95 延迟 `0.39ms`）。
3. **标准 MCP 协议全栈实现（`2024-11-05`）与外部数据源集成（`/api/mcp`）**
   - 完整实现 JSON-RPC 2.0 `tools`（13 个工具，含实时 GitHub 仓库声明核验与 OpenAlex 学术文献检索）、`resources`（4 个标准资源）与 `prompts`（3 个标准化模板），可通过 `npm run verify:mcp` 独立客户端复现验证。
4. **AI 领航官真流式 SSE + 双向安全护栏（`/api/agent-stream`）**
   - 真上游 `stream: true` 流式输出与思考过程折叠展示；内置 **共享映射表 PII 脱敏/还原**、**11 类直接/间接提示词注入防御** 与 **输出侧 XSS/合规审计**。
5. **六大高校发展赛道 + 蓝图 PPT / 高定简历文档引擎 + 教研 B2B 驾驶舱**
   - 覆盖求职 / 答辩 / 保研 / 考研 / 考公 / 留学六大场景；116 所 985/211 考研复试线库服务端化按需查询（单 chunk 体积较优化前降低 **73.4%**）；支持纯流式 `.docx` 与原生 `.pptx` 导出，并在 `/judge` 提供院系/教研室级 Cohort 能力热力图与学情看板。

---

## 核心引擎量化评测（一键可复现）

| 评测套件与命令 | 样本规模 | 实测核心指标 | 性能 / 延迟 |
| :--- | :--- | :--- | :--- |
| **RAG 诚实消融（`npm run eval:rag`）** | 80 题（20 精确 + 40 改写/跨页 + 20 拒答） | Recall@5 **91.7%**（较 BM25 +30.0pp），改写+跨页 **+45.0pp**，拒答 **100%** | p95 **0.39 ms** |
| **Agent 与工具调用（`npm run eval:agent`）** | 36 项多工具与边界用例 | 任务成功率 **100.0%**，Schema 校验 **100.0%**，未核验引用泄露 **0%** | p95 **5.39 ms** |
| **MCP 协议验真（`npm run verify:mcp`）** | 13 Tools + 4 Resources + 3 Prompts | JSON-RPC 2.0 握手、资源读取、工具调用全部通过 | 全项 PASS |
| **自动化单测（`npm test`）** | 4 个测试套件 · **43 项单元测试** | 算法、安全脱敏/防注入、评审隔离、PPT 自愈、实时资讯与 MCP 协议 **43/43 通过** | **~2.5 s** |
| **核心基准（`npm run bench`）** | 简历核验 + 考研 8,197 条官方复试线 | 虚构指标召回 **100.0%**；116 所 985/211 三年全覆盖 | **0.47 ms** |

---

## 技术栈

- **前端框架**：Next.js 15 (App Router) + React 19 + TypeScript 5
- **视觉与动效**：Tailwind CSS v4 + Framer Motion + WebGL2 自定义体积聚光灯着色器 + Recharts
- **AI 与端侧计算**：OpenAI 兼容流式 SSE + MCP JSON-RPC 2.0 + `@mediapipe/tasks-vision`（本地 WASM 离线推理）+ Web Audio DSP + Edge Neural TTS
- **文档引擎与持久化**：`docx` 纯流式 Word 生成 + `pptxgenjs` 原生 PPTX 生成 + IndexedDB + LocalStorage

---

## 快速启动指南

### 1. 环境要求
- Node.js `>= 18.18`（推荐 20 LTS）
- npm `>= 9`

### 2. 安装依赖与配置环境变量
```bash
npm install
cp .env.example .env.local
```
在 `.env.local` 中填入可选的 `FLOWSTAGE_LLM_API_KEY`（如不配置，也可在网站右上角「配置 AI」中随时填写，或直接体验内置端侧智能引擎）。

### 3. 启动开发或生产服务
```bash
# 开发模式
npm run dev

# 生产构建与启动
npm run build
npm run start

# 自动化测试、RAG 消融与 MCP 协议验真
npm test
npm run eval:rag
npm run eval:agent
npm run verify:mcp
```
访问 `http://localhost:3000` 即可体验（Windows 生产环境可直接双击 `start-flowstage.bat`，开发模式可双击 `start-flowstage-dev.bat`）。

---

## 评审专家快速体验与权限隔离说明

- 本系统采用 **HMAC-SHA256 签名 HttpOnly Cookie 会话** 与 **评委专属服务端托管密钥（`FLOWSTAGE_SERVER_KEY_SCOPE=reviewer_only`）**：
  - 评审专家前往 `/login` 登录评委专属账号后，全站所有在线大模型功能（多角色评委席、AI 领航、保研/考研/留学定位、PPT 与简历精修、VLM 图表提取）自动免填 Key 畅通运行，并在 `/judge` 拥有每位评委相互隔离的答辩/面试样例副本与院系学情驾驶舱。
  - 普通用户注册/登录使用独立账号空间，无法调用评审专线托管密钥，可在右上角「大模型接入」填入个人密钥或零成本使用本地端侧智能引擎。
- 可直接访问 `GET /api/mcp` 或向 `POST /api/mcp` 发送 JSON-RPC `initialize` / `tools/list` / `resources/list` / `prompts/list` 验证标准 MCP 协议全栈能力。
