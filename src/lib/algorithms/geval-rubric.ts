/**
 * G-Eval Style Structured Rubric & Evidence-Anchored Evaluation Engine
 * Grounded in:
 *  - G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment (Liu et al., EMNLP 2023)
 *
 * Maps each replay dimension to an explicit 1-5 rubric level + concrete verbatim/telemetry evidence
 * so every score in the Replay Archive is transparent, auditable, and non-black-box.
 */

import type { ReplaySessionRecord } from "@/data/mocks/replay-mock";

export interface GEvalDimensionEvidence {
  dimension: string;
  score: number; // 0..100
  measured: boolean;
  rubricLevel: 1 | 2 | 3 | 4 | 5;
  rubricLabel: string;
  evidence: string;
  actionableNextStep: string;
}

function toRubricLevel(score: number): { level: 1 | 2 | 3 | 4 | 5; label: string } {
  if (score >= 90) return { level: 5, label: "卓越（5/5）" };
  if (score >= 82) return { level: 4, label: "良好（4/5）" };
  if (score >= 72) return { level: 3, label: "合格（3/5）" };
  if (score >= 60) return { level: 2, label: "待提升（2/5）" };
  return { level: 1, label: "薄弱（1/5）" };
}

export function buildGEvalRubricBreakdown(
  session: ReplaySessionRecord
): GEvalDimensionEvidence[] {
  const { summary, radarData, fullTranscript, slideTimings, telemetryMeta } = session;
  const isAutoDemo = session.sessionSource === "auto_demo";
  const isInsufficient =
    session.sessionSource === "insufficient" ||
    session.recordQuality === "insufficient";
  const eyeMeasured =
    !isAutoDemo &&
    !isInsufficient &&
    (telemetryMeta ? telemetryMeta.eyeMeasured : summary.avgEyeContact > 0);
  const speechMeasured =
    !isAutoDemo &&
    !isInsufficient &&
    (telemetryMeta ? telemetryMeta.speechMeasured : summary.avgWpm > 0);

  const cleanTranscript = (fullTranscript || "").trim();
  const hasQuantInTranscript = /\d+(?:\.\d+)?\s*(?:%|倍|ms|秒|万|千|QPS)/i.test(
    cleanTranscript
  );
  const hasStructureCue = /(首先|第一|其次|最后|结论|背景|方案|结果|对比)/.test(
    cleanTranscript
  );

  const overtimeSlides =
    slideTimings?.filter((s) => s.actualSec > s.budgetSec) ?? [];

  return radarData.map((point) => {
    const { level, label } = toRubricLevel(point.score);
    const dim = point.dimension;

    if (isInsufficient || isAutoDemo) {
      return {
        dimension: dim,
        score: 0,
        measured: false,
        rubricLevel: 1,
        rubricLabel: isAutoDemo ? "自动演示（未计分）" : "未测",
        evidence: isAutoDemo
          ? "自动演示仅用于流程展示，不计入个人实测维度得分。"
          : "本场有效作答或采集样本不足，当前维度未测。",
        actionableNextStep: "开启真实语音或提交有效文字作答后生成本维度评估。",
      };
    }

    if (dim.includes("逻辑") || dim.includes("论证")) {
      const evidence =
        session.contentAudit?.quoteSupports ||
        (cleanTranscript.length > 20
          ? `转写文本共 ${cleanTranscript.length} 字，${
              hasStructureCue ? "检测到明确分点/结论先行结构" : "缺少显式分点过渡词"
            }，${hasQuantInTranscript ? "包含量化数据支撑" : "未检测到明确量化结果"}。`
          : "本场记录以基础演练流程为主，建议口述完整 STAR 四要素。");
      return {
        dimension: dim,
        score: point.score,
        measured: true,
        rubricLevel: level,
        rubricLabel: label,
        evidence,
        actionableNextStep:
          session.contentAudit?.missingEvidence[0] ||
          (hasQuantInTranscript
            ? "保持「结论先行 → 方案权衡 → 量化验证」三段式节奏。"
            : "补充具体测试条件与前后对比依据，进一步增强说服力。"),
      };
    }

    if (dim.includes("眼神")) {
      if (!eyeMeasured) {
        return {
          dimension: dim,
          score: 0,
          measured: false,
          rubricLevel: 1,
          rubricLabel: "未测",
          evidence: "未开启摄像头或无有效端侧视觉采样，本维度显示未测且不计入综合分。",
          actionableNextStep: "下次演练可在舞台开启本地摄像头（零上传），获取真实视线稳定度评估。",
        };
      }
      return {
        dimension: dim,
        score: point.score,
        measured: true,
        rubricLevel: level,
        rubricLabel: label,
        evidence: `端侧视线追踪均值 ${summary.avgEyeContact.toFixed(
          1
        )}%（${summary.edgeFramesUploaded} 帧视频上传，全程本地计算）。`,
        actionableNextStep:
          summary.avgEyeContact >= 85
            ? "镜头注视稳健，回答难题思考时可短暂停顿后重新定睛镜头。"
            : "思考细节时存在低头或侧目偏移，建议把提词区贴近摄像头正下方。",
      };
    }

    if (dim.includes("语速") || dim.includes("节奏") || dim.includes("控时")) {
      if (!speechMeasured) {
        return {
          dimension: dim,
          score: 0,
          measured: false,
          rubricLevel: 1,
          rubricLabel: "未测",
          evidence: "本场为纯文字作答或未采集到有效语音识别样本，语速与口头禅不计入综合分。",
          actionableNextStep: "开启麦克风进行语音口述演练后，系统将基于真实语音时长计算字/分。",
        };
      }
      const rateState =
        summary.avgWpm >= 155 && summary.avgWpm <= 210
          ? "落在理想表达区间（155–210 字/分）"
          : summary.avgWpm > 210
          ? "偏快，容易在关键数据处一掠而过"
          : "略偏慢，停顿占比偏高";
      const slideNote =
        overtimeSlides.length > 0
          ? `；PPT 共 ${overtimeSlides.length} 页超出预算控时`
          : "";
      return {
        dimension: dim,
        score: point.score,
        measured: true,
        rubricLevel: level,
        rubricLabel: label,
        evidence: `本场平均语速 ${summary.avgWpm} 字/分，${rateState}${slideNote}。`,
        actionableNextStep:
          summary.avgWpm > 210
            ? "讲到核心量化指标与创新点时刻意放慢 15%，给评委留出记录时间。"
            : "保持稳定句间停顿，用重音和音调起伏突出结论句。",
      };
    }

    if (dim.includes("抗压") || dim.includes("证据") || dim.includes("答辩")) {
      const evidenceNote = session.contentAudit
        ? `${session.contentAudit.evidenceTierLabel || "证据核查"}：${
            session.contentAudit.quoteSupports || session.contentAudit.summaryNote
          }`
        : speechMeasured
        ? summary.totalFillers > 0
          ? `累计检测到 ${summary.totalFillers} 次口头禅（嗯/那个/就是/然后）。`
          : "全程未检测到明显填充词，面对追问语态干练沉稳。"
        : "依据本场作答内容的证据完整度进行评估。";
      return {
        dimension: dim,
        score: point.score,
        measured: true,
        rubricLevel: level,
        rubricLabel: label,
        evidence: evidenceNote,
        actionableNextStep:
          session.contentAudit?.missingEvidence[0] ||
          "补充测试条件与前后对比数据，避免使用未验证数字。",
      };
    }

    // Default: 题目契合 / 作品契合 / 简历契合
    return {
      dimension: dim,
      score: point.score,
      measured: true,
      rubricLevel: level,
      rubricLabel: label,
      evidence:
        session.contentAudit?.matchedQuote
          ? `原话摘录：「${session.contentAudit.matchedQuote}」`
          : `围绕作品《${session.workTitle || summary.sessionTitle}》完成 ${summary.durationLabel} 演练。`,
      actionableNextStep:
        session.contentAudit?.missingEvidence[0] ||
        "针对高风险追问点补充系统容错、测试口径与对比依据。",
    };
  });
}
