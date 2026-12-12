"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  INITIAL_RESUME,
  SAMPLE_RESUME,
  SAMPLE_JD_TEXT,
  type ResumeProfile,
} from "@/data/mocks/resume-mock";
import type { ResumeSkin } from "@/data/mocks/templates-mock";
import {
  PRESET_PPT_TEMPLATES,
  sanitizePptDeck,
  type PptDeckTemplate,
} from "@/data/mocks/ppt-mock";
import {
  getDefaultPptDeckForTrack,
  getDefaultResumeForTrack,
  getDefaultTemplateIdForTrack,
  isSkeletonResume,
} from "@/data/track-default-assets";
import type { ReplaySessionRecord } from "@/data/mocks/replay-mock";
import type { PortfolioWork } from "@/types/portfolio";
import {
  SAMPLE_RAG_DOCUMENTS,
  type RagDocument,
} from "@/lib/algorithms/personal-rag-engine";
import {
  idbDeleteRagDoc,
  idbGetAllRagDocs,
  idbPutRagDoc,
} from "@/lib/storage/indexeddb-store";

export type BackdropStyle = "aurora" | "prism" | "silk";
export type AuthModalMode = "signin" | "otp" | "signup" | "forgot" | "wechat";
export type WorkflowTrack =
  | "career"
  | "defense"
  | "baoyan"
  | "kaoyan"
  | "kaogong"
  | "abroad";
export type UiFontScale = "normal" | "large" | "xlarge";

export interface WorkflowTrackMeta {
  id: WorkflowTrack;
  label: string;
  shortLabel: string;
  tagline: string;
  primaryHref: string;
}

export const WORKFLOW_TRACK_LIST: WorkflowTrackMeta[] = [
  {
    id: "career",
    label: "求职冲刺",
    shortLabel: "求职",
    tagline: "岗位雷达 · 简历对齐 · 模拟面试",
    primaryHref: "/career",
  },
  {
    id: "defense",
    label: "竞赛 / 毕业答辩",
    shortLabel: "答辩",
    tagline: "15页高定PPT · X光体检 · 控时路演",
    primaryHref: "/ppt",
  },
  {
    id: "baoyan",
    label: "保研推免",
    shortLabel: "保研",
    tagline: "985/211生源 · 简历差距 · 夏令营面",
    primaryHref: "/baoyan",
  },
  {
    id: "kaoyan",
    label: "考研择校与复试",
    shortLabel: "考研",
    tagline: "24-26官方线 · 估分对照 · 复试压测",
    primaryHref: "/kaoyan",
  },
  {
    id: "kaogong",
    label: "考公考编",
    shortLabel: "考公",
    tagline: "国省选调事业编 · 进面分 · 结构化面",
    primaryHref: "/kaogong",
  },
  {
    id: "abroad",
    label: "出国留学",
    shortLabel: "留学",
    tagline: "6大地区对比 · QS定校 · 英文面试",
    primaryHref: "/abroad",
  },
];

export const WORKFLOW_TRACK_MAP: Record<WorkflowTrack, WorkflowTrackMeta> =
  Object.fromEntries(
    WORKFLOW_TRACK_LIST.map((t) => [t.id, t])
  ) as Record<WorkflowTrack, WorkflowTrackMeta>;

export const UI_FONT_SCALE_PX: Record<UiFontScale, number> = {
  normal: 16,
  large: 18,
  xlarge: 20,
};

export interface SavedResumeItem {
  id: string;
  name: string;
  templateId?: string;
  templateTitle?: string;
  docxUrl?: string;
  pdfUrl?: string;
  updatedAt: string;
  profile: ResumeProfile;
}

export interface SavedPptItem {
  id: string;
  name: string;
  category: string;
  slideCount: number;
  updatedAt: string;
  deck: PptDeckTemplate;
}

export const BACKDROP_STYLE_LABELS: Record<BackdropStyle, string> = {
  silk: "银河深空星河",
  aurora: "经典暖曜原版",
  prism: "极简深空静谧",
};

const BACKDROP_ORDER: BackdropStyle[] = ["silk", "aurora", "prism"];

export interface UserAccount {
  id: string;
  name: string;
  identifier: string;
  role?: "user" | "reviewer";
  provider: "password" | "otp" | "github" | "google" | "microsoft" | "wechat" | "demo";
  createdAt: string;
}

export interface ActiveTargetJob {
  id?: string;
  title: string;
  company: string;
  salary?: string;
  source?: string;
}

export interface AiEngineConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface SavedAiProfile {
  id: string;
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  availableModels?: string[];
  updatedAt: string;
}

const DEFAULT_AI_CONFIG: AiEngineConfig = {
  apiKey: "",
  baseUrl: "https://api.deepseek.com/v1",
  model: "deepseek-chat",
};

function deriveAiProfileLabel(baseUrl: string, model: string): string {
  const lower = baseUrl.toLowerCase();
  if (lower.includes("deepseek")) return "DeepSeek";
  if (lower.includes("dashscope") || lower.includes("aliyuncs")) return "通义千问";
  if (lower.includes("siliconflow")) return "硅基流动";
  if (lower.includes("bigmodel")) return "智谱 GLM";
  if (lower.includes("moonshot")) return "Kimi";
  if (lower.includes("openai.com")) return "OpenAI";
  try {
    const host = new URL(baseUrl).hostname.replace(/^api\./, "");
    return host || model || "自定义接口";
  } catch {
    return model || "自定义接口";
  }
}

function hashLocalCredential(identifier: string, secret: string): string {
  const input = `flowstage-sandbox-v1::${identifier.trim().toLowerCase()}::${secret}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let r = 0; r < 64; r++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i) ^ (r * 31);
      h1 = Math.imul(h1 ^ ch, 0x01000193);
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    }
  }
  return `fs-digest-v1:${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

interface StoredUserRecord extends UserAccount {
  passwordHash: string;
}

// No hardcoded credentials in client source; reviewer & server accounts are verified exclusively on the server (/api/auth/login).
const DEFAULT_USERS_DB: StoredUserRecord[] = [];

const LEGACY_OWNER_KEY = "flowstage-legacy-owner-id-v1";

const STORAGE_KEYS = {
  resume: "flowstage-resume-v1",
  ppt: "flowstage-ppt-v1",
  skin: "flowstage-skin-v1",
  diffs: "flowstage-adopted-diffs-v1",
  jd: "flowstage-jd-text-v1",
  ai: "flowstage-ai-config-v1",
  replays: "flowstage-replay-history-v1",
  works: "flowstage-custom-works-v1",
  savedResumes: "flowstage-saved-resumes-v1",
  activeLibResume: "flowstage-active-lib-resume-v1",
  activeTemplateId: "flowstage-active-template-id-v1",
  activeTargetJob: "flowstage-active-target-job-v1",
};

export function getAccountScope(acct: UserAccount | null): string {
  if (!acct) return "guest";
  if (
    acct.provider === "demo" ||
    acct.id === "oauth-demo" ||
    acct.id === "usr-demo-01" ||
    acct.id === "usr-demo-02" ||
    acct.identifier.toLowerCase() === "demo@flowstage.ai"
  ) {
    return "demo";
  }
  return acct.id;
}

export function getScopedStorageKey(scope: string, suffix: string): string {
  return `fs-u:${scope}:${suffix}`;
}

function buildFreshAccountResume(acct: UserAccount | null): ResumeProfile {
  if (!acct) return INITIAL_RESUME;
  const isEmail = acct.identifier.includes("@");
  const isPhone = /^1\d{10}$/.test(acct.identifier.trim());
  return {
    ...INITIAL_RESUME,
    name: acct.name || "未命名候选人",
    email: isEmail ? acct.identifier : INITIAL_RESUME.email,
    phone: isPhone ? acct.identifier : INITIAL_RESUME.phone,
  };
}

function buildDemoSavedResumeItem(): SavedResumeItem {
  return {
    id: "reslib-demo-01",
    name: "陈思远 · 评审示范标准简历",
    templateId: "ocean-blue-banner",
    templateTitle: "深海蓝横幅",
    updatedAt: "演示预设",
    profile: SAMPLE_RESUME,
  };
}

const DEFAULT_SAMPLE_SCRIPT_WORK: PortfolioWork = {
  id: "work-sample-script",
  category: "script",
  title: "3 分钟自我介绍与核心项目路演稿",
  subtitle: "站内示例讲稿 · 约 380 字 · 适合脱稿提词演练",
  source: "workshop",
  fileFormat: "TEXT",
  updatedAt: "内置示例",
  extractedText:
    "各位面试官/评委老师好，我是陈思远，来自南京邮电大学计算机科学与技术专业。在过去两年里，我重点深耕前端工程化与实时协同应用方向。在最近的 CloudDoc 协同文档项目中，我主导基于 Yjs CRDT 与 WebSocket 搭建增量同步层，并通过动态高度虚拟滚动将万字文档首屏耗时从 1.8 秒优化至 420 毫秒。此外我也开源了零依赖监控 SDK PulseSight，保障页面卸载日志到达率达到 98.8%。今天希望能围绕工程深度与业务落地和各位做进一步交流。",
  highlights: [
    "开场 15 秒：姓名、学校专业与核心技术主线（前端工程化 + 实时协同）",
    "核心项目 1：CloudDoc 协同引擎与万字长文档虚拟滚动（1.8s -> 420ms）",
    "核心项目 2：PulseSight 轻量监控 SDK（sendBeacon 兜底到达率 98.8%）",
    "收口升华：表达对团队业务的浓厚兴趣与即战力优势",
  ],
};

interface FlowStageContextValue {
  workflowTrack: WorkflowTrack;
  setWorkflowTrack: (track: WorkflowTrack) => void;
  hasChosenTrack: boolean;
  resetTrackChoice: () => void;
  uiFontScale: UiFontScale;
  setUiFontScale: (scale: UiFontScale) => void;
  uiFontSizePx: number;
  setUiFontSizePx: (px: number) => void;
  activeTemplateId: string;
  setActiveTemplateId: (id: string) => void;
  savedResumes: SavedResumeItem[];
  activeLibraryResumeId: string | null;
  setActiveLibraryResume: (id: string) => void;
  updateSavedResumeInLibrary: (
    id: string,
    patch: Partial<Omit<SavedResumeItem, "id">>
  ) => void;
  saveResumeToLibrary: (
    item: Omit<SavedResumeItem, "id" | "updatedAt">
  ) => SavedResumeItem;
  loadResumeFromLibrary: (id: string) => void;
  renameResumeInLibrary: (id: string, newName: string) => void;
  deleteResumeFromLibrary: (id: string) => void;
  backdropStyle: BackdropStyle;
  cycleBackdropStyle: () => void;
  user: UserAccount | null;
  accountScope: string;
  authModalOpen: boolean;
  authMode: AuthModalMode;
  authRedirectTo: string | null;
  openAuthModal: (mode?: AuthModalMode, redirectTo?: string | null) => void;
  closeAuthModal: () => void;
  setAuthMode: (mode: AuthModalMode) => void;
  loginWithPassword: (
    identifier: string,
    password: string,
    remember: boolean
  ) => { ok: boolean; error?: string };
  loginWithOtp: (
    identifier: string,
    remember: boolean
  ) => { ok: boolean; user: UserAccount };
  registerAccount: (params: {
    name: string;
    identifier: string;
    password: string;
  }) => { ok: boolean; error?: string };
  resetPassword: (
    identifier: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  loginWithOAuth: (
    provider: "github" | "google" | "microsoft" | "wechat" | "demo"
  ) => UserAccount;
  applyServerAccount: (acct: {
    id: string;
    name: string;
    identifier: string;
    role: "user" | "reviewer";
  }) => void;
  logout: () => void;
  resume: ResumeProfile;
  setResume: React.Dispatch<React.SetStateAction<ResumeProfile>>;
  loadSampleResume: () => void;
  importBasicProfileFromTrack: (sourceTrack: WorkflowTrack) => boolean;
  jdText: string;
  setJdText: React.Dispatch<React.SetStateAction<string>>;
  activeTargetJob: ActiveTargetJob | null;
  setActiveTargetJob: (job: ActiveTargetJob | null) => void;
  pptDeck: PptDeckTemplate;
  setPptDeck: React.Dispatch<React.SetStateAction<PptDeckTemplate>>;
  savedPpts: SavedPptItem[];
  activeLibraryPptId: string | null;
  savePptToLibrary: (deck: PptDeckTemplate, customName?: string) => SavedPptItem;
  setActiveLibraryPpt: (id: string) => void;
  renamePptInLibrary: (id: string, newName: string) => void;
  duplicatePptInLibrary: (id: string) => SavedPptItem | null;
  deletePptFromLibrary: (id: string) => void;
  activeSkin: ResumeSkin;
  setActiveSkin: (skin: ResumeSkin) => void;
  adoptedDiffIds: string[];
  toggleAdoptDiff: (
    diffId: string,
    projectId?: string,
    newBullet?: string,
    bulletIndex?: number
  ) => void;
  aiConfig: AiEngineConfig;
  setAiConfig: React.Dispatch<React.SetStateAction<AiEngineConfig>>;
  /** True when the verified server session (e.g. reviewer account) has unlocked managed server-side LLM keys */
  serverAiReady: boolean;
  /** Default server-hosted model name exposed for display when serverAiReady is true */
  serverAiModel: string;
  /** True when either user's own API key is configured OR reviewer-managed server AI is unlocked */
  hasAiAccess: boolean;
  savedAiProfiles: SavedAiProfile[];
  saveAiProfile: (
    config: AiEngineConfig,
    options?: { label?: string; availableModels?: string[] }
  ) => SavedAiProfile;
  selectAiProfile: (id: string) => void;
  deleteAiProfile: (id: string) => void;
  isAiConfigOpen: boolean;
  setAiConfigOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  copilotOpen: boolean;
  setCopilotOpen: (open: boolean) => void;
  ragDocs: RagDocument[];
  addRagDoc: (doc: RagDocument) => void;
  removeRagDoc: (id: string) => void;
  loadSampleRagDocs: () => void;
  replayHistory: ReplaySessionRecord[];
  allReplaySessions: ReplaySessionRecord[];
  latestReplay: ReplaySessionRecord | null;
  saveReplaySession: (session: ReplaySessionRecord) => void;
  deleteReplaySession: (id: string) => void;
  clearReplayHistory: () => void;
  works: PortfolioWork[];
  selectedWorkId: string;
  setSelectedWorkId: (id: string) => void;
  addCustomWork: (work: PortfolioWork) => void;
  removeCustomWork: (id: string) => void;
  lastSavedAt: string | null;
  isPrivacyDrawerOpen: boolean;
  setPrivacyDrawerOpen: (open: boolean) => void;
  sampleToast: string | null;
  triggerToast: (message: string) => void;
}

const FlowStageContext = createContext<FlowStageContextValue | null>(null);

function readUsersDb(): StoredUserRecord[] {
  if (typeof window === "undefined") return DEFAULT_USERS_DB;
  try {
    const raw = window.localStorage.getItem("flowstage-users-db");
    if (!raw) {
      window.localStorage.setItem(
        "flowstage-users-db",
        JSON.stringify(DEFAULT_USERS_DB)
      );
      return DEFAULT_USERS_DB;
    }
    const parsed = JSON.parse(raw) as StoredUserRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_USERS_DB;
    // Upgrade legacy demo display name if still stored in local users db
    const migrated = parsed.map((u) =>
      u.id === "usr-demo-01" || u.id === "usr-demo-02"
        ? { ...u, name: "评审体验官" }
        : u
    );
    return migrated;
  } catch {
    return DEFAULT_USERS_DB;
  }
}

function writeUsersDb(records: StoredUserRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("flowstage-users-db", JSON.stringify(records));
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function formatNowTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function getTrackScopedKey(
  scope: string,
  track: WorkflowTrack,
  kind: "resume" | "templateId" | "ppt"
): string {
  return `fs-u:${scope}:track:${track}:${kind}`;
}

export function FlowStageProvider({ children }: { children: React.ReactNode }) {
  const [workflowTrack, setWorkflowTrackState] = useState<WorkflowTrack>("career");
  const workflowTrackRef = useRef<WorkflowTrack>("career");
  const resumeRef = useRef<ResumeProfile>(SAMPLE_RESUME);
  const activeTemplateIdRef = useRef<string>("classic-top::morandi-slate");
  const pptDeckRef = useRef<PptDeckTemplate>(PRESET_PPT_TEMPLATES[0]);
  const [hasChosenTrack, setHasChosenTrack] = useState<boolean>(false);
  const setWorkflowTrack = useCallback((track: WorkflowTrack) => {
    const prevTrack = workflowTrackRef.current;
    const scope = accountScopeRef.current;
    const isDemo = scope === "demo";

    if (typeof window !== "undefined" && prevTrack !== track) {
      // 1. Flush outgoing track's resume, templateId, and pptDeck into its isolated slot
      try {
        window.localStorage.setItem(
          getTrackScopedKey(scope, prevTrack, "resume"),
          JSON.stringify(resumeRef.current)
        );
        window.localStorage.setItem(
          getTrackScopedKey(scope, prevTrack, "templateId"),
          activeTemplateIdRef.current
        );
        window.localStorage.setItem(
          getTrackScopedKey(scope, prevTrack, "ppt"),
          JSON.stringify(pptDeckRef.current)
        );
      } catch {
        // ignore quota errors
      }

      // 2. Load incoming track's isolated resume, templateId, and pptDeck
      suppressSaveRef.current = true;
      skipNextLibSyncRef.current = true;
      skipNextPptLibSyncRef.current = true;

      const savedTrackResume = safeReadJson<ResumeProfile>(
        getTrackScopedKey(scope, track, "resume")
      );
      const legacyCareerResume =
        track === "career"
          ? safeReadJson<ResumeProfile>(getScopedStorageKey(scope, "resume"))
          : null;
      const nextResume =
        savedTrackResume &&
        savedTrackResume.education &&
        !isSkeletonResume(savedTrackResume)
          ? savedTrackResume
          : legacyCareerResume &&
            legacyCareerResume.education &&
            !isSkeletonResume(legacyCareerResume)
          ? legacyCareerResume
          : getDefaultResumeForTrack(track, isDemo);

      const savedTrackTpl = window.localStorage.getItem(
        getTrackScopedKey(scope, track, "templateId")
      );
      const nextTpl =
        savedTrackTpl && savedTrackTpl.trim()
          ? savedTrackTpl
          : getDefaultTemplateIdForTrack(track);

      const savedTrackPpt = safeReadJson<PptDeckTemplate>(
        getTrackScopedKey(scope, track, "ppt")
      );
      const legacyDefensePpt =
        track === "defense"
          ? safeReadJson<PptDeckTemplate>(getScopedStorageKey(scope, "ppt"))
          : null;
      const nextPpt = sanitizePptDeck(
        savedTrackPpt && savedTrackPpt.id && Array.isArray(savedTrackPpt.slides) && savedTrackPpt.slides.length > 0
          ? savedTrackPpt
          : legacyDefensePpt && legacyDefensePpt.id && Array.isArray(legacyDefensePpt.slides) && legacyDefensePpt.slides.length > 0
          ? legacyDefensePpt
          : getDefaultPptDeckForTrack(track)
      );

      resumeRef.current = nextResume;
      activeTemplateIdRef.current = nextTpl;
      pptDeckRef.current = nextPpt;
      setResume(nextResume);
      setActiveTemplateIdState(nextTpl);
      setPptDeck(nextPpt);
      setSelectedWorkId(
        track === "defense"
          ? "work-live-ppt"
          : track === "kaogong"
          ? "work-track-script-kaogong"
          : "work-live-resume"
      );

      window.setTimeout(() => {
        suppressSaveRef.current = false;
      }, 60);
    }

    workflowTrackRef.current = track;
    setWorkflowTrackState(track);
    setHasChosenTrack(true);
    try {
      window.localStorage.setItem("flowstage-workflow-track-v1", track);
      window.localStorage.setItem(
        getScopedStorageKey(accountScopeRef.current, "workflowTrack"),
        track
      );
      window.localStorage.setItem(
        getScopedStorageKey(accountScopeRef.current, "trackChosen"),
        "1"
      );
    } catch {
      // ignore
    }
  }, []);
  const resetTrackChoice = useCallback(() => {
    setHasChosenTrack(false);
    try {
      window.localStorage.removeItem(
        getScopedStorageKey(accountScopeRef.current, "trackChosen")
      );
    } catch {
      // ignore
    }
  }, []);
  const [uiFontScale, setUiFontScaleState] = useState<UiFontScale>("large");
  const [uiFontSizePx, setUiFontSizePxState] = useState<number>(18);
  const setUiFontSizePx = useCallback((rawPx: number) => {
    const clamped = Math.round(Math.min(22, Math.max(14, rawPx)) * 2) / 2;
    setUiFontSizePxState(clamped);
    const nearestScale: UiFontScale =
      clamped <= 16.5 ? "normal" : clamped <= 19 ? "large" : "xlarge";
    setUiFontScaleState(nearestScale);
    if (typeof document !== "undefined") {
      document.documentElement.style.fontSize = `${clamped}px`;
    }
    try {
      window.localStorage.setItem("flowstage-font-size-px-v2", String(clamped));
      window.localStorage.setItem("flowstage-font-scale-v1", nearestScale);
    } catch {
      // ignore
    }
  }, []);
  const setUiFontScale = useCallback(
    (scale: UiFontScale) => {
      setUiFontSizePx(UI_FONT_SCALE_PX[scale]);
    },
    [setUiFontSizePx]
  );
  const [activeTemplateId, setActiveTemplateIdState] =
    useState<string>("ocean-blue-banner");
  const [savedResumes, setSavedResumes] = useState<SavedResumeItem[]>([]);
  const [activeLibraryResumeId, setActiveLibraryResumeId] = useState<string | null>(
    null
  );
  const [backdropStyle, setBackdropStyle] = useState<BackdropStyle>("silk");
  const [commandOpen, setCommandOpenRaw] = useState(false);
  const setCommandOpen = useCallback((open: boolean) => {
    setCommandOpenRaw(open);
    if (open) {
      setAiConfigOpen(false);
      setCopilotOpen(false);
    }
  }, []);
  const [user, setUser] = useState<UserAccount | null>(null);
  const accountScope = useMemo(() => getAccountScope(user), [user]);
  const accountScopeRef = useRef<string>("guest");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>("signin");
  const [authRedirectTo, setAuthRedirectTo] = useState<string | null>(null);

  const [resume, setResume] = useState<ResumeProfile>(SAMPLE_RESUME);
  const [jdText, setJdText] = useState<string>(SAMPLE_JD_TEXT);
  const [activeTargetJob, setActiveTargetJobState] =
    useState<ActiveTargetJob | null>(null);

  const setActiveTemplateId = useCallback((id: string) => {
    activeTemplateIdRef.current = id;
    setActiveTemplateIdState(id);
    try {
      window.localStorage.setItem(
        getScopedStorageKey(accountScopeRef.current, "activeTemplateId"),
        id
      );
      window.localStorage.setItem(
        getTrackScopedKey(accountScopeRef.current, workflowTrackRef.current, "templateId"),
        id
      );
    } catch {
      // ignore
    }
  }, []);

  const setActiveTargetJob = useCallback((job: ActiveTargetJob | null) => {
    setActiveTargetJobState(job);
    try {
      const k = getScopedStorageKey(accountScopeRef.current, "activeTargetJob");
      if (job) {
        window.localStorage.setItem(k, JSON.stringify(job));
      } else {
        window.localStorage.removeItem(k);
      }
    } catch {
      // ignore
    }
  }, []);
  const [pptDeck, setPptDeck] = useState<PptDeckTemplate>(
    PRESET_PPT_TEMPLATES[0]
  );
  const [savedPpts, setSavedPpts] = useState<SavedPptItem[]>([]);
  const [activeLibraryPptId, setActiveLibraryPptId] = useState<string | null>(
    null
  );
  const savedPptsRef = useRef<SavedPptItem[]>([]);
  const skipNextPptLibSyncRef = useRef(false);

  useEffect(() => {
    savedPptsRef.current = savedPpts;
  }, [savedPpts]);
  const [activeSkin, setActiveSkin] = useState<ResumeSkin>("minimal-single");
  const [adoptedDiffIds, setAdoptedDiffIds] = useState<string[]>([]);
  const [aiConfig, setAiConfig] = useState<AiEngineConfig>(DEFAULT_AI_CONFIG);
  const [serverAiReady, setServerAiReady] = useState(false);
  const [serverAiModel, setServerAiModel] = useState("");
  const [serverAiChecked, setServerAiChecked] = useState(false);
  const [savedAiProfiles, setSavedAiProfiles] = useState<SavedAiProfile[]>([]);
  const [isAiConfigOpen, setAiConfigOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [ragDocs, setRagDocs] = useState<RagDocument[]>([]);
  const [replayHistory, setReplayHistory] = useState<ReplaySessionRecord[]>([]);
  const [customWorks, setCustomWorks] = useState<PortfolioWork[]>([]);
  const [selectedWorkId, setSelectedWorkId] = useState<string>("work-live-resume");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const [isPrivacyDrawerOpen, setPrivacyDrawerOpen] = useState(false);
  const [sampleToast, setSampleToast] = useState<string | null>(null);

  const hydratedRef = useRef(false);
  const suppressSaveRef = useRef(false);
  const savedResumesRef = useRef<SavedResumeItem[]>([]);
  const skipNextLibSyncRef = useRef(false);
  const serverStateVersionRef = useRef<number>(0);

  useEffect(() => {
    savedResumesRef.current = savedResumes;
  }, [savedResumes]);

  // Core per-account hydration routine: strictly isolates Demo / Personal / New / Guest workspaces
  const hydrateForAccount = useCallback((acct: UserAccount | null) => {
    if (typeof window === "undefined") return;
    const scope = getAccountScope(acct);
    accountScopeRef.current = scope;
    suppressSaveRef.current = true;
    skipNextLibSyncRef.current = true;

    const sk = (suffix: string) => getScopedStorageKey(scope, suffix);
    const isDemo = scope === "demo";
    const isGuest = scope === "guest";

    // One-time seamless migration of legacy unscoped data to the first real personal account
    let canReadLegacy = false;
    if (!isDemo && !isGuest) {
      const legacyOwner = window.localStorage.getItem(LEGACY_OWNER_KEY);
      const hasScopedResume = Boolean(window.localStorage.getItem(sk("resume")));
      const hasScopedLib = Boolean(window.localStorage.getItem(sk("savedResumes")));
      const hasLegacyData = Boolean(
        window.localStorage.getItem(STORAGE_KEYS.resume) ||
          window.localStorage.getItem(STORAGE_KEYS.savedResumes)
      );
      if (!hasScopedResume && !hasScopedLib && hasLegacyData && (!legacyOwner || legacyOwner === scope)) {
        canReadLegacy = true;
        try {
          window.localStorage.setItem(LEGACY_OWNER_KEY, scope);
        } catch {
          // ignore
        }
      }
    }

    const readJson = <T,>(suffix: string, legacyKey?: string): T | null => {
      const scoped = safeReadJson<T>(sk(suffix));
      if (scoped !== null) return scoped;
      if (canReadLegacy && legacyKey) {
        const legacy = safeReadJson<T>(legacyKey);
        if (legacy !== null) {
          try {
            window.localStorage.setItem(sk(suffix), JSON.stringify(legacy));
          } catch {
            // ignore
          }
          return legacy;
        }
      }
      return null;
    };

    const readStr = (suffix: string, legacyKey?: string): string | null => {
      const scoped = window.localStorage.getItem(sk(suffix));
      if (scoped !== null) return scoped;
      if (canReadLegacy && legacyKey) {
        const legacy = window.localStorage.getItem(legacyKey);
        if (legacy !== null) {
          try {
            window.localStorage.setItem(sk(suffix), legacy);
          } catch {
            // ignore
          }
          return legacy;
        }
      }
      return null;
    };

    // 1. Saved resumes library & active resume
    const savedLib = readJson<SavedResumeItem[]>(
      "savedResumes",
      STORAGE_KEYS.savedResumes
    );
    let hydratedFromActiveLib = false;

    if (Array.isArray(savedLib) && savedLib.length > 0) {
      setSavedResumes(savedLib);
      savedResumesRef.current = savedLib;
      const savedActiveLibId = readStr("activeLibResume", STORAGE_KEYS.activeLibResume);
      const activeItem =
        (savedActiveLibId
          ? savedLib.find((r) => r.id === savedActiveLibId)
          : null) ?? savedLib[0];
      if (activeItem) {
        setActiveLibraryResumeId(activeItem.id);
        try {
          window.localStorage.setItem(sk("activeLibResume"), activeItem.id);
        } catch {
          // ignore
        }
        if (activeItem.profile && Array.isArray(activeItem.profile.projects)) {
          setResume(activeItem.profile);
          hydratedFromActiveLib = true;
        }
        if (activeItem.templateId) {
          setActiveTemplateIdState(activeItem.templateId);
        } else {
          setActiveTemplateIdState(
            readStr("activeTemplateId", STORAGE_KEYS.activeTemplateId) ||
              "ocean-blue-banner"
          );
        }
      }
    } else if (isDemo) {
      // Seed clean virtual demo resume library for the Judge/Demo account
      const demoItem = buildDemoSavedResumeItem();
      const demoLib = [demoItem];
      setSavedResumes(demoLib);
      savedResumesRef.current = demoLib;
      setActiveLibraryResumeId(demoItem.id);
      setResume(SAMPLE_RESUME);
      setActiveTemplateIdState("ocean-blue-banner");
      hydratedFromActiveLib = true;
      try {
        window.localStorage.setItem(sk("savedResumes"), JSON.stringify(demoLib));
        window.localStorage.setItem(sk("activeLibResume"), demoItem.id);
        window.localStorage.setItem(sk("resume"), JSON.stringify(SAMPLE_RESUME));
      } catch {
        // ignore
      }
    } else {
      setSavedResumes([]);
      savedResumesRef.current = [];
      setActiveLibraryResumeId(null);
      setActiveTemplateIdState(
        readStr("activeTemplateId", STORAGE_KEYS.activeTemplateId) ||
          "ocean-blue-banner"
      );
    }

    if (!hydratedFromActiveLib) {
      const savedResume = readJson<ResumeProfile>("resume", STORAGE_KEYS.resume);
      if (savedResume && savedResume.name && Array.isArray(savedResume.projects)) {
        setResume(savedResume);
      } else {
        setResume(isDemo ? SAMPLE_RESUME : buildFreshAccountResume(acct));
      }
    }

    // 2. Saved PPTs Library & Active PPT Deck
    skipNextPptLibSyncRef.current = true;
    const savedPptLib = readJson<SavedPptItem[]>("savedPpts");
    let hydratedPptFromLib = false;
    if (Array.isArray(savedPptLib) && savedPptLib.length > 0) {
      const cleanLib = savedPptLib.map((item) => ({
        ...item,
        deck: item.deck ? sanitizePptDeck(item.deck) : item.deck,
      }));
      setSavedPpts(cleanLib);
      savedPptsRef.current = cleanLib;
      const savedActivePptId = readStr("activeLibPpt");
      const activePpt =
        (savedActivePptId
          ? cleanLib.find((p) => p.id === savedActivePptId)
          : null) ?? cleanLib[0];
      if (activePpt && activePpt.deck && Array.isArray(activePpt.deck.slides)) {
        setActiveLibraryPptId(activePpt.id);
        setPptDeck(sanitizePptDeck(activePpt.deck));
        hydratedPptFromLib = true;
      }
    } else {
      setSavedPpts([]);
      savedPptsRef.current = [];
      setActiveLibraryPptId(null);
    }

    if (!hydratedPptFromLib) {
      const savedPpt = readJson<PptDeckTemplate>("ppt", STORAGE_KEYS.ppt);
      if (
        savedPpt &&
        savedPpt.id &&
        Array.isArray(savedPpt.slides) &&
        savedPpt.slides.length > 0
      ) {
        setPptDeck(sanitizePptDeck(savedPpt));
      } else {
        setPptDeck(PRESET_PPT_TEMPLATES[0]);
      }
    }

    // 3. Skin & Diffs
    const savedSkin = readStr("skin", STORAGE_KEYS.skin);
    if (
      savedSkin === "minimal-single" ||
      savedSkin === "dense-two-col" ||
      savedSkin === "academic-clean"
    ) {
      setActiveSkin(savedSkin);
    } else {
      setActiveSkin("minimal-single");
    }

    const savedDiffs = readJson<string[]>("diffs", STORAGE_KEYS.diffs);
    setAdoptedDiffIds(Array.isArray(savedDiffs) ? savedDiffs : []);

    // 0. Per-account workflow track & onboarding choice flag
    const validTracks: WorkflowTrack[] = [
      "career",
      "defense",
      "baoyan",
      "kaoyan",
      "kaogong",
      "abroad",
    ];
    let explicitTrack: WorkflowTrack | null = null;
    try {
      const urlPick = new URLSearchParams(window.location.search).get("pickTrack");
      const urlTrack = new URLSearchParams(window.location.search).get("track");
      const pendingTrack = window.sessionStorage.getItem("flowstage-pending-track");
      const candidate = urlPick || urlTrack || pendingTrack;
      if (candidate && validTracks.includes(candidate as WorkflowTrack)) {
        explicitTrack = candidate as WorkflowTrack;
      }
      if (pendingTrack && !isGuest) {
        window.sessionStorage.removeItem("flowstage-pending-track");
      }
    } catch {
      // ignore
    }

    if (explicitTrack) {
      workflowTrackRef.current = explicitTrack;
      setWorkflowTrackState(explicitTrack);
      setHasChosenTrack(true);
      try {
        window.localStorage.setItem("flowstage-workflow-track-v1", explicitTrack);
        window.localStorage.setItem(sk("workflowTrack"), explicitTrack);
        window.localStorage.setItem(sk("trackChosen"), "1");
      } catch {
        // ignore
      }
    } else {
      const scopedTrack = window.localStorage.getItem(sk("workflowTrack"));
      const scopedChosen = window.localStorage.getItem(sk("trackChosen"));
      if (scopedTrack && validTracks.includes(scopedTrack as WorkflowTrack)) {
        workflowTrackRef.current = scopedTrack as WorkflowTrack;
        setWorkflowTrackState(scopedTrack as WorkflowTrack);
      }
      setHasChosenTrack(scopedChosen === "1");
    }

    // Apply per-track isolated resume, templateId, and PPT deck for the resolved track
    const activeTr = workflowTrackRef.current;
    const savedTrResume = safeReadJson<ResumeProfile>(
      getTrackScopedKey(scope, activeTr, "resume")
    );
    if (
      savedTrResume &&
      savedTrResume.education &&
      !isSkeletonResume(savedTrResume)
    ) {
      resumeRef.current = savedTrResume;
      setResume(savedTrResume);
    } else if (activeTr !== "career" || isSkeletonResume(savedTrResume)) {
      const trDefaultResume = getDefaultResumeForTrack(activeTr, isDemo);
      resumeRef.current = trDefaultResume;
      setResume(trDefaultResume);
    }

    const savedTrTpl = window.localStorage.getItem(
      getTrackScopedKey(scope, activeTr, "templateId")
    );
    if (savedTrTpl && savedTrTpl.trim()) {
      activeTemplateIdRef.current = savedTrTpl;
      setActiveTemplateIdState(savedTrTpl);
    } else if (activeTr !== "career") {
      const trDefaultTpl = getDefaultTemplateIdForTrack(activeTr);
      activeTemplateIdRef.current = trDefaultTpl;
      setActiveTemplateIdState(trDefaultTpl);
    }

    const savedTrPpt = safeReadJson<PptDeckTemplate>(
      getTrackScopedKey(scope, activeTr, "ppt")
    );
    if (
      savedTrPpt &&
      savedTrPpt.id &&
      Array.isArray(savedTrPpt.slides) &&
      savedTrPpt.slides.length > 0
    ) {
      const cleanTrPpt = sanitizePptDeck(savedTrPpt);
      pptDeckRef.current = cleanTrPpt;
      setPptDeck(cleanTrPpt);
    } else if (activeTr !== "defense") {
      const trDefaultPpt = getDefaultPptDeckForTrack(activeTr);
      pptDeckRef.current = trDefaultPpt;
      setPptDeck(trDefaultPpt);
    }

    // 4. JD & Active Target Job
    const savedJd = readStr("jd", STORAGE_KEYS.jd);
    setJdText(savedJd && savedJd.trim().length > 0 ? savedJd : SAMPLE_JD_TEXT);

    const savedTargetJob = readJson<ActiveTargetJob>(
      "activeTargetJob",
      STORAGE_KEYS.activeTargetJob
    );
    setActiveTargetJobState(
      savedTargetJob && savedTargetJob.title ? savedTargetJob : null
    );

    // 5. Replays & Custom Works
    const savedReplays = readJson<ReplaySessionRecord[]>(
      "replays",
      STORAGE_KEYS.replays
    );
    setReplayHistory(Array.isArray(savedReplays) ? savedReplays : []);

    const savedWorks = readJson<PortfolioWork[]>("works", STORAGE_KEYS.works);
    setCustomWorks(Array.isArray(savedWorks) ? savedWorks : []);
    setSelectedWorkId("work-live-resume");

    // 5.5 Per-account AI Engine Config & Saved API Profiles
    // Strictly isolated: ONLY demo account & the existing personal account (legacy owner)
    // inherit the previously saved local API config; all new/guest accounts must connect their own API.
    const scopedAi = safeReadJson<AiEngineConfig>(sk("ai"));
    const legacyAi =
      isDemo || canReadLegacy
        ? safeReadJson<AiEngineConfig>(STORAGE_KEYS.ai)
        : null;
    const resolvedAi: AiEngineConfig =
      scopedAi && typeof scopedAi.baseUrl === "string"
        ? { ...DEFAULT_AI_CONFIG, ...scopedAi }
        : legacyAi && typeof legacyAi.baseUrl === "string"
        ? { ...DEFAULT_AI_CONFIG, ...legacyAi }
        : DEFAULT_AI_CONFIG;
    setAiConfig(resolvedAi);
    if (!scopedAi && legacyAi && legacyAi.apiKey?.trim()) {
      try {
        window.localStorage.setItem(sk("ai"), JSON.stringify(resolvedAi));
      } catch {
        // ignore
      }
    }

    const scopedProfiles = safeReadJson<SavedAiProfile[]>(sk("aiProfiles"));
    if (Array.isArray(scopedProfiles) && scopedProfiles.length > 0) {
      setSavedAiProfiles(scopedProfiles);
    } else if (resolvedAi.apiKey.trim()) {
      const initialProfile: SavedAiProfile = {
        id: `aiprof-${scope}-init`,
        label: isDemo
          ? `评审专用 · ${deriveAiProfileLabel(resolvedAi.baseUrl, resolvedAi.model)}`
          : deriveAiProfileLabel(resolvedAi.baseUrl, resolvedAi.model),
        baseUrl: resolvedAi.baseUrl,
        apiKey: resolvedAi.apiKey,
        model: resolvedAi.model,
        updatedAt: formatNowTime(),
      };
      setSavedAiProfiles([initialProfile]);
      try {
        window.localStorage.setItem(
          sk("aiProfiles"),
          JSON.stringify([initialProfile])
        );
      } catch {
        // ignore
      }
    } else {
      setSavedAiProfiles([]);
    }

    // 6. Per-account IndexedDB RAG Knowledge Base
    void idbGetAllRagDocs<RagDocument>().then((docs) => {
      if (accountScopeRef.current !== scope) return;
      const legacyOwner = window.localStorage.getItem(LEGACY_OWNER_KEY);
      const scopedDocs = (Array.isArray(docs) ? docs : []).filter((d) => {
        if (d.ownerId) return d.ownerId === scope;
        if (isDemo) return false;
        return legacyOwner === scope;
      });
      if (isDemo && scopedDocs.length === 0) {
        const seeded = SAMPLE_RAG_DOCUMENTS.map((d) => ({
          ...d,
          id: `demo-${d.id}`,
          ownerId: "demo",
        }));
        seeded.forEach((d) => void idbPutRagDoc(d));
        setRagDocs(seeded);
      } else {
        setRagDocs(scopedDocs);
      }
    });

    // 6b. Signed-session cloud persistence recovery (guests stay strictly in browser localStorage)
    serverStateVersionRef.current = 0;
    if (scope !== "guest" && scope !== "demo" && acct) {
      void fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerId: scope, name: acct.name }),
      })
        .then(() =>
          !window.localStorage.getItem(sk("resume"))
            ? fetch("/api/state-sync", { cache: "no-store" })
            : null
        )
        .then((r) => (r && r.ok ? r.json() : null))
        .then((data) => {
          if (accountScopeRef.current !== scope || !data) return;
          if (typeof data.version === "number") {
            serverStateVersionRef.current = data.version;
          }
          const srv = data?.state;
          if (!srv) return;
          if (srv.resume && typeof srv.resume === "object") {
            setResume(srv.resume as ResumeProfile);
          }
          if (typeof srv.jdText === "string" && srv.jdText.trim()) {
            setJdText(srv.jdText);
          }
          if (Array.isArray(srv.replayHistory) && srv.replayHistory.length > 0) {
            setReplayHistory(srv.replayHistory as ReplaySessionRecord[]);
          }
        })
        .catch(() => {
          // offline / ignore
        });
    }

    window.setTimeout(() => {
      suppressSaveRef.current = false;
    }, 60);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    root.classList.remove("light");
    window.localStorage.removeItem("flowstage-theme");

    const savedBackdrop = window.localStorage.getItem("flowstage-backdrop-v2");
    if (
      savedBackdrop === "aurora" ||
      savedBackdrop === "prism" ||
      savedBackdrop === "silk"
    ) {
      setBackdropStyle(savedBackdrop);
    }

    const savedTrack = window.localStorage.getItem("flowstage-workflow-track-v1");
    if (
      savedTrack === "career" ||
      savedTrack === "defense" ||
      savedTrack === "baoyan" ||
      savedTrack === "kaoyan" ||
      savedTrack === "kaogong" ||
      savedTrack === "abroad"
    ) {
      setWorkflowTrackState(savedTrack);
    }

    const savedFontPx = Number(
      window.localStorage.getItem("flowstage-font-size-px-v2")
    );
    const savedFont = window.localStorage.getItem("flowstage-font-scale-v1");
    const legacyScale: UiFontScale =
      savedFont === "normal" || savedFont === "large" || savedFont === "xlarge"
        ? savedFont
        : "large";
    const resolvedPx =
      Number.isFinite(savedFontPx) && savedFontPx >= 14 && savedFontPx <= 22
        ? Math.round(savedFontPx * 2) / 2
        : UI_FONT_SCALE_PX[legacyScale];
    const resolvedFont: UiFontScale =
      resolvedPx <= 16.5 ? "normal" : resolvedPx <= 19 ? "large" : "xlarge";
    setUiFontSizePxState(resolvedPx);
    setUiFontScaleState(resolvedFont);
    root.style.fontSize = `${resolvedPx}px`;

    // Restore session and upgrade legacy demo display name if present
    let restoredUser: UserAccount | null = null;
    const rawSession =
      window.localStorage.getItem("flowstage-session") ||
      window.sessionStorage.getItem("flowstage-session");
    if (rawSession) {
      try {
        const parsed = JSON.parse(rawSession) as UserAccount;
        if (parsed && parsed.identifier) {
          if (
            parsed.provider === "demo" ||
            parsed.id === "oauth-demo" ||
            parsed.identifier.toLowerCase() === "demo@flowstage.ai"
          ) {
            parsed.name = "评审体验官";
            try {
              if (window.localStorage.getItem("flowstage-session")) {
                window.localStorage.setItem(
                  "flowstage-session",
                  JSON.stringify(parsed)
                );
              }
            } catch {
              // ignore
            }
          }
          restoredUser = parsed;
          setUser(parsed);
        }
      } catch {
        // ignore invalid session
      }
    }

    hydrateForAccount(restoredUser);
    hydratedRef.current = true;

    // Reconcile against authoritative server-verified session cookie (GET /api/session)
    void fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((srv: { authenticated?: boolean; ownerId?: string; name?: string; role?: "user" | "reviewer" } | null) => {
        if (srv?.authenticated && srv.ownerId) {
          const verified: UserAccount = {
            id: srv.ownerId,
            name: srv.name || "已验证用户",
            identifier: srv.ownerId,
            role: srv.role === "reviewer" ? "reviewer" : "user",
            provider: "password",
            createdAt: new Date().toISOString().slice(0, 10),
          };
          setUser(verified);
          try {
            window.localStorage.setItem("flowstage-session", JSON.stringify(verified));
          } catch {
            // ignore
          }
          hydrateForAccount(verified);
        }
      })
      .catch(() => {
        // offline / ignore
      });
  }, [hydrateForAccount]);

  // Keep live refs synced & auto-save resume into both active track slot and scoped key
  useEffect(() => {
    resumeRef.current = resume;
    if (!hydratedRef.current || suppressSaveRef.current) return;
    const scope = accountScopeRef.current;
    const track = workflowTrackRef.current;
    if (skipNextLibSyncRef.current) {
      skipNextLibSyncRef.current = false;
      try {
        window.localStorage.setItem(
          getTrackScopedKey(scope, track, "resume"),
          JSON.stringify(resume)
        );
        if (track === "career") {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "resume"),
            JSON.stringify(resume)
          );
        }
      } catch {
        // ignore
      }
      return;
    }
    const timer = window.setTimeout(() => {
      if (suppressSaveRef.current || accountScopeRef.current !== scope) return;
      try {
        window.localStorage.setItem(
          getTrackScopedKey(scope, track, "resume"),
          JSON.stringify(resume)
        );
        if (track === "career") {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "resume"),
            JSON.stringify(resume)
          );
        }
        setLastSavedAt(formatNowTime());
        if (activeLibraryResumeId) {
          setSavedResumes((prev) => {
            const idx = prev.findIndex((r) => r.id === activeLibraryResumeId);
            if (idx === -1) return prev;
            const current = prev[idx];
            if (
              current.profile === resume &&
              current.templateId === activeTemplateId
            ) {
              return prev;
            }
            const next = prev.map((r) =>
              r.id === activeLibraryResumeId
                ? {
                    ...r,
                    profile: resume,
                    templateId: activeTemplateId,
                    updatedAt: formatNowTime(),
                  }
                : r
            );
            try {
              window.localStorage.setItem(
                getScopedStorageKey(scope, "savedResumes"),
                JSON.stringify(next)
              );
            } catch {
              // ignore
            }
            return next;
          });
        }
      } catch {
        // ignore quota error
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [resume, activeTemplateId, activeLibraryResumeId]);

  // Auto-save pptDeck into active track slot AND keep active library PPT synced
  useEffect(() => {
    pptDeckRef.current = pptDeck;
    if (!hydratedRef.current || suppressSaveRef.current) return;
    const scope = accountScopeRef.current;
    const track = workflowTrackRef.current;
    if (skipNextPptLibSyncRef.current) {
      skipNextPptLibSyncRef.current = false;
      try {
        window.localStorage.setItem(
          getTrackScopedKey(scope, track, "ppt"),
          JSON.stringify(pptDeck)
        );
        if (track === "defense") {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "ppt"),
            JSON.stringify(pptDeck)
          );
        }
      } catch {
        // ignore
      }
      return;
    }
    const timer = window.setTimeout(() => {
      if (suppressSaveRef.current || accountScopeRef.current !== scope) return;
      try {
        window.localStorage.setItem(
          getTrackScopedKey(scope, track, "ppt"),
          JSON.stringify(pptDeck)
        );
        if (track === "defense") {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "ppt"),
            JSON.stringify(pptDeck)
          );
        }
        setLastSavedAt(formatNowTime());
        if (activeLibraryPptId) {
          setSavedPpts((prev) => {
            const idx = prev.findIndex((p) => p.id === activeLibraryPptId);
            if (idx === -1) return prev;
            if (prev[idx].deck === pptDeck) return prev;
            const next = prev.map((p) =>
              p.id === activeLibraryPptId
                ? {
                    ...p,
                    name: pptDeck.name || p.name,
                    category: pptDeck.category || p.category,
                    slideCount: pptDeck.slides.length,
                    updatedAt: formatNowTime(),
                    deck: pptDeck,
                  }
                : p
            );
            try {
              window.localStorage.setItem(
                getScopedStorageKey(scope, "savedPpts"),
                JSON.stringify(next)
              );
            } catch {
              // ignore
            }
            return next;
          });
        }
      } catch {
        // ignore quota error
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [pptDeck, activeLibraryPptId]);

  // Auto-save skin, diffs, jdText, replayHistory, customWorks (per account scope) + shared aiConfig
  useEffect(() => {
    if (!hydratedRef.current || suppressSaveRef.current) return;
    const scope = accountScopeRef.current;
    try {
      window.localStorage.setItem(getScopedStorageKey(scope, "skin"), activeSkin);
      window.localStorage.setItem(
        getScopedStorageKey(scope, "diffs"),
        JSON.stringify(adoptedDiffIds)
      );
      window.localStorage.setItem(getScopedStorageKey(scope, "jd"), jdText);
      window.localStorage.setItem(
        getScopedStorageKey(scope, "ai"),
        JSON.stringify(aiConfig)
      );
      window.localStorage.setItem(
        getScopedStorageKey(scope, "replays"),
        JSON.stringify(replayHistory.slice(0, 20))
      );
      window.localStorage.setItem(
        getScopedStorageKey(scope, "works"),
        JSON.stringify(
          customWorks.slice(0, 16).map((w) => ({
            ...w,
            // Avoid blowing up 5MB localStorage quota with huge inline PDF base64
            pdfDataUrl:
              w.pdfDataUrl && w.pdfDataUrl.length < 1_200_000
                ? w.pdfDataUrl
                : undefined,
          }))
        )
      );
    } catch {
      // ignore quota error
    }
  }, [activeSkin, adoptedDiffIds, jdText, aiConfig, replayHistory, customWorks]);

  // Debounced dual-write to signed-session server persistence (/api/state-sync)
  // Guest and read-only demo workspaces stay strictly local and never mutate shared server state.
  useEffect(() => {
    if (!hydratedRef.current || suppressSaveRef.current) return;
    const scope = accountScopeRef.current;
    if (scope === "guest" || scope === "demo") return;
    const timer = window.setTimeout(() => {
      const requestId = `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      void fetch("/api/state-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedVersion: serverStateVersionRef.current,
          requestId,
          state: {
            workflowTrack,
            resume,
            jdText,
            replayHistory: replayHistory.slice(0, 20),
          },
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && typeof data.version === "number") {
            serverStateVersionRef.current = data.version;
          }
        })
        .catch(() => {
          // ignore offline sync errors
        });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [workflowTrack, resume, jdText, replayHistory]);

  const triggerToast = useCallback((message: string) => {
    setSampleToast(message);
    window.setTimeout(() => {
      setSampleToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const persistSession = useCallback(
    (acct: UserAccount, remember: boolean) => {
      setUser(acct);
      const serialized = JSON.stringify(acct);
      if (remember) {
        window.localStorage.setItem("flowstage-session", serialized);
        window.sessionStorage.removeItem("flowstage-session");
      } else {
        window.sessionStorage.setItem("flowstage-session", serialized);
        window.localStorage.removeItem("flowstage-session");
      }
      hydrateForAccount(acct);
    },
    [hydrateForAccount]
  );

  const openAuthModal = useCallback(
    (mode: AuthModalMode = "signin", redirectTo: string | null = "/workspace") => {
      setAuthMode(mode);
      setAuthRedirectTo(redirectTo);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const loginWithPassword = useCallback(
    (identifier: string, password: string, remember: boolean) => {
      const cleanId = identifier.trim().toLowerCase();
      const db = readUsersDb();
      const found = db.find((u) => u.identifier.toLowerCase() === cleanId);
      if (!found) {
        return { ok: false, error: "该账号尚未注册，请先切换至「注册账号」" };
      }
      const expectedDigest = hashLocalCredential(found.identifier, password);
      const isLegacyPlainMatch =
        !found.passwordHash.startsWith("fs-digest-v1:") &&
        found.passwordHash === password;
      if (found.passwordHash !== expectedDigest && !isLegacyPlainMatch) {
        return { ok: false, error: "密码不正确，请重试或使用验证码/找回密码" };
      }
      if (isLegacyPlainMatch) {
        const upgraded = db.map((u) =>
          u.id === found.id ? { ...u, passwordHash: expectedDigest } : u
        );
        writeUsersDb(upgraded);
      }
      const acct: UserAccount = {
        id: found.id,
        name: found.name,
        identifier: found.identifier,
        provider: "password",
        createdAt: found.createdAt,
      };
      persistSession(acct, remember);
      triggerToast(`欢迎回来，${acct.name}`);
      return { ok: true };
    },
    [persistSession, triggerToast]
  );

  const loginWithOtp = useCallback(
    (identifier: string, remember: boolean) => {
      const cleanId = identifier.trim();
      const db = readUsersDb();
      let found = db.find(
        (u) => u.identifier.toLowerCase() === cleanId.toLowerCase()
      );
      if (!found) {
        const displayName = cleanId.includes("@")
          ? cleanId.split("@")[0]
          : `用户${cleanId.slice(-4)}`;
        found = {
          id: `usr-${Date.now()}`,
          name: displayName,
          identifier: cleanId,
          passwordHash: hashLocalCredential(cleanId, `otp-${Date.now()}`),
          provider: "otp",
          createdAt: new Date().toISOString().slice(0, 10),
        };
        writeUsersDb([...db, found]);
      }
      const acct: UserAccount = {
        id: found.id,
        name: found.name,
        identifier: found.identifier,
        provider: "otp",
        createdAt: found.createdAt,
      };
      persistSession(acct, remember);
      triggerToast(`验证码核验通过，欢迎 ${acct.name}`);
      return { ok: true, user: acct };
    },
    [persistSession, triggerToast]
  );

  const registerAccount = useCallback(
    ({
      name,
      identifier,
      password,
    }: {
      name: string;
      identifier: string;
      password: string;
    }) => {
      const cleanId = identifier.trim();
      const db = readUsersDb();
      if (
        db.some((u) => u.identifier.toLowerCase() === cleanId.toLowerCase())
      ) {
        return { ok: false, error: "该手机号或邮箱已被注册，请直接登录" };
      }
      const newRecord: StoredUserRecord = {
        id: `usr-${Date.now()}`,
        name: name.trim() || "新用户",
        identifier: cleanId,
        passwordHash: hashLocalCredential(cleanId, password),
        provider: "password",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      writeUsersDb([...db, newRecord]);
      const acct: UserAccount = {
        id: newRecord.id,
        name: newRecord.name,
        identifier: newRecord.identifier,
        provider: "password",
        createdAt: newRecord.createdAt,
      };
      persistSession(acct, true);
      triggerToast(`账号注册成功，欢迎加入 ${acct.name}`);
      return { ok: true };
    },
    [persistSession, triggerToast]
  );

  const resetPassword = useCallback(
    (identifier: string, newPassword: string) => {
      const cleanId = identifier.trim().toLowerCase();
      const db = readUsersDb();
      const idx = db.findIndex((u) => u.identifier.toLowerCase() === cleanId);
      if (idx === -1) {
        return { ok: false, error: "未找到绑定该手机号或邮箱的账号" };
      }
      const updated = [...db];
      updated[idx] = {
        ...updated[idx],
        passwordHash: hashLocalCredential(updated[idx].identifier, newPassword),
      };
      writeUsersDb(updated);
      triggerToast("密码重置成功，请使用新密码登录");
      return { ok: true };
    },
    [triggerToast]
  );

  const loginWithOAuth = useCallback(
    (provider: "github" | "google" | "microsoft" | "wechat" | "demo") => {
      const labelMap = {
        github: { name: "GitHub 开发者", id: "github.user@dev.io" },
        google: { name: "Google 用户", id: "workspace.user@gmail.com" },
        microsoft: { name: "Microsoft 企业用户", id: "enterprise@outlook.com" },
        wechat: { name: "微信认证用户", id: "wx_flowstage_8829" },
        demo: { name: "评审体验官", id: "demo@flowstage.ai" },
      };
      const meta = labelMap[provider];
      const acct: UserAccount = {
        id: `oauth-${provider}`,
        name: meta.name,
        identifier: meta.id,
        provider,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistSession(acct, true);
      triggerToast(`已通过 ${meta.name} 授权登录`);
      return acct;
    },
    [persistSession, triggerToast]
  );

  const applyServerAccount = useCallback(
    (srv: {
      id: string;
      name: string;
      identifier: string;
      role: "user" | "reviewer";
    }) => {
      const acct: UserAccount = {
        id: srv.id,
        name: srv.name,
        identifier: srv.identifier,
        role: srv.role,
        provider: "password",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persistSession(acct, true);
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setUser(null);
    setServerAiReady(false);
    setServerAiModel("");
    setServerAiChecked(true);
    serverStateVersionRef.current = 0;
    window.localStorage.removeItem("flowstage-session");
    window.sessionStorage.removeItem("flowstage-session");
    void fetch("/api/session", { method: "DELETE" }).catch(() => {});
    hydrateForAccount(null);
    triggerToast("已安全退出登录");
  }, [hydrateForAccount, triggerToast]);

  // Synchronize authoritative reviewer-managed server AI unlock status whenever account/role changes
  useEffect(() => {
    let active = true;
    fetch("/api/ai", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            reviewerManagedAiUnlocked?: boolean;
            defaultModel?: string;
          } | null
        ) => {
          if (!active) return;
          setServerAiReady(Boolean(data?.reviewerManagedAiUnlocked));
          setServerAiModel(String(data?.defaultModel || ""));
          setServerAiChecked(true);
        }
      )
      .catch(() => {
        if (active) setServerAiChecked(true);
      });
    return () => {
      active = false;
    };
  }, [user?.id, user?.role]);

  const hasAiAccess =
    Boolean(aiConfig.apiKey.trim()) ||
    serverAiReady ||
    (!serverAiChecked && user?.role === "reviewer");

  const cycleBackdropStyle = useCallback(() => {
    setBackdropStyle((prev) => {
      const next =
        BACKDROP_ORDER[(BACKDROP_ORDER.indexOf(prev) + 1) % BACKDROP_ORDER.length];
      window.localStorage.setItem("flowstage-backdrop-v2", next);
      triggerToast(`已切换背景模式：${BACKDROP_STYLE_LABELS[next]}`);
      return next;
    });
  }, [triggerToast]);

  const loadSampleResume = useCallback(() => {
    setResume(SAMPLE_RESUME);
    setAdoptedDiffIds([]);
    triggerToast("已恢复标准 A4 虚拟示例简历");
  }, [triggerToast]);

  const toggleAdoptDiff = useCallback(
    (
      diffId: string,
      projectId?: string,
      newBullet?: string,
      bulletIndex = 0
    ) => {
      setAdoptedDiffIds((prev) =>
        prev.includes(diffId)
          ? prev.filter((id) => id !== diffId)
          : [...prev, diffId]
      );

      if (projectId && newBullet) {
        setResume((prev) => ({
          ...prev,
          projects: prev.projects.map((proj) => {
            if (proj.id !== projectId) return proj;
            const nextHighlights = [...proj.highlights];
            if (bulletIndex >= 0 && bulletIndex < nextHighlights.length) {
              nextHighlights[bulletIndex] = newBullet;
            } else {
              nextHighlights.unshift(newBullet);
            }
            return { ...proj, highlights: nextHighlights };
          }),
        }));
      }
    },
    []
  );

  const saveReplaySession = useCallback((session: ReplaySessionRecord) => {
    setReplayHistory((prev) => [session, ...prev].slice(0, 20));
  }, []);

  const deleteReplaySession = useCallback(
    (id: string) => {
      setReplayHistory((prev) => prev.filter((s) => s.id !== id));
      triggerToast("已删除该条演练记录");
    },
    [triggerToast]
  );

  const clearReplayHistory = useCallback(() => {
    setReplayHistory([]);
    window.localStorage.removeItem(
      getScopedStorageKey(accountScopeRef.current, "replays")
    );
    triggerToast("已清空全部实测复盘记录");
  }, [triggerToast]);

  const addCustomWork = useCallback((work: PortfolioWork) => {
    const tagged: PortfolioWork = {
      ...work,
      track: work.track ?? workflowTrackRef.current,
    };
    setCustomWorks((prev) => [tagged, ...prev].slice(0, 24));
    setSelectedWorkId(tagged.id);
  }, []);

  const saveAiProfile = useCallback(
    (
      config: AiEngineConfig,
      options?: { label?: string; availableModels?: string[] }
    ): SavedAiProfile => {
      const scope = accountScopeRef.current;
      const cleanBaseUrl = config.baseUrl.trim();
      const cleanApiKey = config.apiKey
        .trim()
        .replace(/^Bearer\s+/i, "")
        .trim();
      const cleanModel = config.model.trim();
      const label =
        options?.label?.trim() || deriveAiProfileLabel(cleanBaseUrl, cleanModel);

      let resultRecord: SavedAiProfile = {
        id: `aiprof-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        baseUrl: cleanBaseUrl,
        apiKey: cleanApiKey,
        model: cleanModel,
        availableModels: options?.availableModels,
        updatedAt: formatNowTime(),
      };

      setSavedAiProfiles((prev) => {
        const existingIdx = prev.findIndex(
          (p) =>
            p.baseUrl.replace(/\/+$/, "").toLowerCase() ===
              cleanBaseUrl.replace(/\/+$/, "").toLowerCase() &&
            p.apiKey === cleanApiKey
        );
        let next: SavedAiProfile[];
        if (existingIdx >= 0) {
          const existing = prev[existingIdx];
          resultRecord = {
            ...existing,
            label: options?.label?.trim() || existing.label || label,
            model: cleanModel || existing.model,
            availableModels:
              options?.availableModels && options.availableModels.length > 0
                ? options.availableModels
                : existing.availableModels,
            updatedAt: formatNowTime(),
          };
          next = [
            resultRecord,
            ...prev.filter((_, i) => i !== existingIdx),
          ].slice(0, 12);
        } else {
          next = [resultRecord, ...prev].slice(0, 12);
        }
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "aiProfiles"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });

      return resultRecord;
    },
    []
  );

  const selectAiProfile = useCallback(
    (id: string) => {
      setSavedAiProfiles((prev) => {
        const target = prev.find((p) => p.id === id);
        if (target) {
          setAiConfig({
            apiKey: target.apiKey,
            baseUrl: target.baseUrl,
            model: target.model,
          });
          triggerToast(`已切换至「${target.label} · ${target.model}」`);
        }
        return prev;
      });
    },
    [triggerToast]
  );

  const deleteAiProfile = useCallback(
    (id: string) => {
      const scope = accountScopeRef.current;
      setSavedAiProfiles((prev) => {
        const next = prev.filter((p) => p.id !== id);
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "aiProfiles"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      triggerToast("已移除该 API 接入记录");
    },
    [triggerToast]
  );

  const addRagDoc = useCallback((doc: RagDocument) => {
    const scope = accountScopeRef.current;
    const scopedDoc: RagDocument = {
      ...doc,
      ownerId: scope,
    };
    setRagDocs((prev) =>
      [scopedDoc, ...prev.filter((d) => d.id !== scopedDoc.id)].slice(0, 24)
    );
    void idbPutRagDoc(scopedDoc);
  }, []);

  const removeRagDoc = useCallback(
    (id: string) => {
      setRagDocs((prev) => prev.filter((d) => d.id !== id));
      void idbDeleteRagDoc(id);
      triggerToast("已从个人知识库移除该文档");
    },
    [triggerToast]
  );

  const loadSampleRagDocs = useCallback(() => {
    const scope = accountScopeRef.current;
    setRagDocs((prev) => {
      const existingTitles = new Set(prev.map((d) => d.title));
      const toAdd = SAMPLE_RAG_DOCUMENTS.filter(
        (d) => !existingTitles.has(d.title)
      ).map((d) => ({
        ...d,
        id: `${scope}-${d.id}`,
        ownerId: scope,
      }));
      toAdd.forEach((d) => void idbPutRagDoc(d));
      return [...toAdd, ...prev];
    });
    triggerToast("已载入 2 份高含金量示范项目文档至当前账号知识库");
  }, [triggerToast]);

  const removeCustomWork = useCallback(
    (id: string) => {
      setCustomWorks((prev) => prev.filter((w) => w.id !== id));
      setSelectedWorkId((prev) => (prev === id ? "work-live-resume" : prev));
      triggerToast("已从我的作品库移除该作品");
    },
    [triggerToast]
  );

  const works = useMemo<PortfolioWork[]>(() => {
    const liveResumeWork: PortfolioWork = {
      id: "work-live-resume",
      track: workflowTrack,
      category: "resume",
      title:
        workflowTrack === "abroad"
          ? `${resume.name || "Applicant"} · Current English CV`
          : `${resume.name || "我的"} · 当前 A4 简历`,
      subtitle:
        workflowTrack === "abroad"
          ? `${resume.targetRole || "Graduate Program"} · ${resume.projects.length} Research/Projects`
          : `${resume.targetRole || "当前赛道简历"} · ${resume.projects.length} 段项目`,
      source: "workshop",
      fileFormat: "A4",
      updatedAt: lastSavedAt || "同步中",
      extractedText: [
        `${resume.name} - ${resume.targetRole}`,
        `${resume.education.school} ${resume.education.degree} ${resume.education.major}`,
        ...resume.projects.map(
          (p) => `${p.name}（${p.role}）：${p.highlights.join("；")}`
        ),
        ...resume.skills,
      ].join("\n"),
      highlights: resume.projects.flatMap((p) =>
        p.highlights.length > 0
          ? p.highlights.map((h) => `${p.name}：${h}`)
          : [p.name]
      ),
    };

    const livePptWork: PortfolioWork = {
      id: "work-live-ppt",
      track: workflowTrack,
      category: "ppt",
      title: pptDeck.name,
      subtitle: `PPT 工坊实时同步 · 共 ${pptDeck.slides.length} 页`,
      source: "workshop",
      fileFormat: "16:9",
      updatedAt: lastSavedAt || "同步中",
      extractedText: pptDeck.slides
        .map((s) => `${s.title}：${s.bullets.join("；")}`)
        .join("\n"),
      highlights: pptDeck.slides.map((s) => s.title),
      slides: pptDeck.slides.map((s) => ({
        title: s.title,
        bullets: s.bullets,
        budgetSeconds: s.budgetSeconds,
      })),
    };

    const trackCustomWorks = customWorks.filter(
      (w) => (w.track ?? "career") === workflowTrack
    );

    const trackScriptMap: Record<WorkflowTrack, PortfolioWork> = {
      career: {
        id: "work-track-script-career",
        track: "career",
        category: "script",
        title: "求职一面 · 2 分钟自我介绍与项目深挖稿",
        subtitle: "求职赛道专属 · STAR 结构化表达模板",
        source: "workshop",
        fileFormat: "TXT",
        updatedAt: "求职预设",
        extractedText:
          "面试官您好，我叫...，目前主攻方向与贵司岗位高度契合。最近主导的核心项目中，我针对性能/业务瓶颈设计了...方案，最终实现量化收益...",
        highlights: [
          "30 秒定位个人技术栈与岗位匹配度",
          "60 秒用 STAR 法则讲透 1 个代表项目难点与量化结果",
          "30 秒表达对目标业务的理解与团队贡献切入点",
        ],
      },
      baoyan: {
        id: "work-track-script-baoyan",
        track: "baoyan",
        category: "script",
        title: "保研夏令营 · 3 分钟中英文学术自我介绍稿",
        subtitle: "保研赛道专属 · 成绩排名 / 科研贡献 / 读研规划",
        source: "workshop",
        fileFormat: "TXT",
        updatedAt: "保研预设",
        extractedText:
          "各位老师好，我是来自...的本科生，专业排名...，具备连续科研训练经历，主要聚焦于...方向，已完成基线复现与消融实验...",
        highlights: [
          "开场 20 秒报清本科院校、专业排名、GPA 与英语成绩",
          "核心 90 秒拆解 1-2 段科研课题的问题、方法与本人独立贡献",
          "收尾 40 秒说明与目标课题组方向的契合点及读研计划",
        ],
      },
      abroad: {
        id: "work-track-script-abroad",
        track: "abroad",
        category: "script",
        title: "Overseas Admission · 2-Min English Motivation Statement",
        subtitle: "Abroad Track Only · Academic Fit & Research Reflection (EN)",
        source: "workshop",
        fileFormat: "TXT",
        updatedAt: "EN Preset",
        extractedText:
          "Good morning, professors. I am applying for the M.Sc. program because my undergraduate research in AI and systems aligns closely with your department's work...",
        highlights: [
          "Academic background & key quantitative coursework highlights",
          "One flagship research/engineering project with critical reflection",
          "Why this specific university/program & post-graduation trajectory",
        ],
      },
      kaoyan: {
        id: "work-track-script-kaoyan",
        track: "kaoyan",
        category: "script",
        title: "考研复试 · 2 分钟中文/英文自我介绍与毕设陈述",
        subtitle: "考研赛道专属 · 初试优势 / 专业课基础 / 毕业设计",
        source: "workshop",
        fileFormat: "TXT",
        updatedAt: "考研预设",
        extractedText:
          "各位复试老师好，我报考贵校...专业，初试成绩...。本科期间系统掌握数据结构、操作系统等核心课程，毕业设计聚焦于...",
        highlights: [
          "清晰汇报初试高分科目与本科核心专业课成绩",
          "重点介绍毕业设计或课程大作业的实现思路与踩坑复盘",
          "准备 1 分钟英文版自我介绍应对口语环节",
        ],
      },
      kaogong: {
        id: "work-track-script-kaogong",
        track: "kaogong",
        category: "script",
        title: "考公结构化面试 · 5 大高频题型实务答题提纲",
        subtitle: "考公赛道专属 · 综合分析 / 应急应变 / 计划组织 / 人际沟通",
        source: "workshop",
        fileFormat: "TXT",
        updatedAt: "考公预设",
        extractedText:
          "结构化考场 15 分钟 3 题实战：审题抓政策站位 → 分层破题（意义/痛点/对策）→ 落脚基层实务与群众获得感。",
        highlights: [
          "综合分析：政策背景 + 多主体辩证分析 + 可落地长效机制",
          "应急应变：稳控现场 → 分类处置 → 复盘建制防再发",
          "计划组织与人际沟通：目标导向、权责清晰、换位协作",
        ],
      },
      defense: {
        ...DEFAULT_SAMPLE_SCRIPT_WORK,
        track: "defense",
      },
    };

    if (workflowTrack === "kaogong") {
      return [trackScriptMap.kaogong, ...trackCustomWorks];
    }
    if (workflowTrack === "defense") {
      return [livePptWork, ...trackCustomWorks, trackScriptMap.defense];
    }
    if (workflowTrack === "career") {
      return [liveResumeWork, ...trackCustomWorks, trackScriptMap.career];
    }
    if (workflowTrack === "kaoyan") {
      return [liveResumeWork, ...trackCustomWorks, trackScriptMap.kaoyan];
    }
    // baoyan & abroad: both CV + PPT + track-specific script
    return [
      liveResumeWork,
      livePptWork,
      ...trackCustomWorks,
      trackScriptMap[workflowTrack],
    ];
  }, [workflowTrack, resume, pptDeck, customWorks, lastSavedAt]);

  const saveResumeToLibrary = useCallback(
    (item: Omit<SavedResumeItem, "id" | "updatedAt">) => {
      const scope = accountScopeRef.current;
      const record: SavedResumeItem = {
        ...item,
        id: `reslib-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        updatedAt: formatNowTime(),
      };
      setSavedResumes((prev) => {
        const next = [record, ...prev].slice(0, 20);
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "savedResumes"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      setActiveLibraryResumeId(record.id);
      try {
        window.localStorage.setItem(
          getScopedStorageKey(scope, "activeLibResume"),
          record.id
        );
      } catch {
        // ignore
      }
      return record;
    },
    []
  );

  const setActiveLibraryResume = useCallback(
    (id: string) => {
      const scope = accountScopeRef.current;
      const found = savedResumesRef.current.find((r) => r.id === id);
      skipNextLibSyncRef.current = true;
      setActiveLibraryResumeId(id);
      try {
        window.localStorage.setItem(
          getScopedStorageKey(scope, "activeLibResume"),
          id
        );
      } catch {
        // ignore
      }
      if (found) {
        setResume(found.profile);
        if (found.templateId) {
          setActiveTemplateId(found.templateId);
        }
      }
    },
    [setActiveTemplateId]
  );

  const updateSavedResumeInLibrary = useCallback(
    (id: string, patch: Partial<Omit<SavedResumeItem, "id">>) => {
      const scope = accountScopeRef.current;
      setSavedResumes((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, ...patch, updatedAt: formatNowTime() } : r
        );
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "savedResumes"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const loadResumeFromLibrary = setActiveLibraryResume;

  const renameResumeInLibrary = useCallback((id: string, newName: string) => {
    const scope = accountScopeRef.current;
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSavedResumes((prev) => {
      const next = prev.map((r) =>
        r.id === id ? { ...r, name: trimmed, updatedAt: formatNowTime() } : r
      );
      try {
        window.localStorage.setItem(
          getScopedStorageKey(scope, "savedResumes"),
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const deleteResumeFromLibrary = useCallback(
    (id: string) => {
      const scope = accountScopeRef.current;
      setSavedResumes((prev) => {
        const next = prev.filter((r) => r.id !== id);
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "savedResumes"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        if (activeLibraryResumeId === id) {
          const fallback = next[0] ?? null;
          setActiveLibraryResumeId(fallback ? fallback.id : null);
          try {
            if (fallback) {
              window.localStorage.setItem(
                getScopedStorageKey(scope, "activeLibResume"),
                fallback.id
              );
            } else {
              window.localStorage.removeItem(
                getScopedStorageKey(scope, "activeLibResume")
              );
            }
          } catch {
            // ignore
          }
          if (fallback) {
            setResume(fallback.profile);
            if (fallback.templateId) {
              setActiveTemplateId(fallback.templateId);
            }
          }
        }
        return next;
      });
    },
    [activeLibraryResumeId, setActiveTemplateId]
  );

  const savePptToLibrary = useCallback(
    (deck: PptDeckTemplate, customName?: string): SavedPptItem => {
      const scope = accountScopeRef.current;
      const clonedDeck: PptDeckTemplate = JSON.parse(JSON.stringify(deck));
      if (customName?.trim()) {
        clonedDeck.name = customName.trim();
      }
      const record: SavedPptItem = {
        id: `pptlib-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: clonedDeck.name || "未命名答辩 PPT",
        category: clonedDeck.category || "自定义演示",
        slideCount: clonedDeck.slides.length,
        updatedAt: formatNowTime(),
        deck: clonedDeck,
      };
      setSavedPpts((prev) => {
        const next = [record, ...prev].slice(0, 20);
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "savedPpts"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
      skipNextPptLibSyncRef.current = true;
      setActiveLibraryPptId(record.id);
      setPptDeck(clonedDeck);
      try {
        window.localStorage.setItem(
          getScopedStorageKey(scope, "activeLibPpt"),
          record.id
        );
      } catch {
        // ignore
      }
      return record;
    },
    []
  );

  const setActiveLibraryPpt = useCallback((id: string) => {
    const scope = accountScopeRef.current;
    const found = savedPptsRef.current.find((p) => p.id === id);
    if (!found) return;
    skipNextPptLibSyncRef.current = true;
    setActiveLibraryPptId(id);
    setPptDeck(sanitizePptDeck(found.deck));
    try {
      window.localStorage.setItem(getScopedStorageKey(scope, "activeLibPpt"), id);
    } catch {
      // ignore
    }
  }, []);

  const renamePptInLibrary = useCallback((id: string, newName: string) => {
    const scope = accountScopeRef.current;
    const trimmed = newName.trim();
    if (!trimmed) return;
    setSavedPpts((prev) => {
      const next = prev.map((p) =>
        p.id === id
          ? {
              ...p,
              name: trimmed,
              updatedAt: formatNowTime(),
              deck: { ...p.deck, name: trimmed },
            }
          : p
      );
      try {
        window.localStorage.setItem(
          getScopedStorageKey(scope, "savedPpts"),
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
    if (activeLibraryPptId === id) {
      setPptDeck((prev) => ({ ...prev, name: trimmed }));
    }
  }, [activeLibraryPptId]);

  const duplicatePptInLibrary = useCallback(
    (id: string): SavedPptItem | null => {
      const found = savedPptsRef.current.find((p) => p.id === id);
      if (!found) return null;
      return savePptToLibrary(found.deck, `${found.name}（副本）`);
    },
    [savePptToLibrary]
  );

  const deletePptFromLibrary = useCallback(
    (id: string) => {
      const scope = accountScopeRef.current;
      setSavedPpts((prev) => {
        const next = prev.filter((p) => p.id !== id);
        try {
          window.localStorage.setItem(
            getScopedStorageKey(scope, "savedPpts"),
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        if (activeLibraryPptId === id) {
          const fallback = next[0] ?? null;
          setActiveLibraryPptId(fallback ? fallback.id : null);
          try {
            if (fallback) {
              window.localStorage.setItem(
                getScopedStorageKey(scope, "activeLibPpt"),
                fallback.id
              );
            } else {
              window.localStorage.removeItem(
                getScopedStorageKey(scope, "activeLibPpt")
              );
            }
          } catch {
            // ignore
          }
          if (fallback) {
            skipNextPptLibSyncRef.current = true;
            setPptDeck(fallback.deck);
          }
        }
        return next;
      });
    },
    [activeLibraryPptId]
  );

  const allReplaySessions = useMemo(() => replayHistory, [replayHistory]);

  void INITIAL_RESUME;

  const importBasicProfileFromTrack = useCallback(
    (sourceTrack: WorkflowTrack): boolean => {
      if (typeof window === "undefined") return false;
      const scope = accountScopeRef.current;
      const src =
        safeReadJson<ResumeProfile>(
          getTrackScopedKey(scope, sourceTrack, "resume")
        ) ??
        (sourceTrack === "career"
          ? safeReadJson<ResumeProfile>(getScopedStorageKey(scope, "resume"))
          : null);
      if (!src || !src.education) return false;
      setResume((prev) => ({
        ...prev,
        name: src.name || prev.name,
        phone: src.phone || prev.phone,
        email: src.email || prev.email,
        github: src.github || prev.github,
        city: src.city || prev.city,
        age: src.age ?? prev.age,
        ethnicity: src.ethnicity ?? prev.ethnicity,
        politicalStatus: src.politicalStatus ?? prev.politicalStatus,
        avatarDataUrl: src.avatarDataUrl ?? prev.avatarDataUrl,
        courses: src.courses || prev.courses,
        education: {
          ...prev.education,
          school: src.education.school || prev.education.school,
          major: src.education.major || prev.education.major,
          period: src.education.period || prev.education.period,
          gpa: src.education.gpa || prev.education.gpa,
          honors: src.education.honors || prev.education.honors,
        },
      }));
      return true;
    },
    []
  );

  const contextValue = useMemo(
    () => ({
      workflowTrack,
      setWorkflowTrack,
      hasChosenTrack,
      resetTrackChoice,
      uiFontScale,
      setUiFontScale,
      uiFontSizePx,
      setUiFontSizePx,
      activeTemplateId,
      setActiveTemplateId,
      savedResumes,
      activeLibraryResumeId,
      setActiveLibraryResume,
      updateSavedResumeInLibrary,
      saveResumeToLibrary,
      loadResumeFromLibrary,
      renameResumeInLibrary,
      deleteResumeFromLibrary,
      backdropStyle,
      cycleBackdropStyle,
      user,
      accountScope,
      authModalOpen,
      authMode,
      authRedirectTo,
      openAuthModal,
      closeAuthModal,
      setAuthMode,
      loginWithPassword,
      loginWithOtp,
      registerAccount,
      resetPassword,
      loginWithOAuth,
      applyServerAccount,
      logout,
      resume,
      setResume,
      loadSampleResume,
      importBasicProfileFromTrack,
      jdText,
      setJdText,
      activeTargetJob,
      setActiveTargetJob,
      pptDeck,
      setPptDeck,
      savedPpts,
      activeLibraryPptId,
      savePptToLibrary,
      setActiveLibraryPpt,
      renamePptInLibrary,
      duplicatePptInLibrary,
      deletePptFromLibrary,
      activeSkin,
      setActiveSkin,
      adoptedDiffIds,
      toggleAdoptDiff,
      aiConfig,
      setAiConfig,
      serverAiReady,
      serverAiModel,
      hasAiAccess,
      savedAiProfiles,
      saveAiProfile,
      selectAiProfile,
      deleteAiProfile,
      isAiConfigOpen,
      setAiConfigOpen,
      commandOpen,
      setCommandOpen,
      copilotOpen,
      setCopilotOpen,
      ragDocs,
      addRagDoc,
      removeRagDoc,
      loadSampleRagDocs,
      replayHistory,
      allReplaySessions,
      latestReplay: replayHistory[0] ?? null,
      saveReplaySession,
      deleteReplaySession,
      clearReplayHistory,
      works,
      selectedWorkId,
      setSelectedWorkId,
      addCustomWork,
      removeCustomWork,
      lastSavedAt,
      isPrivacyDrawerOpen,
      setPrivacyDrawerOpen,
      sampleToast: null as string | null,
      triggerToast,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      workflowTrack,
      hasChosenTrack,
      uiFontScale,
      uiFontSizePx,
      activeTemplateId,
      savedResumes,
      activeLibraryResumeId,
      backdropStyle,
      user,
      accountScope,
      authModalOpen,
      authMode,
      authRedirectTo,
      resume,
      jdText,
      activeTargetJob,
      pptDeck,
      savedPpts,
      activeLibraryPptId,
      activeSkin,
      adoptedDiffIds,
      aiConfig,
      serverAiReady,
      serverAiModel,
      hasAiAccess,
      savedAiProfiles,
      isAiConfigOpen,
      commandOpen,
      copilotOpen,
      ragDocs,
      replayHistory,
      allReplaySessions,
      works,
      selectedWorkId,
      lastSavedAt,
      isPrivacyDrawerOpen,
      triggerToast,
    ]
  );

  return (
    <FlowStageToastContext.Provider value={sampleToast}>
      <FlowStageContext.Provider value={contextValue}>
        {children}
      </FlowStageContext.Provider>
    </FlowStageToastContext.Provider>
  );
}

const FlowStageToastContext = createContext<string | null>(null);

export function useFlowStageToast() {
  return useContext(FlowStageToastContext);
}

export function useFlowStage() {
  const ctx = useContext(FlowStageContext);
  if (!ctx) {
    throw new Error("useFlowStage must be used within a FlowStageProvider");
  }
  return ctx;
}
