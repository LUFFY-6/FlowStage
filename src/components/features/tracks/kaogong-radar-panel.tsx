"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  Globe,
  ExternalLink,
  Copy,
  RefreshCw,
  Upload,
  Loader2,
  Sparkles,
  CheckCircle2,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { KaogongExamType, KaogongPosition } from "@/data/kaogong-data";
import type { LiveChannelStat } from "@/app/api/kaogong-fetch/route";

export const ALL_CHINA_PROVINCES = [
  "北京", "上海", "天津", "重庆", "广东", "江苏", "浙江", "四川",
  "湖北", "河南", "山东", "陕西", "福建", "辽宁", "湖南", "安徽",
  "河北", "山西", "江西", "吉林", "黑龙江", "云南", "贵州", "广西",
  "海南", "甘肃", "青海", "宁夏", "新疆", "内蒙古", "西藏",
] as const;

const PROVINCE_PINYIN_MAP: Record<string, { py: string; huatu: string }> = {
  北京: { py: "beijing", huatu: "bj" },
  上海: { py: "shanghai", huatu: "sh" },
  天津: { py: "tianjin", huatu: "tj" },
  重庆: { py: "chongqing", huatu: "cq" },
  广东: { py: "guangdong", huatu: "gd" },
  江苏: { py: "jiangsu", huatu: "js" },
  浙江: { py: "zhejiang", huatu: "zj" },
  四川: { py: "sichuan", huatu: "sc" },
  湖北: { py: "hubei", huatu: "hb" },
  河南: { py: "henan", huatu: "ha" },
  山东: { py: "shandong", huatu: "sd" },
  陕西: { py: "shaanxi", huatu: "sn" },
  福建: { py: "fujian", huatu: "fj" },
  辽宁: { py: "liaoning", huatu: "ln" },
  湖南: { py: "hunan", huatu: "hn" },
  安徽: { py: "anhui", huatu: "ah" },
  河北: { py: "hebei", huatu: "he" },
  山西: { py: "shanxi", huatu: "sx" },
  江西: { py: "jiangxi", huatu: "jx" },
  吉林: { py: "jilin", huatu: "jl" },
  黑龙江: { py: "heilongjiang", huatu: "hlj" },
  云南: { py: "yunnan", huatu: "yn" },
  贵州: { py: "guizhou", huatu: "gz" },
  广西: { py: "guangxi", huatu: "gx" },
  海南: { py: "hainan", huatu: "hi" },
  甘肃: { py: "gansu", huatu: "gs" },
  青海: { py: "qinghai", huatu: "qh" },
  宁夏: { py: "ningxia", huatu: "nx" },
  新疆: { py: "xinjiang", huatu: "xj" },
  内蒙古: { py: "neimenggu", huatu: "nmg" },
  西藏: { py: "xizang", huatu: "xz" },
};

function buildKaogongBookmarklet(origin: string): string {
  const fn = `(function(){try{
    var h=location.hostname||'';
    var src=h.indexOf('scs.gov')>-1?'国家公务员局':h.indexOf('cpta')>-1?'中国人事考试网':h.indexOf('shiyebian')>-1?'全国事业单位招聘网':h.indexOf('huatu')>-1?'华图职位库':h.indexOf('offcn')>-1?'中公职位库':h.indexOf('fenbi')>-1?'粉笔公考':h;
    var items=[];
    var tables=Array.prototype.slice.call(document.querySelectorAll('table'));
    for(var ti=0;ti<tables.length;ti++){
      var rows=Array.prototype.slice.call(tables[ti].querySelectorAll('tr'));
      if(rows.length<2)continue;
      var hCells=Array.prototype.slice.call(rows[0].querySelectorAll('th,td')).map(function(c){return (c.innerText||'').replace(/\\s+/g,'').trim();});
      var hasPosCol=hCells.some(function(x){return /(职位代码|岗位代码|招录机关|部门名称|招聘单位|职位名称|岗位名称)/.test(x);});
      if(!hasPosCol)continue;
      var findC=function(re){for(var k=0;k<hCells.length;k++){if(re.test(hCells[k]))return k;}return -1;};
      var cCode=findC(/职位代码|岗位代码|编号/);
      var cOrg=findC(/招录机关|部门名称|招聘单位|用人单位|单位/);
      var cTitle=findC(/职位名称|岗位名称|招考职位|职位/);
      var cMajor=findC(/专业/);
      var cDeg=findC(/学历/);
      var cReg=findC(/地区|地点|省份|考区|城市/);
      var cHead=findC(/人数|计划/);
      var cExp=findC(/年限|基层/);
      for(var ri=1;ri<rows.length&&items.length<50;ri++){
        var tds=Array.prototype.slice.call(rows[ri].querySelectorAll('td'));
        if(tds.length<2)continue;
        var g=function(idx){return idx>=0&&tds[idx]?(tds[idx].innerText||'').replace(/\\s+/g,' ').trim():'';};
        var org=g(cOrg),title=g(cTitle),code=g(cCode);
        if(!org&&!title)continue;
        items.push({positionCode:code,org:org||title,title:title||org,majorReq:g(cMajor)||'详见原网页',degreeReq:g(cDeg)||'本科及以上',region:g(cReg)||'',headcount:g(cHead),workExpReq:g(cExp)||'无限制',source:src,url:location.href,note:'整页职位表批量采集'});
      }
      if(items.length>0)break;
    }
    if(items.length===0){
      var h1=document.querySelector('h1,.article-title,.news-title,[class*="title"]');
      var title=(h1&&h1.innerText?h1.innerText:document.title||'公考招录公告').replace(/\\s+/g,' ').trim().slice(0,68);
      var raw=(document.body.innerText||'').replace(/\\r/g,'').replace(/\\n{3,}/g,'\\n\\n');
      var codeM=raw.match(/(?:职位代码|岗位代码)[：:\\s]*([0-9A-Za-z-]{6,16})/);
      var majM=raw.match(/(?:专业要求|所需专业|专业)[：:\\s]*([^\\n。；;]{2,60})/);
      var headM=raw.match(/(?:招录|招聘|招考)[^\\d]{0,6}(\\d{1,4})\\s*[人名]/);
      items.push({positionCode:codeM?codeM[1]:'',org:title.replace(/^20\\d{2}年/,'').slice(0,32),title:title,majorReq:majM?majM[1].trim():'详见原公告职位表',degreeReq:/硕士|研究生/.test(raw.slice(0,2000))?'硕士及以上':'本科及以上',headcount:headM?headM[1]:'',source:src,url:location.href,note:raw.slice(0,180).replace(/\\n/g,' ')});
    }
    var showToast=function(msg){var t=document.createElement('div');t.textContent=msg;t.style.cssText='position:fixed;top:24px;right:24px;z-index:2147483647;background:#101522;color:#e8d5ce;border:1px solid rgba(232,213,206,0.5);padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 12px 36px rgba(0,0,0,0.6);font-family:sans-serif;';document.body.appendChild(t);setTimeout(function(){t.remove();},3000);};
    fetch('${origin}/api/kaogong-inbox',{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify({items:items})}).then(function(){showToast('✓ 已批量回传 '+items.length+' 条真实公考岗（切回 FlowStage 自动入池）');}).catch(function(){alert('回传失败，请确认 FlowStage 本地服务正在运行');});
  }catch(e){alert('采集失败：'+e.message);}})();`;
  return `javascript:${fn.replace(/\n\s*/g, "")}`;
}

function findCol(headers: string[], patterns: RegExp[]): number {
  for (const re of patterns) {
    const idx = headers.findIndex((h) => re.test(h));
    if (idx >= 0) return idx;
  }
  return -1;
}

const KAOGONG_SNAPSHOT_KEY = "fs-kaogong-last-real-snapshot-v1";

interface CachedKaogongSnapshot {
  savedAt: string;
  telemetry: LiveTelemetry;
  positions: KaogongPosition[];
}

export interface LiveTelemetry {
  fetchedAt: string;
  durationMs: number;
  count: number;
  querySummary: string;
  channels: LiveChannelStat[];
}

export function KaogongRadarPanel({
  region,
  examType,
  major,
  keyword,
  onReplaceLiveResults,
  onAddSavedPositions,
  onToast,
}: {
  region: string;
  examType: KaogongExamType | "全部";
  major: string;
  keyword: string;
  onReplaceLiveResults: (
    items: KaogongPosition[],
    telemetry: LiveTelemetry
  ) => void;
  onAddSavedPositions: (items: KaogongPosition[], msg: string) => void;
  onToast: (msg: string) => void;
}) {
  const [liveLoading, setLiveLoading] = useState(false);
  const [telemetry, setTelemetry] = useState<LiveTelemetry | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [parsingExcel, setParsingExcel] = useState(false);
  const [syncingInbox, setSyncingInbox] = useState(false);
  const [showUrlRow, setShowUrlRow] = useState(false);
  const [cachedSnapshot, setCachedSnapshot] = useState<CachedKaogongSnapshot | null>(null);

  const bookmarkletRef = useRef<HTMLAnchorElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KAOGONG_SNAPSHOT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedKaogongSnapshot;
        if (Array.isArray(parsed?.positions) && parsed.positions.length > 0) {
          setCachedSnapshot(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (bookmarkletRef.current) {
      bookmarkletRef.current.setAttribute(
        "href",
        buildKaogongBookmarklet(window.location.origin)
      );
    }
  }, []);

  const pullInbox = useCallback(
    async (silentIfEmpty = true) => {
      setSyncingInbox(true);
      try {
        const res = await fetch("/api/kaogong-inbox", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const items = Array.isArray(data?.items)
          ? (data.items as KaogongPosition[])
          : [];
        if (items.length > 0) {
          await fetch("/api/kaogong-inbox", { method: "DELETE" });
          onAddSavedPositions(
            items,
            `已同步书签插件回传的 ${items.length} 条真实岗位到「收藏与实采池」！`
          );
        } else if (!silentIfEmpty) {
          onToast("暂无新的插件回传岗位（先去外部公考网站点击书签插件采集）");
        }
      } catch {
        // ignore
      } finally {
        setSyncingInbox(false);
      }
    },
    [onAddSavedPositions, onToast]
  );

  useEffect(() => {
    void pullInbox(true);
    const onFocus = () => void pullInbox(true);
    const onVis = () => {
      if (document.visibilityState === "visible") void pullInbox(true);
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [pullInbox]);

  const handleLivePull = async () => {
    setLiveLoading(true);
    try {
      const res = await fetch("/api/kaogong-fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "live_search",
          region,
          examType,
          major,
          keyword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.positions)) {
        onToast(data.error || "实时拉取失败，请稍后重试");
        return;
      }
      const querySummary = `${region === "全部" ? "全国热门省市" : region} · ${
        examType === "全部" ? "全部考类" : examType
      }${major ? ` · ${major}` : ""}`;
      const info: LiveTelemetry = {
        fetchedAt: data.fetchedAt || new Date().toLocaleTimeString("zh-CN"),
        durationMs: Number(data.durationMs || 0),
        count: data.positions.length,
        querySummary,
        channels: Array.isArray(data.channels) ? data.channels : [],
      };
      setTelemetry(info);
      onReplaceLiveResults(data.positions as KaogongPosition[], info);
      if (data.positions.length > 0) {
        const snap: CachedKaogongSnapshot = {
          savedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
          telemetry: info,
          positions: data.positions as KaogongPosition[],
        };
        setCachedSnapshot(snap);
        try {
          window.localStorage.setItem(KAOGONG_SNAPSHOT_KEY, JSON.stringify(snap));
        } catch {
          // ignore quota
        }
      }
      onToast(
        `已按「${querySummary}」实时拉取 ${data.positions.length} 条真实招录（耗时 ${info.durationMs}ms）`
      );
    } catch {
      if (cachedSnapshot && cachedSnapshot.positions.length > 0) {
        onToast("实时拉取超时，可点击「恢复上次实采」查看最近真实快照");
      } else {
        onToast("实时拉取超时，请检查网络连接");
      }
    } finally {
      setLiveLoading(false);
    }
  };

  const handleRestoreSnapshot = () => {
    if (!cachedSnapshot || cachedSnapshot.positions.length === 0) return;
    setTelemetry(cachedSnapshot.telemetry);
    onReplaceLiveResults(cachedSnapshot.positions, cachedSnapshot.telemetry);
    onToast(
      `已恢复 ${cachedSnapshot.savedAt} 实采的 ${cachedSnapshot.positions.length} 条真实招录（含原站链接）`
    );
  };

  const handleFetchUrl = async () => {
    if (!urlInput.trim()) {
      onToast("请先粘贴官方招录公告或职位详情网址");
      return;
    }
    setFetchingUrl(true);
    try {
      const res = await fetch("/api/kaogong-fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "fetch_url", url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.position) {
        onToast(data.error || "链接拉取失败");
        return;
      }
      onAddSavedPositions(
        [data.position as KaogongPosition],
        `已实时抓取「${data.position.org}」并存入收藏与实采池`
      );
      setUrlInput("");
      setShowUrlRow(false);
    } catch {
      onToast("链接拉取失败");
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleExcelUpload = async (file: File) => {
    setParsingExcel(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const parsed: KaogongPosition[] = [];
      const nowLabel = new Date().toLocaleString("zh-CN", { hour12: false });

      for (const sheetName of wb.SheetNames) {
        const sheet = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: "",
        });
        if (rows.length < 2) continue;

        let headerRowIdx = -1;
        let headers: string[] = [];
        for (let r = 0; r < Math.min(6, rows.length); r++) {
          const candidate = rows[r].map((c) =>
            String(c ?? "").replace(/\s+/g, "").trim()
          );
          const hits = candidate.filter((h) =>
            /(职位代码|岗位代码|部门名称|招录机关|招聘单位|职位名称|岗位名称|专业|学历)/.test(
              h
            )
          ).length;
          if (hits >= 3) {
            headerRowIdx = r;
            headers = candidate;
            break;
          }
        }
        if (headerRowIdx < 0) continue;

        const cCode = findCol(headers, [/职位代码|岗位代码|职位编号/]);
        const cOrg = findCol(headers, [/部门名称|招录机关|招聘单位|用人单位/]);
        const cDept = findCol(headers, [/用人司局|内设机构|科室/]);
        const cTitle = findCol(headers, [/招考职位|职位名称|岗位名称/]);
        const cRegion = findCol(headers, [/工作地点|所在地区|地市|省份|考区/]);
        const cMajor = findCol(headers, [/专业/]);
        const cDegree = findCol(headers, [/学历/]);
        const cParty = findCol(headers, [/政治面貌/]);
        const cExp = findCol(headers, [/基层工作最低年限|基层工作经历|工作年限/]);
        const cHead = findCol(headers, [/招考人数|招录人数|招聘人数|计划数/]);
        const cNote = findCol(headers, [/备注|其他条件|职位简介/]);

        for (let r = headerRowIdx + 1; r < rows.length && parsed.length < 2500; r++) {
          const row = rows[r];
          const org = String(cOrg >= 0 ? row[cOrg] : "").trim();
          const title = String(cTitle >= 0 ? row[cTitle] : "").trim();
          if (!org && !title) continue;
          const code = String(cCode >= 0 ? row[cCode] : "").trim();
          const dept = String(cDept >= 0 ? row[cDept] : "").trim();
          const rawRegion = String(cRegion >= 0 ? row[cRegion] : "").trim();
          const majorReq =
            String(cMajor >= 0 ? row[cMajor] : "").trim() || "详见官方职位表";
          const rawDegree = String(cDegree >= 0 ? row[cDegree] : "").trim();
          const rawParty = String(cParty >= 0 ? row[cParty] : "").trim();
          const workExpReq =
            String(cExp >= 0 ? row[cExp] : "").trim() || "无限制";
          const rawHead = Number(
            String(cHead >= 0 ? row[cHead] : "").replace(/[^\d]/g, "")
          );
          const note = String(cNote >= 0 ? row[cNote] : "").trim();
          const matchedProv =
            ALL_CHINA_PROVINCES.find((p) => `${rawRegion} ${org}`.includes(p)) ||
            "全国多省";

          parsed.push({
            id: `imp-${sheetName}-${r}-${code || r}`,
            positionCode: code || undefined,
            department: dept || undefined,
            examType: /选调/.test(`${file.name} ${org}`)
              ? "选调生"
              : /事业/.test(`${file.name} ${org}`)
              ? "事业编"
              : /省考/.test(file.name)
              ? "省考"
              : "国考",
            org: org || file.name,
            title: title || dept || "官方招录职位",
            region: matchedProv,
            majorReq,
            degreeReq: /硕士|研究生/.test(rawDegree)
              ? "硕士及以上"
              : /大专|专科/.test(rawDegree)
              ? "大专及以上"
              : "本科及以上",
            partyRequired: /中共党员/.test(rawParty) && !/不限/.test(rawParty),
            freshGradOnly: /仅限应届|应届高校毕业生/.test(`${note} ${workExpReq}`),
            workExpReq,
            headcount: Number.isFinite(rawHead) && rawHead > 0 ? rawHead : undefined,
            scoreScale: "200分制",
            entryMin: 0,
            entryAvg: 0,
            entryMax: 0,
            scoreRangeNote: rawRegion ? `工作地点：${rawRegion}` : undefined,
            compRatio: "官方原表导入",
            heatLevel: "适中",
            sourceType: "official",
            sourceNote: `官方职位表导入：${file.name}`,
            fetchedAt: nowLabel,
            highlights: [
              ...(code ? [`官方职位代码：${code}`] : []),
              ...(note ? [`官方备注：${note.slice(0, 140)}`] : ["来自官方 Excel/CSV 原表"]),
            ],
          });
        }
      }

      if (parsed.length === 0) {
        onToast("未能识别出职位表表头（需包含招录机关/职位名称/专业/学历等列）");
        return;
      }
      onAddSavedPositions(
        parsed,
        `已从官方职位表「${file.name}」导入 ${parsed.length} 条真实岗位到收藏与实采池！`
      );
    } catch {
      onToast("解析 Excel/CSV 失败");
    } finally {
      setParsingExcel(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const pMeta = region !== "全部" ? PROVINCE_PINYIN_MAP[region] : undefined;
  const channels = [
    { name: "国家公务员局", url: "http://www.scs.gov.cn/" },
    { name: "中国人事考试网", url: "http://www.cpta.com.cn/notice.html" },
    {
      name: pMeta ? `${region}省考频道` : "华图国考/省考",
      url: pMeta ? `https://${pMeta.huatu}.huatu.com/gwy/` : "https://www.huatu.com/guojia/",
    },
    {
      name: pMeta ? `${region}事业单位招聘` : "全国事业单位招聘网",
      url: pMeta ? `https://www.shiyebian.net/${pMeta.py}/` : "https://www.shiyebian.net/",
    },
    { name: "中公职位库", url: "https://www.offcn.com/" },
    { name: "粉笔公考", url: "https://www.fenbi.com/" },
  ];

  return (
    <div className="rounded-2xl bg-gradient-to-br from-white/[0.07] via-[#131b2e]/40 to-[#070b15]/52 border border-white/[0.13] backdrop-blur-2xl px-4 py-3.5 space-y-3">
      {/* Compact Row 1: Primary Live Pull + Bookmarklet Pill + Utility Buttons (All in One Bar!) */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => void handleLivePull()}
          disabled={liveLoading}
          className="rounded-full gap-1.5 bg-white text-black hover:bg-[#e8d5ce] font-semibold px-4"
        >
          {liveLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>
            {liveLoading
              ? "正在跨频道实时拉取..."
              : `实时拉取（${region === "全部" ? "全国" : region} · ${
                  examType === "全部" ? "全考类" : examType
                }）`}
          </span>
        </Button>

        <span className="hidden sm:inline-block h-4 w-px bg-white/15 mx-0.5" />

        {/* Compact Draggable Bookmarklet Pill */}
        <a
          ref={bookmarkletRef}
          href="#bookmarklet"
          onClick={(e) => {
            e.preventDefault();
            onToast(
              "把此按钮直接拖拽到浏览器顶部书签栏：逛公考网站时点一下，自动单条或整表批量抓回！"
            );
          }}
          title="拖拽到浏览器书签栏，支持单条详情与整页职位表格批量抓回"
          className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/18 hover:bg-[#e8d5ce]/28 border border-[#e8d5ce]/45 text-[#f5e7e1] font-semibold text-xs px-3 py-1.5 cursor-grab active:cursor-grabbing transition-colors"
        >
          <span>⚡ 拖到书签栏：采集公考岗</span>
        </a>

        <button
          type="button"
          onClick={async () => {
            const code = buildKaogongBookmarklet(window.location.origin);
            try {
              await navigator.clipboard.writeText(code);
              onToast("已复制书签插件代码，可在书签栏新建书签并粘贴为网址");
            } catch {
              onToast("请直接拖拽左侧书签按钮到浏览器书签栏");
            }
          }}
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1.5 text-[11px] text-white/85 cursor-pointer"
        >
          <Copy className="w-3 h-3 text-[#e8d5ce]" />
          <span>复制代码</span>
        </button>

        <button
          type="button"
          onClick={() => void pullInbox(false)}
          disabled={syncingInbox}
          className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-400/30 px-2.5 py-1.5 text-[11px] text-emerald-200 cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${syncingInbox ? "animate-spin" : ""}`} />
          <span>拉取已采集</span>
        </button>

        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleExcelUpload(f);
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={parsingExcel}
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1.5 text-[11px] text-white/85 cursor-pointer"
        >
          {parsingExcel ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Upload className="w-3 h-3 text-[#e8d5ce]" />
          )}
          <span>导入官方 Excel</span>
        </button>

        <button
          type="button"
          onClick={() => setShowUrlRow((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1.5 text-[11px] text-white/85 cursor-pointer"
        >
          <Link2 className="w-3 h-3 text-[#e8d5ce]" />
          <span>粘贴链接</span>
        </button>

        {cachedSnapshot && (
          <button
            type="button"
            onClick={handleRestoreSnapshot}
            title={`恢复最近一次真实采集（${cachedSnapshot.savedAt} · ${cachedSnapshot.positions.length}条）`}
            className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 hover:bg-sky-500/22 border border-sky-400/30 px-2.5 py-1.5 text-[11px] text-sky-200 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>恢复上次实采 ({cachedSnapshot.positions.length})</span>
          </button>
        )}
      </div>

      {/* Optional Single URL Input Row */}
      {showUrlRow && (
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="粘贴任意 .gov.cn / 省人事考试网 / 事业单位招录公告链接..."
            className="flex-1 rounded-full bg-black/40 border border-white/12 px-3.5 py-1.5 text-xs text-white placeholder:text-fg-muted focus:outline-none focus:border-[#e8d5ce]/45"
          />
          <Button
            size="sm"
            onClick={() => void handleFetchUrl()}
            disabled={fetchingUrl}
            className="rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd] shrink-0"
          >
            {fetchingUrl ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Globe className="w-3.5 h-3.5" />
            )}
            <span>抓取并入收藏池</span>
          </Button>
        </div>
      )}

      {/* Compact Row 2: Parameterized External Channels + Live Fetch Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-fg-muted">直达外部渠道：</span>
          {channels.map((ch) => (
            <a
              key={ch.name}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-black/30 hover:bg-white/[0.1] border border-white/10 px-2.5 py-0.5 text-white/85 hover:text-[#e8d5ce] transition-colors"
            >
              <span>{ch.name}</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-70" />
            </a>
          ))}
        </div>

        {telemetry && (
          <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] text-emerald-300 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              刚拉取 {telemetry.count} 条（{telemetry.durationMs}ms）：
              {telemetry.channels
                .filter((c) => c.count > 0)
                .map((c) => `${c.name} ${c.count}条`)
                .join(" · ") || "无命中"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
