"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  KeyRound,
  ShieldCheck,
  Type,
  RefreshCw,
  Trash2,
  Check,
  Search,
  History,
  Sparkles,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import {
  useFlowStage,
  type SavedAiProfile,
} from "@/lib/flowstage-store";

const PRESETS = [
  {
    label: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
  },
  {
    label: "通义千问",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
  },
  {
    label: "硅基流动",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "Qwen/Qwen2.5-72B-Instruct",
  },
  {
    label: "智谱 GLM",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4-flash",
  },
  {
    label: "Kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "moonshot-v1-8k",
  },
  {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
];

function maskApiKey(key: string): string {
  const clean = key.trim();
  if (clean.length <= 10) return clean ? "••••••" : "未配置";
  return `${clean.slice(0, 5)}••••${clean.slice(-4)}`;
}

export function AiConfigDrawer() {
  const {
    user,
    isAiConfigOpen,
    setAiConfigOpen,
    aiConfig,
    setAiConfig,
    serverAiReady,
    serverAiModel,
    savedAiProfiles,
    saveAiProfile,
    selectAiProfile,
    deleteAiProfile,
    uiFontSizePx,
    setUiFontSizePx,
    triggerToast,
  } = useFlowStage();

  const [fetchingModels, setFetchingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [modelSearch, setModelSearch] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [reviewerManagedInfo, setReviewerManagedInfo] = useState<{
    unlocked: boolean;
    defaultModel: string;
  }>({ unlocked: false, defaultModel: "" });
  const [showCustomOverride, setShowCustomOverride] = useState(false);

  const isReviewerBound = reviewerManagedInfo.unlocked || serverAiReady;
  const boundModelName =
    reviewerManagedInfo.defaultModel || serverAiModel || "托管在线大模型";

  useEffect(() => {
    if (!isAiConfigOpen) return;
    let active = true;
    fetch("/api/ai", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setReviewerManagedInfo({
          unlocked: Boolean(data.reviewerManagedAiUnlocked),
          defaultModel: String(data.defaultModel || ""),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAiConfigOpen, user?.id, user?.role]);

  const handleTestReviewerManagedKey = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "test",
          allowServerFallback: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setTestResult({
          ok: true,
          message: `评审专线连通成功：${data.message || "服务端托管密钥运行正常"}`,
        });
        triggerToast("评委专属在线大模型连通测试通过");
      } else {
        setTestResult({
          ok: false,
          message: data.error || "评委专线连通失败，请检查服务端环境变量。",
        });
      }
    } catch {
      setTestResult({ ok: false, message: "网络连接异常，请稍后重试。" });
    } finally {
      setTesting(false);
    }
  };

  const activeProfile = useMemo(() => {
    const cleanUrl = aiConfig.baseUrl.trim().replace(/\/+$/, "").toLowerCase();
    const cleanKey = aiConfig.apiKey.trim().replace(/^Bearer\s+/i, "").trim();
    return savedAiProfiles.find(
      (p) =>
        p.baseUrl.trim().replace(/\/+$/, "").toLowerCase() === cleanUrl &&
        p.apiKey.trim() === cleanKey
    );
  }, [savedAiProfiles, aiConfig.baseUrl, aiConfig.apiKey]);

  const effectiveModels = useMemo(() => {
    const list =
      availableModels.length > 0
        ? availableModels
        : activeProfile?.availableModels || [];
    if (!modelSearch.trim()) return list;
    const kw = modelSearch.trim().toLowerCase();
    return list.filter((m) => m.toLowerCase().includes(kw));
  }, [availableModels, activeProfile, modelSearch]);

  const handleFetchModels = async () => {
    const cleanKey = aiConfig.apiKey.trim().replace(/^Bearer\s+/i, "").trim();
    const cleanUrl = aiConfig.baseUrl.trim();
    if (!cleanUrl || !cleanKey) {
      setTestResult({
        ok: false,
        message: "请先填写 API Base URL 与 API Key，再点击自动获取可用模型。",
      });
      return;
    }

    setFetchingModels(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: cleanKey,
          baseUrl: cleanUrl,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        models?: string[];
        error?: string;
      };

      if (data.ok && Array.isArray(data.models) && data.models.length > 0) {
        const fetched = data.models;
        setAvailableModels(fetched);
        setModelSearch("");

        const nextModel = fetched.includes(aiConfig.model.trim())
          ? aiConfig.model.trim()
          : fetched[0];

        const nextConfig = {
          apiKey: cleanKey,
          baseUrl: cleanUrl,
          model: nextModel,
        };
        setAiConfig(nextConfig);
        saveAiProfile(nextConfig, { availableModels: fetched });

        setTestResult({
          ok: true,
          message: `已自动获取 ${fetched.length} 个可用模型，当前已选中「${nextModel}」并保存至接入记录。`,
        });
        triggerToast(`已拉取 ${fetched.length} 个可用模型`);
      } else {
        setTestResult({
          ok: false,
          message:
            data.error ||
            "未能自动获取模型列表，请检查密钥与 URL 或手动输入模型名。",
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "拉取模型列表失败，请确认本地服务与网络连接正常。",
      });
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestAndSave = async () => {
    const cleanKey = aiConfig.apiKey.trim().replace(/^Bearer\s+/i, "").trim();
    const cleanUrl = aiConfig.baseUrl.trim();
    const cleanModel = aiConfig.model.trim();
    if (!cleanKey) {
      setTestResult({
        ok: false,
        message: "请先填入 API Key，未填时全站将运行内置本地算法引擎。",
      });
      return;
    }
    if (!cleanModel) {
      setTestResult({
        ok: false,
        message: "请先点击「自动获取可用模型」或在下方选择/输入模型名称。",
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "test",
          apiKey: cleanKey,
          baseUrl: cleanUrl,
          model: cleanModel,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const nextConfig = {
          apiKey: cleanKey,
          baseUrl: cleanUrl,
          model: cleanModel,
        };
        setAiConfig(nextConfig);
        saveAiProfile(nextConfig, {
          availableModels:
            availableModels.length > 0
              ? availableModels
              : activeProfile?.availableModels,
        });
        setTestResult({
          ok: true,
          message:
            data.message ||
            "连接成功，已保存配置。",
        });
        triggerToast("大模型连通测试通过并已保存记录");
      } else {
        setTestResult({
          ok: false,
          message: data.error || "连接失败，请核对 Key、模型名或接口地址",
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "无法访问本地服务接口，请确认服务已启动且网络通畅",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSelectProfile = (profile: SavedAiProfile) => {
    selectAiProfile(profile.id);
    setAvailableModels(profile.availableModels || []);
    setModelSearch("");
    setTestResult(null);
  };

  return (
    <Drawer
      open={isAiConfigOpen}
      onClose={() => setAiConfigOpen(false)}
      title="大模型接入 & 显示设置"
      subtitle={
        isReviewerBound
          ? "当前评委账号已直接绑定专属在线大模型，全程免填密钥、即点即用"
          : "输入接口地址与密钥即可自动获取可用模型，多组 API 自由切换"
      }
    >
      <div className="space-y-4">
        {isReviewerBound && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>评委账号已直接绑定专属 API（免填密钥）</span>
                </div>
                <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                  当前评委账号（{user?.name || "评审专家"}）已由服务端直接绑定在线大模型（当前模型：
                  <span className="font-mono text-white">{boundModelName}</span>
                  ），全站多 Agent 评委席、保研/考研/留学定位、VLM 图表提取、AI 领航与 PPT/简历精修均可直接满血运行，无需填入任何 Key。
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={testing}
              onClick={() => void handleTestReviewerManagedKey()}
              className="w-full border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
            >
              {testing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>一键测试评委专线在线大模型连通性</span>
            </Button>
            {testResult && !showCustomOverride && (
              <div
                className={`flex items-start gap-2 rounded-xl p-2.5 text-xs leading-relaxed break-all ${
                  testResult.ok
                    ? "bg-emerald-500/15 text-emerald-100 border border-emerald-400/30"
                    : "bg-[#d4969e]/15 text-[#f7d8dc] border border-[#d4969e]/35"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#d4969e]" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>
        )}
        {/* Global UI Font Size Slider */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/12 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#e8d5ce]">
              <Type className="w-4 h-4" />
              <span>全局界面字体大小</span>
            </div>
            <span className="text-[11px] font-mono text-white/90">
              {uiFontSizePx.toFixed(1).replace(/\.0$/, "")}px ·{" "}
              {Math.round((uiFontSizePx / 16) * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-medium text-fg-muted select-none">
              A
            </span>
            <input
              type="range"
              min={14}
              max={22}
              step={0.5}
              value={uiFontSizePx}
              aria-label="全局界面字体大小"
              onChange={(e) => setUiFontSizePx(Number(e.target.value))}
              className="flex-1 h-1.5 rounded-full appearance-none bg-white/15 accent-[#e8d5ce] cursor-pointer"
            />
            <span className="text-base font-semibold text-white select-none">
              A
            </span>
          </div>

          <div className="flex items-center justify-between text-[10px] text-fg-muted pt-0.5">
            {[
              { px: 14, label: "紧凑 14" },
              { px: 16, label: "标准 16" },
              { px: 18, label: "舒适 18" },
              { px: 20, label: "大屏 20" },
              { px: 22, label: "超大 22" },
            ].map((tick) => (
              <button
                key={tick.px}
                type="button"
                onClick={() => setUiFontSizePx(tick.px)}
                className={`cursor-pointer transition-colors ${
                  Math.abs(uiFontSizePx - tick.px) < 0.3
                    ? "text-[#e8d5ce] font-semibold"
                    : "hover:text-white"
                }`}
              >
                {tick.label}
              </button>
            ))}
          </div>
        </div>

        {/* Account API Status Card */}
        <div className="rounded-2xl bg-white/[0.04] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Cpu className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>当前账号推理引擎</span>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                aiConfig.apiKey.trim()
                  ? "bg-white/[0.08] text-[#e8d5ce]"
                  : reviewerManagedInfo.unlocked || serverAiReady
                  ? "bg-emerald-500/15 border border-emerald-400/35 text-emerald-200"
                  : "bg-white/[0.08] text-[#e8d5ce]"
              }`}
            >
              {aiConfig.apiKey.trim()
                ? `已接入 · ${aiConfig.model || "待选模型"}`
                : reviewerManagedInfo.unlocked || serverAiReady
                ? `评审专线已接入 · ${
                    reviewerManagedInfo.defaultModel || serverAiModel || "托管模型"
                  }`
                : "未接入（使用本地算法）"}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#a8a0a6]">
            {aiConfig.apiKey.trim()
              ? "当前优先使用你手动配置的自定义模型；清空密钥后将自动恢复默认通道。"
              : reviewerManagedInfo.unlocked || serverAiReady
              ? "当前评委账号已自动启用服务端托管大模型，全站 AI 功能均可直接点击运行；下方表单仅在你需要临时切换其他第三方模型时填写。"
              : "模型配置保存在当前浏览器。填写接口地址和密钥后可获取模型列表。"}
          </p>
        </div>

        {isReviewerBound && !aiConfig.apiKey.trim() && (
          <button
            type="button"
            onClick={() => setShowCustomOverride((v) => !v)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.05] px-3.5 py-2.5 text-xs text-[#a8a0a6] hover:text-white transition-colors text-left cursor-pointer"
          >
            {showCustomOverride
              ? "收起自定义第三方模型配置（继续使用评委专属绑定 API）"
              : "需要使用其他第三方模型？展开临时覆盖配置（评委通常无需填写）"}
          </button>
        )}

        {(!isReviewerBound || showCustomOverride || Boolean(aiConfig.apiKey.trim())) && (
          <>
        {/* Saved API Profiles History for 1-Click Switching */}
        {savedAiProfiles.length > 0 && (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <History className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>已保存的模型配置</span>
              </div>
              <span className="text-[11px] font-mono text-white/45">
                {savedAiProfiles.length} 组
              </span>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
              {savedAiProfiles.map((prof) => {
                const isActive = activeProfile?.id === prof.id;
                return (
                  <div
                    key={prof.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-all ${
                      isActive
                        ? "border-[#e8d5ce]/45 bg-[#e8d5ce]/10"
                        : "border-white/10 bg-black/25 hover:border-white/25 hover:bg-white/[0.05]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectProfile(prof)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        {isActive && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[#e8d5ce]" />
                        )}
                        <span className="text-xs font-semibold text-white truncate">
                          {prof.label}
                        </span>
                        <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-mono text-white/75 truncate max-w-[140px]">
                          {prof.model}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[10.5px] font-mono text-white/45 truncate">
                        <span className="truncate">{prof.baseUrl}</span>
                        <span>·</span>
                        <span className="shrink-0">{maskApiKey(prof.apiKey)}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAiProfile(prof.id)}
                      title="删除该条记录"
                      aria-label="删除该条记录"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/40 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Platform URL Shortcuts */}
        <div>
          <div className="text-[11px] font-medium text-[#a8a0a6] mb-2">
            快捷填充常用平台地址（也支持任意 OpenAI 兼容中转 URL）
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setAiConfig((prev) => ({
                    ...prev,
                    baseUrl: preset.baseUrl,
                    model: preset.model,
                  }));
                  setAvailableModels([]);
                  setTestResult(null);
                }}
                className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-[#d4ced3] hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 1: URL + Key -> Auto-fetch Models */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[#a8a0a6] mb-1.5">
              1. API Base URL（支持完整地址或带 /v1 前缀）
            </label>
            <input
              value={aiConfig.baseUrl}
              onChange={(e) =>
                setAiConfig((prev) => ({ ...prev, baseUrl: e.target.value }))
              }
              placeholder="https://api.deepseek.com/v1"
              className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs font-mono text-white outline-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.5)]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs text-[#a8a0a6] mb-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>2. API Key（自动去除多余空格或 Bearer 前缀）</span>
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={aiConfig.apiKey}
                onChange={(e) =>
                  setAiConfig((prev) => ({ ...prev, apiKey: e.target.value }))
                }
                placeholder="sk-..."
                className="flex-1 min-w-0 rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs font-mono text-white outline-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.5)]"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleFetchModels}
                disabled={fetchingModels}
                className="shrink-0 rounded-xl px-3 text-xs border-[#e8d5ce]/30 text-[#e8d5ce] hover:bg-[#e8d5ce]/15"
              >
                {fetchingModels ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>{fetchingModels ? "拉取中..." : "获取模型"}</span>
              </Button>
            </div>
          </div>

          {/* Step 2: Auto-Discovered Model Picker + Manual Fallback */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs text-[#a8a0a6]">
                <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>3. 选择模型（获取后自动列出，也可手填）</span>
              </label>
              {effectiveModels.length > 0 && (
                <span className="text-[11px] font-mono text-[#e8d5ce]">
                  共 {effectiveModels.length} 个可用
                </span>
              )}
            </div>

            {effectiveModels.length > 0 && (
              <div className="rounded-xl border border-white/12 bg-black/30 p-2.5 space-y-2">
                {effectiveModels.length > 6 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40" />
                    <input
                      value={modelSearch}
                      onChange={(e) => setModelSearch(e.target.value)}
                      placeholder="搜索筛选模型名称（如 deepseek / gpt / claude / qwen）..."
                      className="w-full rounded-lg bg-white/[0.05] pl-8 pr-3 py-1.5 text-[11.5px] text-white placeholder:text-white/35 outline-none border border-white/10 focus:border-[#e8d5ce]/45"
                    />
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {effectiveModels.slice(0, 60).map((modelId) => {
                    const selected = aiConfig.model.trim() === modelId;
                    return (
                      <button
                        key={modelId}
                        type="button"
                        onClick={() => {
                          const nextConfig = { ...aiConfig, model: modelId };
                          setAiConfig(nextConfig);
                          if (aiConfig.apiKey.trim()) {
                            saveAiProfile(nextConfig, {
                              availableModels:
                                availableModels.length > 0
                                  ? availableModels
                                  : activeProfile?.availableModels,
                            });
                          }
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-mono transition-all cursor-pointer border ${
                          selected
                            ? "bg-white text-black border-white font-semibold"
                            : "bg-white/[0.04] text-white/75 border-white/10 hover:border-white/30 hover:text-white"
                        }`}
                      >
                        {modelId}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <input
              value={aiConfig.model}
              onChange={(e) =>
                setAiConfig((prev) => ({ ...prev, model: e.target.value }))
              }
              placeholder="点击上方「获取模型」自动填充，或手动输入模型 ID"
              className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs font-mono text-white outline-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.5)]"
            />
          </div>
        </div>

        {testResult && (
          <div
            className={`flex items-start gap-2 rounded-2xl p-3.5 text-xs leading-relaxed break-all ${
              testResult.ok
                ? "bg-white/[0.08] text-[#e8d5ce] shadow-[inset_0_0_0_1px_rgba(232,213,206,0.3)]"
                : "bg-[#d4969e]/12 text-[#f7d8dc] shadow-[inset_0_0_0_1px_rgba(212,150,158,0.35)]"
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-white" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#d4969e]" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <Button
            variant="default"
            className="flex-1"
            onClick={handleTestAndSave}
            disabled={testing}
          >
            {testing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cpu className="w-4 h-4" />
            )}
            <span>{testing ? "正在连通测试..." : "测试连通并保存记录"}</span>
          </Button>
          {aiConfig.apiKey && (
            <Button
              variant="outline"
              onClick={() => {
                setAiConfig((prev) => ({ ...prev, apiKey: "" }));
                setAvailableModels([]);
                setTestResult(null);
                triggerToast(
                  isReviewerBound
                    ? "已清除自定义 Key，自动恢复评委账号专属绑定 API"
                    : "已清除当前 API Key，切回本地智能引擎"
                );
              }}
            >
              清空 Key
            </Button>
          )}
        </div>
          </>
        )}
      </div>
    </Drawer>
  );
}
