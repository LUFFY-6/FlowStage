"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Eye,
  EyeOff,
  ArrowLeft,
  Check,
  QrCode,
  ShieldCheck,
  KeyRound,
  Smartphone,
  Mail,
  User,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { FlowStageMark } from "@/components/ui/flowstage-mark";
import { useFlowStage } from "@/lib/flowstage-store";

function isValidEmailOrPhone(val: string): boolean {
  const v = val.trim();
  const phoneRegex = /^1[3-9]\d{9}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return phoneRegex.test(v) || emailRegex.test(v);
}

function calcPasswordStrength(pwd: string): {
  score: number;
  label: string;
} {
  if (!pwd) return { score: 0, label: "待输入" };
  let s = 0;
  if (pwd.length >= 8) s += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) s += 1;
  if (/\d/.test(pwd)) s += 1;
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) s += 1;
  const labels = ["太短", "弱", "中", "强", "极强"];
  return { score: Math.max(1, s), label: labels[Math.max(1, s)] };
}

export function AuthModal() {
  const router = useRouter();
  const {
    authModalOpen,
    authMode,
    authRedirectTo,
    closeAuthModal,
    setAuthMode,
    loginWithPassword,
    loginWithOtp,
    registerAccount,
    resetPassword,
    loginWithOAuth,
    loadSampleRagDocs,
    triggerToast,
  } = useFlowStage();

  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [viewingTerms, setViewingTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wechatScanned, setWechatScanned] = useState(false);

  useEffect(() => {
    setErrorMsg(null);
    setViewingTerms(false);
    setWechatScanned(false);
  }, [authMode, authModalOpen]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAuthModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authModalOpen, closeAuthModal]);

  const pwdStrength = useMemo(() => calcPasswordStrength(password), [password]);

  const completeAndNavigate = () => {
    closeAuthModal();
    if (authRedirectTo) {
      router.push(authRedirectTo);
    }
  };

  const handleSendOtp = () => {
    setErrorMsg(null);
    if (!isValidEmailOrPhone(identifier)) {
      setErrorMsg("请输入正确的 11 位手机号码或电子邮箱地址");
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setCountdown(60);
    triggerToast(`【安全中心】验证码 ${code} 已发送，5 分钟内有效`);
  };

  const handlePasswordSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!identifier.trim()) {
      setErrorMsg("请输入手机号或邮箱");
      return;
    }
    if (!password) {
      setErrorMsg("请输入登录密码");
      return;
    }
    const res = loginWithPassword(identifier, password, rememberMe);
    if (!res.ok) {
      setErrorMsg(res.error || "登录失败");
      return;
    }
    completeAndNavigate();
  };

  const handleOtpSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidEmailOrPhone(identifier)) {
      setErrorMsg("请输入正确的手机号或邮箱");
      return;
    }
    if (!generatedOtp) {
      setErrorMsg("请先点击「获取验证码」");
      return;
    }
    if (otpInput.trim() !== generatedOtp) {
      setErrorMsg("验证码输入错误，请核对上方收到的 6 位数字");
      return;
    }
    loginWithOtp(identifier, rememberMe);
    completeAndNavigate();
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg("请填写你的姓名或昵称");
      return;
    }
    if (!isValidEmailOrPhone(identifier)) {
      setErrorMsg("请输入有效的 11 位手机号或电子邮箱");
      return;
    }
    if (!generatedOtp || otpInput.trim() !== generatedOtp) {
      setErrorMsg("请先获取并输入正确的 6 位验证码");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("登录密码长度至少需要 8 位字符");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("两次输入的密码不一致，请重新核对");
      return;
    }
    if (!agreeTerms) {
      setErrorMsg("注册前请阅读并勾选同意《用户服务协议》与《隐私政策》");
      return;
    }
    const res = registerAccount({ name, identifier, password });
    if (!res.ok) {
      setErrorMsg(res.error || "注册失败");
      return;
    }
    completeAndNavigate();
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidEmailOrPhone(identifier)) {
      setErrorMsg("请输入绑定的手机号或邮箱");
      return;
    }
    if (!generatedOtp || otpInput.trim() !== generatedOtp) {
      setErrorMsg("请获取并输入正确的 6 位安全验证码");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("新密码长度不能少于 8 位");
      return;
    }
    const res = resetPassword(identifier, password);
    if (!res.ok) {
      setErrorMsg(res.error || "重置失败");
      return;
    }
    setGeneratedOtp(null);
    setOtpInput("");
    setAuthMode("signin");
  };

  const handleOAuth = (
    provider: "github" | "google" | "microsoft" | "wechat" | "demo"
  ) => {
    loginWithOAuth(provider);
    if (provider === "demo") {
      void loadSampleRagDocs();
    }
    completeAndNavigate();
  };

  const inputStyle =
    "w-full h-11 rounded-full bg-[#1e1e21] border border-white/[0.14] pl-10 pr-4 text-[13.5px] text-white placeholder:text-[#78787d] outline-none focus:border-white/55 focus:bg-[#252529] transition-all";

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAuthModal}
            className="fixed inset-0 bg-black/72 backdrop-blur-md"
          />

          {/* Monochrome Obsidian Auth Card */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-[28px] bg-[#121214]/95 border border-white/[0.16] p-6 sm:p-7 text-white shadow-[0_28px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl"
          >
            {/* Header Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-[0_4px_14px_rgba(0,0,0,0.2)]">
                  <FlowStageMark />
                </div>
                <div>
                  <div className="text-base font-semibold leading-none tracking-tight text-white">
                    {authMode === "signup"
                      ? "注册 FlowStage 账号"
                      : authMode === "forgot"
                      ? "找回与重置密码"
                      : authMode === "wechat"
                      ? "微信扫码安全登录"
                      : "欢迎登录 FlowStage"}
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#8e8e8e]">
                    {authMode === "signup"
                      ? "创建你的个人求职与答辩实训通行证"
                      : authMode === "forgot"
                      ? "通过安全验证码重置登录密码"
                      : authMode === "wechat"
                      ? "使用手机微信扫一扫一键登录"
                      : "登录以同步你的简历、PPT 与演练记录"}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="关闭窗口"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#28282a] text-[#c8c8c8] hover:bg-[#343438] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* White Pill Mode Switcher (Matches Landing Nav Pill Language) */}
            {(authMode === "signin" ||
              authMode === "otp" ||
              authMode === "signup") && (
              <div className="mt-5 flex h-10 items-center justify-around rounded-full bg-white p-1 shadow-[0_4px_14px_rgba(0,0,0,0.16)]">
                {[
                  { id: "signin" as const, label: "密码登录" },
                  { id: "otp" as const, label: "验证码登录" },
                  { id: "signup" as const, label: "注册账号" },
                ].map((tab) => {
                  const active = authMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAuthMode(tab.id)}
                      className={`relative flex-1 h-full rounded-full text-xs font-medium transition-opacity cursor-pointer ${
                        active
                          ? "text-[#111111] opacity-100 font-semibold"
                          : "text-[#2e2e2e] opacity-50 hover:opacity-80"
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 left-1/2 -translate-x-1/2 h-[3px] w-[3px] rounded-full bg-black shadow-[-5px_0_0_#000,5px_0_0_#000]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Simulated Verification Code Banner (Clickable Auto-Fill) */}
            {generatedOtp &&
              (authMode === "otp" ||
                authMode === "signup" ||
                authMode === "forgot") && (
                <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-[#28282a] border border-white/25 px-3.5 py-2.5 text-xs">
                  <span className="text-[#c8c8c8]">
                    已发验证码：
                    <strong className="ml-1 font-mono text-white tracking-widest">
                      {generatedOtp}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpInput(generatedOtp)}
                    className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-black cursor-pointer hover:opacity-90"
                  >
                    一键填入
                  </button>
                </div>
              )}

            {/* Error Alert */}
            {errorMsg && (
              <div className="mt-4 rounded-2xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200">
                {errorMsg}
              </div>
            )}

            {/* Inline Terms & Privacy Viewer */}
            {viewingTerms ? (
              <div className="mt-5 space-y-4">
                <div className="max-h-56 overflow-y-auto rounded-2xl bg-[#1c1c1f] border border-white/10 p-4 text-xs leading-relaxed text-[#c4c2c3] space-y-2">
                  <div className="font-semibold text-white">
                    《FlowStage 用户服务协议与端侧隐私声明》
                  </div>
                  <p>
                    1. 实景演练过程中产生的摄像头画面与麦克风声纹均在您的本地浏览器沙箱内完成实时特征计算，0 视频帧上传至公网服务器。
                  </p>
                  <p>
                    2. 您创建的简历、PPT 文稿与账号凭证采用加密存储，您随时享有导出、修改与彻底注销删除的完整权利。
                  </p>
                  <p>
                    3. 请勿利用平台编造虚假学历或违反法律法规的内容，平台提供防穿帮真实性校验辅助。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAgreeTerms(true);
                    setViewingTerms(false);
                  }}
                  className="w-full h-11 rounded-full bg-white text-black text-xs font-semibold cursor-pointer"
                >
                  我已阅读并同意协议
                </button>
              </div>
            ) : authMode === "wechat" ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-3xl bg-white p-4 text-black shadow-lg">
                  {wechatScanned ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="grid h-12 w-12 place-items-center rounded-full bg-black text-white">
                        <Check className="w-6 h-6" strokeWidth={2} />
                      </div>
                      <span className="text-xs font-semibold">扫码成功</span>
                    </div>
                  ) : (
                    <>
                      <QrCode className="h-28 w-28 text-zinc-900" strokeWidth={1.5} />
                      <span className="mt-1 text-[10px] font-medium text-zinc-500">
                        微信扫一扫安全登录
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAuthMode("signin")}
                    className="h-10 rounded-full bg-[#28282a] px-4 text-xs text-[#c8c8c8] hover:text-white cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>返回账号登录</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWechatScanned(true);
                      window.setTimeout(() => handleOAuth("wechat"), 420);
                    }}
                    className="h-10 rounded-full bg-white px-5 text-xs font-semibold text-black cursor-pointer hover:scale-[1.02] transition-transform"
                  >
                    模拟手机微信确认登录
                  </button>
                </div>
              </div>
            ) : authMode === "signin" ? (
              <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3.5">
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="手机号 / 邮箱（演示：demo@flowstage.ai）"
                    autoComplete="username"
                    className={inputStyle}
                  />
                </div>

                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="登录密码（演示密码：FlowStage2026）"
                    autoComplete="current-password"
                    className={`${inputStyle} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "隐藏密码" : "显示密码"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8e8e8e] hover:text-white cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between px-1 text-xs text-[#8e8e8e]">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-white"
                    />
                    <span>7 天内保持登录</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setAuthMode("forgot")}
                    className="text-[#c8c8c8] hover:text-white cursor-pointer"
                  >
                    忘记密码？
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-white text-black text-[14px] font-semibold shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_0_22px_rgba(255,255,255,0.28)] hover:scale-[1.01] transition-transform cursor-pointer"
                >
                  立即登录
                </button>
              </form>
            ) : authMode === "otp" ? (
              <form onSubmit={handleOtpSignIn} className="mt-5 space-y-3.5">
                <div className="relative">
                  <Smartphone
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="输入 11 位手机号或邮箱（未注册自动创建）"
                    className={inputStyle}
                  />
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ShieldCheck
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="6 位数字验证码"
                      className={`${inputStyle} font-mono tracking-widest`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={handleSendOtp}
                    className="h-11 shrink-0 rounded-full bg-[#28282a] border border-white/20 px-4 text-xs font-medium text-[#c8c8c8] hover:bg-[#323234] hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {countdown > 0 ? `${countdown}s 后重发` : "获取验证码"}
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-white text-black text-[14px] font-semibold shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_0_22px_rgba(255,255,255,0.28)] hover:scale-[1.01] transition-transform cursor-pointer"
                >
                  验证并登录
                </button>
              </form>
            ) : authMode === "signup" ? (
              <form onSubmit={handleRegister} className="mt-5 space-y-3">
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="真实姓名或昵称"
                    className={inputStyle}
                  />
                </div>

                <div className="relative">
                  <Smartphone
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="绑定 11 位手机号或常用邮箱"
                    className={inputStyle}
                  />
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ShieldCheck
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="6 位验证码"
                      className={`${inputStyle} font-mono tracking-widest`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={handleSendOtp}
                    className="h-11 shrink-0 rounded-full bg-[#28282a] border border-white/20 px-4 text-xs font-medium text-[#c8c8c8] hover:bg-[#323234] hover:text-white disabled:opacity-50 cursor-pointer"
                  >
                    {countdown > 0 ? `${countdown}s` : "获取验证码"}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                      strokeWidth={1.75}
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="设置密码（至少 8 位，建议含字母与数字）"
                      className={`${inputStyle} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8e8e8e] hover:text-white cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                  </div>

                  {/* Real-time 4-Bar Password Strength Indicator */}
                  <div className="flex items-center gap-2 px-2">
                    <div className="grid flex-1 grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1 rounded-full transition-colors ${
                            pwdStrength.score >= bar
                              ? pwdStrength.score >= 3
                                ? "bg-white"
                                : "bg-[#a1a1aa]"
                              : "bg-white/10"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[10.5px] text-[#8e8e8e]">
                      强度: {pwdStrength.label}
                    </span>
                  </div>
                </div>

                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次确认登录密码"
                    className={inputStyle}
                  />
                </div>

                <label className="flex items-start gap-2 px-1 pt-0.5 text-[11.5px] text-[#8e8e8e] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 rounded accent-white"
                  />
                  <span>
                    我已阅读并同意{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setViewingTerms(true);
                      }}
                      className="text-white underline underline-offset-2 cursor-pointer"
                    >
                      《用户服务协议与端侧隐私声明》
                    </button>
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-white text-black text-[14px] font-semibold shadow-[0_0_0_1px_rgba(255,255,255,0.15),0_0_22px_rgba(255,255,255,0.28)] hover:scale-[1.01] transition-transform cursor-pointer"
                >
                  完成注册并进入工作台
                </button>
              </form>
            ) : (
              /* Forgot Password Flow */
              <form onSubmit={handleResetPassword} className="mt-5 space-y-3.5">
                <button
                  type="button"
                  onClick={() => setAuthMode("signin")}
                  className="inline-flex items-center gap-1 text-xs text-[#c8c8c8] hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>返回密码登录</span>
                </button>

                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="输入已注册的手机号或邮箱"
                    className={inputStyle}
                  />
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ShieldCheck
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="6 位安全验证码"
                      className={`${inputStyle} font-mono tracking-widest`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={handleSendOtp}
                    className="h-11 shrink-0 rounded-full bg-[#28282a] border border-white/20 px-4 text-xs font-medium text-[#c8c8c8] hover:text-white cursor-pointer"
                  >
                    {countdown > 0 ? `${countdown}s` : "获取验证码"}
                  </button>
                </div>

                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8e8e8e]"
                    strokeWidth={1.75}
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="设置新密码（至少 8 位）"
                    className={inputStyle}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-white text-black text-[14px] font-semibold cursor-pointer"
                >
                  确认重置密码
                </button>
              </form>
            )}

            {/* Social / Enterprise OAuth + Competition Judge Quick-Entry */}
            {!viewingTerms && authMode !== "wechat" && (
              <div className="mt-5 pt-4 border-t border-white/[0.1] space-y-3">
                {/* Highlighted Judge Express Channel */}
                <button
                  type="button"
                  onClick={() => handleOAuth("demo")}
                  className="group relative flex w-full items-center justify-between overflow-hidden rounded-2xl border border-[#e5c3a8]/30 bg-gradient-to-r from-[#e5c3a8]/14 via-[#c9a39b]/10 to-white/[0.04] px-3.5 py-2.5 text-left transition-all hover:border-[#e5c3a8]/55 hover:from-[#e5c3a8]/22 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e5c3a8]/18 text-[#e5c3a8] border border-[#e5c3a8]/30">
                      <Sparkles className="w-4 h-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">
                        传智杯评审专家 · 一键免密体验
                      </div>
                      <div className="text-[10.5px] text-white/60 truncate">
                        自动载入示例项目知识库与完整 AI 领航工作台
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#e5c3a8] transition-transform group-hover:translate-x-0.5" />
                </button>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[11px] text-[#8e8e8e]">
                    其他方式快捷登录
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[
                    {
                      id: "wechat" as const,
                      label: "微信",
                      onClick: () => setAuthMode("wechat"),
                      svg: (
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                          <path d="M9.5 4C5.36 4 2 6.86 2 10.4c0 2.02 1.1 3.82 2.82 5l-.72 2.16 2.52-1.26c.9.25 1.87.38 2.88.38.28 0 .56-.02.84-.04a5.4 5.4 0 0 1-.24-1.6c0-3.16 2.94-5.72 6.56-5.72.24 0 .48.01.71.03C16.69 6.29 13.4 4 9.5 4zm-2.3 5a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9zm4.6 0a.95.95 0 1 1 0-1.9.95.95 0 0 1 0 1.9zm10.2 6.04c0-2.66-2.55-4.82-5.7-4.82s-5.7 2.16-5.7 4.82c0 2.66 2.55 4.82 5.7 4.82.76 0 1.49-.12 2.16-.35l1.94.97-.55-1.66c1.31-.9 2.15-2.25 2.15-3.78zm-7.55-.82a.78.78 0 1 1 0-1.56.78.78 0 0 1 0 1.56zm3.7 0a.78.78 0 1 1 0-1.56.78.78 0 0 1 0 1.56z" />
                        </svg>
                      ),
                    },
                    {
                      id: "github" as const,
                      label: "GitHub",
                      onClick: () => handleOAuth("github"),
                      svg: (
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                          <path d="M12 2C6.48 2 2 6.58 2 12.24c0 4.52 2.87 8.36 6.84 9.71.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.24C22 6.58 17.52 2 12 2z" />
                        </svg>
                      ),
                    },
                    {
                      id: "google" as const,
                      label: "Google",
                      onClick: () => handleOAuth("google"),
                      svg: (
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                          <path d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.86-1.71 2.93-4.23 2.93-7.21 0-.42-.04-.84-.23-1.24zM12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.17-2.48c-.88.59-2.01.94-3.34.94-2.57 0-4.74-1.73-5.52-4.06H3.38v2.56A9.83 9.83 0 0 0 12.17 22zM6.65 14.02A5.9 5.9 0 0 1 6.34 12c0-.7.12-1.38.31-2.02V7.42H3.38A9.83 9.83 0 0 0 2.34 12c0 1.59.38 3.1 1.04 4.58l3.27-2.56zM12.17 5.92c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.98 14.82 2 12.17 2A9.83 9.83 0 0 0 3.38 7.42l3.27 2.56c.78-2.33 2.95-4.06 5.52-4.06z" />
                        </svg>
                      ),
                    },
                    {
                      id: "microsoft" as const,
                      label: "Microsoft",
                      onClick: () => handleOAuth("microsoft"),
                      svg: (
                        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
                          <path d="M3 3h8.5v8.5H3V3zm9.5 0H21v8.5h-8.5V3zM3 12.5h8.5V21H3v-8.5zm9.5 0H21V21h-8.5v-8.5z" />
                        </svg>
                      ),
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      title={item.label}
                      className="group flex h-9 items-center justify-center gap-1.5 rounded-full bg-[#242427] border border-white/[0.14] text-xs text-[#c8c8c8] hover:bg-white hover:text-black transition-all cursor-pointer"
                    >
                      {item.svg}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
