"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { CosmicSpaceCanvas } from "@/components/layout/cosmic-space-canvas";
import { useFlowStage } from "@/lib/flowstage-store";
import { cn } from "@/lib/utils";

export function LoginPageView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { applyServerAccount, triggerToast } = useFlowStage();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          name: mode === "register" ? name : undefined,
          identifier,
          password,
          inviteCode: mode === "login" && showInvite ? inviteCode : undefined,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: {
          id: string;
          ownerId: string;
          name: string;
          identifier: string;
          role: "user" | "reviewer";
        };
      };

      if (!res.ok || !data.ok || !data.user) {
        setError(data.error || "登录失败，请核对账号信息");
        return;
      }

      applyServerAccount({
        id: data.user.ownerId,
        name: data.user.name,
        identifier: data.user.identifier,
        role: data.user.role,
      });

      triggerToast(
        data.user.role === "reviewer"
          ? `已验证评审身份：${data.user.name}（已自动解锁专属服务端在线 AI 密钥）`
          : `欢迎回来，${data.user.name}`
      );

      const redirect = searchParams.get("redirect");
      if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) {
        router.push(redirect);
        return;
      }

      if (data.user.role === "reviewer") {
        router.push("/judge");
      } else {
        router.push("/workspace");
      }
    } catch {
      setError("网络连接异常，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#060913] text-[#ecece9] flex flex-col">
      <div className="pointer-events-none fixed inset-0">
        <CosmicSpaceCanvas variant="hero" paused={false} />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-medium text-[#e6e7e3] hover:bg-white/[0.12] backdrop-blur-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回首页</span>
        </Link>
        <span className="text-xs font-semibold tracking-wide text-[#e6cf98]">
          FlowStage · 心流演练场
        </span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-md rounded-3xl border border-white/[0.14] bg-[#0e1424]/88 p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e6cf98]/30 bg-[#e6cf98]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#f0e1b9]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>服务端身份验证与数据归属隔离</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">
              {mode === "login" ? "登录 FlowStage" : "注册普通学生账号"}
            </h1>
            <p className="text-xs text-[#a5a6a1] leading-relaxed">
              {mode === "login"
                ? "学生用户与评审专家均在此通过独立账号登录；系统根据服务端验证身份分配角色与隔离工作区。"
                : "创建个人账号保存你的简历、材料体检与多赛道演练进度。"}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={cn(
                "min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                mode === "login"
                  ? "bg-[#e6cf98] text-[#141516]"
                  : "text-[#c8c9c4] hover:text-white"
              )}
            >
              账号登录
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={cn(
                "min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                mode === "register"
                  ? "bg-[#e6cf98] text-[#141516]"
                  : "text-[#c8c9c4] hover:text-white"
              )}
            >
              注册账号
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="login-name"
                  className="mb-1 block text-xs text-[#c8c9c4]"
                >
                  姓名 / 昵称
                </label>
                <input
                  id="login-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：林同学"
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090d18] px-3.5 text-sm text-white outline-none focus:border-[#e6cf98]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1 block text-xs text-[#c8c9c4]"
              >
                账号 / 邮箱
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="请输入邮箱或分配的独立账号"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090d18] px-3.5 text-sm text-white outline-none focus:border-[#e6cf98]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs text-[#c8c9c4]"
              >
                密码
              </label>
              <input
                id="login-password"
                type="password"
                required={!showInvite}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码（至少 6 位）"
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#090d18] px-3.5 text-sm text-white outline-none focus:border-[#e6cf98]"
              />
            </div>

            {mode === "login" && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowInvite((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] text-[#e6cf98] hover:underline cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{showInvite ? "收起评审邀请码输入框" : "使用评审邀请码登录（可选）"}</span>
                </button>
                {showInvite && (
                  <input
                    id="login-invite"
                    type="password"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="输入评审组分配的邀请码"
                    className="w-full min-h-[44px] rounded-xl border border-[#e6cf98]/35 bg-[#090d18] px-3.5 text-sm text-white outline-none focus:border-[#e6cf98]"
                  />
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-rose-500/12 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#e6cf98] text-sm font-semibold text-[#141516] hover:bg-[#f0ddad] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === "login" ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>{mode === "login" ? "验证并登录" : "创建账号并进入工作台"}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 text-center text-[11px] text-[#8f9299]">
            普通同学无需登录也可先
            <Link href="/workspace" className="text-[#e6cf98] hover:underline ml-1">
              直接进入工作台本地体验
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
