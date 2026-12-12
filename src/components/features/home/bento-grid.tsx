"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";

export function BentoGrid() {
  return (
    <section className="mx-auto max-w-[1120px] px-4 py-14 sm:py-18">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12 text-center"
      >
        <p className="font-mono text-xs tracking-[0.22em] uppercase text-fg-muted">
          FLOWSTAGE SUITE
        </p>
        <h2 className="font-sans font-bold tracking-tight mt-3 text-3xl sm:text-5xl font-normal tracking-wide text-fg">
          五大核心工坊，浑然一体
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* 01 · 简历工坊 */}
        <Link
          href="/resume"
          className="double-bezel block md:col-span-6 focus-visible:outline-none"
        >
          <SpotlightCard className="group h-[290px] p-7 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#28282a] border border-white/25 px-3 py-1 text-xs text-[#d4ced3]">
                <span className="font-sans font-bold tracking-tight text-white">01</span>
                <span>简历工坊</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-black shadow-[0_0_18px_rgba(255,255,255,0.22)] transition-transform duration-300 group-hover:scale-108">
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
              </span>
            </div>

            <div className="my-auto grid grid-cols-12 gap-4 items-center pt-3">
              <div className="col-span-6">
                <h3 className="font-sans font-bold tracking-tight text-2xl sm:text-3xl leading-snug text-fg">
                  从零起笔，
                  <span className="block text-[#e8d5ce]">逐句精修。</span>
                </h3>
              </div>

              {/* Crisp Tangible Mini A4 + Diff Micro-UI */}
              <div className="col-span-6 rounded-2xl bg-white p-4 text-zinc-900 shadow-[0_18px_40px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:-translate-y-1">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                  <span className="text-xs font-bold">陈思远 · A4</span>
                  <span className="font-sans font-bold tracking-tight text-[11px] text-zinc-500">
                    STAR
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  <div className="h-2 w-4/5 rounded-full bg-zinc-200" />
                  <div className="rounded-lg bg-zinc-900 px-2.5 py-1.5 font-mono text-[10px] text-white">
                    + 20 并发延迟 &lt; 65ms
                  </div>
                  <div className="h-2 w-2/3 rounded-full bg-zinc-200" />
                </div>
              </div>
            </div>
          </SpotlightCard>
        </Link>

        {/* 02 · PPT 工坊 */}
        <Link
          href="/ppt"
          className="double-bezel block md:col-span-6 focus-visible:outline-none"
        >
          <SpotlightCard className="group h-[290px] p-7 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#28282a] border border-white/25 px-3 py-1 text-xs text-[#d4ced3]">
                <span className="font-sans font-bold tracking-tight text-white">02</span>
                <span>PPT 工坊</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-black shadow-[0_0_18px_rgba(255,255,255,0.22)] transition-transform duration-300 group-hover:scale-108">
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
              </span>
            </div>

            <div className="my-auto grid grid-cols-12 gap-4 items-center pt-3">
              <div className="col-span-6">
                <h3 className="font-sans font-bold tracking-tight text-2xl sm:text-3xl leading-snug text-fg">
                  预设模板，
                  <span className="block text-[#e8d5ce]">挑中即改。</span>
                </h3>
              </div>

              {/* Live 16:9 Warm Dune Slide Stack Micro-UI */}
              <div className="col-span-6 relative h-28 flex items-center justify-center">
                <div className="absolute inset-x-3 -top-2 aspect-video rounded-xl bg-white/[0.06] border border-white/15 scale-92" />
                <div className="relative w-full aspect-video rounded-xl bg-gradient-to-br from-[#2a1d24] via-[#1c151c] to-[#0e0b10] border border-white/25 p-3.5 flex flex-col justify-between shadow-xl transition-transform duration-500 group-hover:-translate-y-1">
                  <div className="flex items-center justify-between font-mono text-[9px] text-[#e8d5ce]">
                    <span>16:9 DECK</span>
                    <span>01 / 04</span>
                  </div>
                  <div className="font-sans font-bold tracking-tight text-xs text-white">
                    竞赛路演与论文答辩
                  </div>
                  <div className="flex gap-1.5">
                    <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px] text-white">
                      5 套主题
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#d4ced3]">
                      在线直改
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </Link>

        {/* 03 · 标杆范例 */}
        <Link
          href="/templates"
          className="double-bezel block md:col-span-4 focus-visible:outline-none"
        >
          <SpotlightCard className="group h-[265px] p-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#28282a] border border-white/25 px-3 py-1 text-xs text-[#d4ced3]">
                <span className="font-sans font-bold tracking-tight text-white">03</span>
                <span>标杆范例</span>
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-fg-muted group-hover:text-fg transition-colors"
                strokeWidth={1.75}
              />
            </div>

            <div className="my-4 flex items-end justify-between border-y border-white/12 py-4">
              <span className="font-sans font-bold tracking-tight text-4xl text-fg">50+</span>
              <span className="font-mono text-xs text-[#e8d5ce]">
                前端 · 算法 · 产品 · 保研
              </span>
            </div>

            <h3 className="font-sans font-bold tracking-tight text-xl text-fg">
              名企一页 A4 原件库
            </h3>
          </SpotlightCard>
        </Link>

        {/* 04 · 演练舞台 */}
        <Link
          href="/studio"
          className="double-bezel block md:col-span-4 focus-visible:outline-none"
        >
          <SpotlightCard className="group h-[265px] p-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#28282a] border border-white/25 px-3 py-1 text-xs text-[#d4ced3]">
                <span className="font-sans font-bold tracking-tight text-white">04</span>
                <span>演练舞台</span>
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-fg-muted group-hover:text-fg transition-colors"
                strokeWidth={1.75}
              />
            </div>

            <div className="my-4 flex items-end justify-between border-y border-white/12 py-4">
              <span className="font-sans font-bold tracking-tight text-4xl text-fg">0 帧</span>
              <span className="font-mono text-xs text-[#e8d5ce]">
                本地视线 · 语音转字幕
              </span>
            </div>

            <h3 className="font-sans font-bold tracking-tight text-xl text-fg">
              端侧实景面试与控时彩排
            </h3>
          </SpotlightCard>
        </Link>

        {/* 05 · 复盘中心 */}
        <Link
          href="/replay"
          className="double-bezel block md:col-span-4 focus-visible:outline-none"
        >
          <SpotlightCard className="group h-[265px] p-7">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#28282a] border border-white/25 px-3 py-1 text-xs text-[#d4ced3]">
                <span className="font-sans font-bold tracking-tight text-white">05</span>
                <span>复盘中心</span>
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-fg-muted group-hover:text-fg transition-colors"
                strokeWidth={1.75}
              />
            </div>

            <div className="my-4 flex items-end justify-between border-y border-white/12 py-4">
              <span className="font-sans font-bold tracking-tight text-4xl text-fg">87.6</span>
              <span className="font-mono text-xs text-[#e8d5ce]">
                五维图谱 · 时间轴定帧
              </span>
            </div>

            <h3 className="font-sans font-bold tracking-tight text-xl text-fg">
              多轨声纹对齐与高分示范
            </h3>
          </SpotlightCard>
        </Link>
      </div>
    </section>
  );
}
