"use client";

import React from "react";
import { User } from "lucide-react";
import type { ResumeProfile } from "@/data/mocks/resume-mock";
import { resolveResumeStyle } from "@/data/resume-templates-catalog";
import type { ResumeDensity } from "@/lib/docx-resume-generator";
import type { ResumeMode } from "@/lib/resume-mode-config";

interface RenderedResumeSheetProps {
  profile: ResumeProfile;
  templateId?: string;
  density?: ResumeDensity;
  fontSizePx?: number;
  accentOverride?: string;
  compact?: boolean;
  resumeMode?: ResumeMode;
}

export function RenderedResumeSheet({
  profile,
  templateId,
  density = "standard",
  fontSizePx = 12,
  accentOverride,
  compact = false,
  resumeMode = "career",
}: RenderedResumeSheetProps) {
  const { format, color } = resolveResumeStyle(templateId);
  const primary = accentOverride || color.primary;
  const secondary = accentOverride || color.secondary;
  const tint = color.tint;
  const effectiveFontPx = compact ? Math.min(fontSizePx, 11.5) : fontSizePx;

  const d =
    compact || density === "compact"
      ? {
          pad: "p-6",
          gap: "space-y-3.5",
          itemGap: "space-y-2",
          body: "text-[1em] leading-[1.55]",
          title: "text-[1.08em]",
          heading: "text-[1.12em]",
          meta: "text-[0.92em]",
        }
      : density === "relaxed"
      ? {
          pad: "p-9",
          gap: "space-y-5.5",
          itemGap: "space-y-3.5",
          body: "text-[1em] leading-[1.75]",
          title: "text-[1.08em]",
          heading: "text-[1.12em]",
          meta: "text-[0.92em]",
        }
      : {
          pad: "p-7 sm:p-8",
          gap: "space-y-4.5",
          itemGap: "space-y-2.5",
          body: "text-[1em] leading-[1.65]",
          title: "text-[1.08em]",
          heading: "text-[1.12em]",
          meta: "text-[0.94em]",
        };

  const basicMetaPairs = [
    profile.age?.trim() ? { label: "年龄/出生", value: profile.age.trim() } : null,
    profile.ethnicity?.trim() ? { label: "民族", value: profile.ethnicity.trim() } : null,
    profile.politicalStatus?.trim()
      ? { label: "政治面貌", value: profile.politicalStatus.trim() }
      : null,
    profile.city?.trim() ? { label: "现居城市", value: profile.city.trim() } : null,
    profile.phone?.trim() ? { label: "联系电话", value: profile.phone.trim() } : null,
    profile.email?.trim() ? { label: "电子邮箱", value: profile.email.trim() } : null,
    profile.github?.trim() ? { label: "个人主页", value: profile.github.trim() } : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const hasEducation = Boolean(
    profile.education.school?.trim() || profile.education.major?.trim()
  );
  const workList = (profile.workExperiences || []).filter(
    (w) => w.company.trim() || w.role.trim() || w.highlights.some((h) => h.trim())
  );
  const projectList = (profile.projects || []).filter(
    (p) => p.name.trim() || p.highlights.some((h) => h.trim())
  );
  const skillList = (profile.skills || []).map((s) => s.trim()).filter(Boolean);
  const campusList = (profile.campusExperiences || [])
    .map((c) => c.trim())
    .filter(Boolean);
  const certList = (profile.certificates || [])
    .map((c) => c.trim())
    .filter(Boolean);
  const hasSelfEval = Boolean(profile.selfEvaluation?.trim());
  const hasPhoto = Boolean(profile.avatarDataUrl && profile.showAvatar !== false);

  const isEmptyAll =
    !hasEducation &&
    workList.length === 0 &&
    projectList.length === 0 &&
    skillList.length === 0 &&
    campusList.length === 0 &&
    certList.length === 0 &&
    !hasSelfEval;

  const renderBody = () => {
  // === INTERNATIONAL ENGLISH ACADEMIC CV MODE (US / UK / EU / HK / NZ Standard) ===
  // Supports 3 authentic international layouts inspired by LSE / Oxford / Harvard-DearMentor CVs:
  //   - abroad-lse (UK 2-col date rail + coursework grid)
  //   - abroad-oxford (Minimalist uppercase + full-width horizontal rules)
  //   - abroad-harvard (US classic single-column serif)
  // Automatically omits photo, age, ethnicity, and political status per international admission norms.
  if (resumeMode === "abroad-cv") {
    const rawTpl = (templateId || "").toLowerCase();
    const abroadVariant: "lse" | "oxford" | "harvard" = rawTpl.includes("oxford")
      ? "oxford"
      : rawTpl.includes("harvard")
      ? "harvard"
      : "lse";

    const contactParts = [
      profile.city?.trim(),
      profile.phone?.trim(),
      profile.email?.trim(),
      profile.github?.trim(),
    ].filter(Boolean);

    const courseTokens = (profile.courses || "")
      .split(/[、,，;；\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (abroadVariant === "lse") {
      return (
        <div
          className={`w-full bg-white text-zinc-900 shadow-sm ${d.pad} ${d.gap} font-sans`}
          style={{ fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}
        >
          {/* LSE Style Centered Header */}
          <div className="text-center pb-2.5 border-b-2" style={{ borderColor: primary }}>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              {profile.name || "Applicant Name"}
            </h1>
            {profile.targetRole && (
              <div className="mt-0.5 text-xs font-medium" style={{ color: primary }}>
                {profile.targetRole}
              </div>
            )}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-[11px] text-zinc-600">
              {contactParts.map((part, idx) => (
                <span key={idx}>
                  {idx > 0 ? " | " : ""}
                  {part}
                </span>
              ))}
            </div>
          </div>

          {/* Education and Awards (LSE Left-Date Rail + Right Content + Module Grid) */}
          {hasEducation && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold border-b pb-0.5 ${d.heading}`}
                style={{ color: primary, borderColor: `${primary}55` }}
              >
                Education and Awards
              </h2>
              <div className="grid grid-cols-12 gap-3">
                <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                  {profile.education.period}
                </div>
                <div className="col-span-9 space-y-1">
                  <div className={`font-bold text-zinc-950 ${d.title}`}>
                    {profile.education.school} — {profile.education.major} ({profile.education.degree})
                  </div>
                  {profile.education.gpa && (
                    <div className={`${d.body} text-zinc-700`}>
                      <strong>Grade / Ranking:</strong> {profile.education.gpa}
                    </div>
                  )}
                  {courseTokens.length > 0 && (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 pt-0.5 text-[11px] text-zinc-700">
                      {courseTokens.slice(0, 6).map((c, idx) => (
                        <div key={idx}>• {c}</div>
                      ))}
                    </div>
                  )}
                  {profile.education.honors && (
                    <div className={`${d.body} text-zinc-700`}>
                      <strong>Awards:</strong> {profile.education.honors}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Research & Selected Projects */}
          {projectList.length > 0 && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold border-b pb-0.5 ${d.heading}`}
                style={{ color: primary, borderColor: `${primary}55` }}
              >
                Research &amp; Selected Projects
              </h2>
              <div className="space-y-2.5">
                {projectList.map((proj) => (
                  <div key={proj.id} className="grid grid-cols-12 gap-3">
                    <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                      {proj.period}
                    </div>
                    <div className="col-span-9 space-y-0.5">
                      <div className={`font-bold text-zinc-950 ${d.title}`}>
                        {proj.name}
                        {proj.role ? <span className="font-normal text-zinc-600"> · {proj.role}</span> : null}
                      </div>
                      <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                        {proj.highlights.filter((h) => h.trim()).map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Work Experience */}
          {workList.length > 0 && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold border-b pb-0.5 ${d.heading}`}
                style={{ color: primary, borderColor: `${primary}55` }}
              >
                Work &amp; Lab Experience
              </h2>
              <div className="space-y-2">
                {workList.map((w) => (
                  <div key={w.id} className="grid grid-cols-12 gap-3">
                    <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                      {w.period}
                    </div>
                    <div className="col-span-9 space-y-0.5">
                      <div className={`font-bold text-zinc-950 ${d.title}`}>
                        {w.company} — {w.role}
                      </div>
                      <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                        {w.highlights.filter((h) => h.trim()).map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Extra-Curricular Activities */}
          {campusList.length > 0 && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold border-b pb-0.5 ${d.heading}`}
                style={{ color: primary, borderColor: `${primary}55` }}
              >
                Extra-Curricular Activities
              </h2>
              <ul className={`list-disc pl-5 space-y-0.5 text-zinc-800 ${d.body}`}>
                {campusList.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Languages, Skills & References */}
          {(skillList.length > 0 || certList.length > 0) && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold border-b pb-0.5 ${d.heading}`}
                style={{ color: primary, borderColor: `${primary}55` }}
              >
                Languages, Skills &amp; Certifications
              </h2>
              <div className={`space-y-1 text-zinc-800 ${d.body}`}>
                {skillList.length > 0 && (
                  <p>
                    <strong>Technical &amp; Languages:</strong> {skillList.join(" · ")}
                  </p>
                )}
                {certList.length > 0 && (
                  <p>
                    <strong>Tests &amp; Honors:</strong> {certList.join(" · ")}
                  </p>
                )}
                <p className="text-[11px] italic text-zinc-500 pt-1">
                  References available upon request.
                </p>
              </div>
            </section>
          )}
        </div>
      );
    }

    if (abroadVariant === "oxford") {
      return (
        <div
          className={`w-full bg-white text-zinc-900 shadow-sm ${d.pad} ${d.gap} font-sans`}
          style={{ fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif" }}
        >
          {/* Oxford Minimalist Uppercase Centered Header */}
          <div className="text-center pb-3">
            <h1
              className="text-2xl font-extrabold uppercase tracking-[0.14em]"
              style={{ color: primary }}
            >
              {profile.name || "APPLICANT NAME"}
            </h1>
            <div className="mt-1 text-[11px] text-zinc-600">
              {contactParts.join("  ·  ")}
            </div>
            {profile.targetRole && (
              <div className="mt-0.5 text-[11px] font-medium text-zinc-500">
                {profile.targetRole}
              </div>
            )}
          </div>

          {hasEducation && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold uppercase tracking-[0.14em] border-b-2 pb-1 ${d.heading}`}
                style={{ color: primary, borderColor: primary }}
              >
                EDUCATION
              </h2>
              <div className="grid grid-cols-12 gap-3 pt-1">
                <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                  {profile.education.period}
                </div>
                <div className="col-span-9 space-y-0.5">
                  <div className={`font-bold text-zinc-950 ${d.title}`}>
                    {profile.education.school}
                  </div>
                  <div className={`${d.body} text-zinc-800`}>
                    {profile.education.degree} in {profile.education.major}
                    {profile.education.gpa ? ` — ${profile.education.gpa}` : ""}
                  </div>
                  {profile.education.honors && (
                    <div className={`${d.body} text-zinc-700`}>
                      Honors: {profile.education.honors}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {(projectList.length > 0 || workList.length > 0) && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold uppercase tracking-[0.14em] border-b-2 pb-1 ${d.heading}`}
                style={{ color: primary, borderColor: primary }}
              >
                RELEVANT RESEARCH &amp; EXPERIENCE
              </h2>
              <div className="space-y-2.5 pt-1">
                {projectList.map((proj) => (
                  <div key={proj.id} className="grid grid-cols-12 gap-3">
                    <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                      {proj.period}
                    </div>
                    <div className="col-span-9 space-y-0.5">
                      <div className={`font-bold text-zinc-950 ${d.title}`}>
                        {proj.name}
                        {proj.role ? ` (${proj.role})` : ""}
                      </div>
                      <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                        {proj.highlights.filter((h) => h.trim()).map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
                {workList.map((w) => (
                  <div key={w.id} className="grid grid-cols-12 gap-3">
                    <div className={`col-span-3 font-mono text-zinc-500 ${d.meta}`}>
                      {w.period}
                    </div>
                    <div className="col-span-9 space-y-0.5">
                      <div className={`font-bold text-zinc-950 ${d.title}`}>
                        {w.company} — {w.role}
                      </div>
                      <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                        {w.highlights.filter((h) => h.trim()).map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(skillList.length > 0 || campusList.length > 0 || certList.length > 0) && (
            <section className={d.itemGap}>
              <h2
                className={`font-bold uppercase tracking-[0.14em] border-b-2 pb-1 ${d.heading}`}
                style={{ color: primary, borderColor: primary }}
              >
                OTHER SKILLS &amp; INTERESTS
              </h2>
              <ul className={`list-disc pl-5 space-y-0.5 pt-1 text-zinc-800 ${d.body}`}>
                {skillList.length > 0 && <li><strong>Skills:</strong> {skillList.join(", ")}</li>}
                {certList.length > 0 && <li><strong>Certifications:</strong> {certList.join(", ")}</li>}
                {campusList.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      );
    }

    // Harvard / US Classic Single-Column Serif CV
    return (
      <div
        className={`w-full bg-white text-zinc-900 shadow-sm ${d.pad} ${d.gap}`}
        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
      >
        {/* Classic Harvard / US Centered Academic CV Header */}
        <div className="text-center border-b-2 pb-3" style={{ borderColor: primary }}>
          <h1 className="text-2xl font-bold tracking-wide text-zinc-950">
            {profile.name || "Applicant Name"}
          </h1>
          {profile.targetRole && (
            <div className="mt-0.5 text-xs font-medium" style={{ color: primary }}>
              Target Program: {profile.targetRole}
            </div>
          )}
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-600">
            {contactParts.map((part, idx) => (
              <span key={idx}>
                {idx > 0 ? "· " : ""}
                {part}
              </span>
            ))}
          </div>
        </div>

        {hasEducation && (
          <section className={d.itemGap}>
            <h2
              className={`font-bold uppercase tracking-widest border-b pb-1 ${d.heading}`}
              style={{ color: primary, borderColor: `${primary}40` }}
            >
              Education &amp; Honors
            </h2>
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <div className={`font-bold text-zinc-950 ${d.title}`}>
                  {profile.education.school} — {profile.education.major} ({profile.education.degree})
                </div>
                <span className={`font-mono text-zinc-500 shrink-0 ${d.meta}`}>
                  {profile.education.period}
                </span>
              </div>
              {profile.education.gpa && (
                <div className={`${d.body} text-zinc-700`}>
                  <strong className="text-zinc-900">GPA / Ranking:</strong> {profile.education.gpa}
                </div>
              )}
              {profile.courses && (
                <div className={`${d.body} text-zinc-700`}>
                  <strong className="text-zinc-900">Relevant Coursework:</strong> {profile.courses}
                </div>
              )}
              {profile.education.honors && (
                <div className={`${d.body} text-zinc-700`}>
                  <strong className="text-zinc-900">Honors &amp; Fellowships:</strong> {profile.education.honors}
                </div>
              )}
            </div>
          </section>
        )}

        {projectList.length > 0 && (
          <section className={d.itemGap}>
            <h2
              className={`font-bold uppercase tracking-widest border-b pb-1 ${d.heading}`}
              style={{ color: primary, borderColor: `${primary}40` }}
            >
              Research &amp; Selected Projects
            </h2>
            <div className="space-y-2.5">
              {projectList.map((proj) => (
                <div key={proj.id} className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className={`font-bold text-zinc-950 ${d.title}`}>
                      {proj.name}
                      {proj.role ? <span className="font-normal italic text-zinc-600"> | {proj.role}</span> : null}
                    </div>
                    <span className={`font-mono text-zinc-500 shrink-0 ${d.meta}`}>
                      {proj.period}
                    </span>
                  </div>
                  {proj.techStack.length > 0 && (
                    <div className="text-[10.5px] italic text-zinc-500">
                      Tools &amp; Methods: {proj.techStack.join(", ")}
                    </div>
                  )}
                  <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                    {proj.highlights.filter((h) => h.trim()).map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {workList.length > 0 && (
          <section className={d.itemGap}>
            <h2
              className={`font-bold uppercase tracking-widest border-b pb-1 ${d.heading}`}
              style={{ color: primary, borderColor: `${primary}40` }}
            >
              Professional &amp; Lab Experience
            </h2>
            <div className="space-y-2">
              {workList.map((w) => (
                <div key={w.id} className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className={`font-bold text-zinc-950 ${d.title}`}>
                      {w.company} — <span className="italic font-normal">{w.role}</span>
                    </div>
                    <span className={`font-mono text-zinc-500 shrink-0 ${d.meta}`}>
                      {w.period}
                    </span>
                  </div>
                  <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
                    {w.highlights.filter((h) => h.trim()).map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {(skillList.length > 0 || certList.length > 0 || campusList.length > 0) && (
          <section className={d.itemGap}>
            <h2
              className={`font-bold uppercase tracking-widest border-b pb-1 ${d.heading}`}
              style={{ color: primary, borderColor: `${primary}40` }}
            >
              Additional Information
            </h2>
            <ul className={`list-disc pl-4 space-y-0.5 text-zinc-800 ${d.body}`}>
              {skillList.length > 0 && <li><strong>Technical Skills:</strong> {skillList.join(", ")}</li>}
              {certList.length > 0 && <li><strong>Tests &amp; Awards:</strong> {certList.join(", ")}</li>}
              {campusList.length > 0 && <li><strong>Leadership:</strong> {campusList.join("; ")}</li>}
            </ul>
          </section>
        )}

        {hasSelfEval && (
          <section className={d.itemGap}>
            <h2
              className={`font-bold uppercase tracking-widest border-b pb-1 ${d.heading}`}
              style={{ color: primary, borderColor: `${primary}40` }}
            >
              Research Interests &amp; Summary
            </h2>
            <p className={`text-zinc-800 ${d.body}`}>{profile.selfEvaluation}</p>
          </section>
        )}
      </div>
    );
  }

  // Universal portrait photo renderer — EVERY SINGLE FORMAT supports the photo!
  const PhotoBox = ({
    size = "md",
    rounded = "rounded-md",
    onDark = false,
  }: {
    size?: "sm" | "md" | "lg";
    rounded?: string;
    onDark?: boolean;
  }) => {
    const dim =
      size === "sm"
        ? "h-22 w-17"
        : size === "lg"
        ? "h-28 w-22"
        : "h-25 w-20";
    if (hasPhoto) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={profile.avatarDataUrl}
          alt="证件照"
          className={`${dim} ${rounded} object-cover shrink-0 shadow-sm bg-white ${
            onDark ? "border-2 border-white/85" : "border border-zinc-200"
          }`}
        />
      );
    }
    if (profile.showAvatar === false) return null;
    // Screen-only subtle photo slot hint (hidden in print so un-uploaded PDF stays crisp!)
    return (
      <div
        className={`${dim} ${rounded} no-print shrink-0 flex flex-col items-center justify-center gap-1 border border-dashed text-[10px] select-none ${
          onDark
            ? "border-white/40 bg-white/10 text-white/75"
            : "border-zinc-300 bg-zinc-50 text-zinc-400"
        }`}
      >
        <User className="w-4 h-4 opacity-75" />
        <span>证件照</span>
      </div>
    );
  };

  // Flexible Heading Styles matching each distinct layout archetype
  const Heading = ({
    title,
    en,
    variant = "bar",
  }: {
    title: string;
    en?: string;
    variant?: "ribbon" | "bar" | "pill" | "underline" | "tag";
  }) => {
    if (variant === "ribbon") {
      return (
        <div
          className="flex items-center mb-2.5 border-b"
          style={{ borderColor: primary }}
        >
          <span
            className="inline-flex items-center px-3.5 py-1 text-white text-xs font-bold tracking-wider"
            style={{
              backgroundColor: primary,
              clipPath: "polygon(0 0, 88% 0, 100% 100%, 0 100%)",
              paddingRight: "22px",
            }}
          >
            {title}
          </span>
          {en && (
            <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              {en}
            </span>
          )}
        </div>
      );
    }
    if (variant === "pill") {
      return (
        <div className="flex items-center gap-3 mb-2.5">
          <span
            className="inline-flex items-center rounded-full px-3.5 py-0.5 text-white text-xs font-bold tracking-wide shrink-0"
            style={{ backgroundColor: primary }}
          >
            {title}
          </span>
          <div className="h-px flex-1" style={{ backgroundColor: `${primary}35` }} />
        </div>
      );
    }
    if (variant === "tag") {
      return (
        <div
          className="flex items-center justify-between pb-1 mb-2.5 border-b"
          style={{ borderColor: `${primary}35` }}
        >
          <span
            className="rounded px-2.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: tint, color: primary }}
          >
            {title}
          </span>
          {en && (
            <span className="text-[10px] uppercase tracking-widest text-zinc-400">
              {en}
            </span>
          )}
        </div>
      );
    }
    if (variant === "underline") {
      return (
        <div
          className="pb-1 mb-2.5 border-b-2 flex items-baseline justify-between"
          style={{ borderColor: primary }}
        >
          <h3
            className={`${d.heading} font-bold tracking-wide`}
            style={{ color: primary }}
          >
            {title}
          </h3>
          {en && (
            <span className="text-[10px] uppercase tracking-widest text-zinc-400">
              {en}
            </span>
          )}
        </div>
      );
    }
    return (
      <div
        className="flex items-center gap-2 pb-1 mb-2.5 border-b"
        style={{ borderColor: `${primary}38` }}
      >
        <span
          className="h-3.5 w-1 rounded-full shrink-0"
          style={{ backgroundColor: primary }}
        />
        <h3
          className={`${d.heading} font-bold tracking-wide`}
          style={{ color: primary }}
        >
          {title}
        </h3>
      </div>
    );
  };

  // Reusable Section Content Blocks
  const EduBody = () => (
    <div className={`space-y-1 ${d.body} text-zinc-700`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className={`${d.title} font-bold text-zinc-900`}>
          {profile.education.school}
          {profile.education.major ? ` · ${profile.education.major}` : ""}
          {profile.education.degree ? `（${profile.education.degree}）` : ""}
        </span>
        {profile.education.period && (
          <span className="font-mono text-[11px] text-zinc-500 shrink-0">
            {profile.education.period}
          </span>
        )}
      </div>
      {profile.education.gpa?.trim() && (
        <div>
          <span className="font-semibold text-zinc-800">成绩 / GPA：</span>
          {profile.education.gpa}
        </div>
      )}
      {profile.courses?.trim() && (
        <div>
          <span className="font-semibold text-zinc-800">主修课程：</span>
          {profile.courses}
        </div>
      )}
      {profile.education.honors?.trim() && (
        <div>
          <span className="font-semibold text-zinc-800">在校荣誉：</span>
          {profile.education.honors}
        </div>
      )}
    </div>
  );

  const WorkBody = ({ timeline = false }: { timeline?: boolean }) => (
    <div className={timeline ? "space-y-3 border-l-2 pl-4 ml-1.5" : d.itemGap} style={timeline ? { borderColor: `${primary}45` } : undefined}>
      {workList.map((w) => (
        <div key={w.id} className="relative space-y-1">
          {timeline && (
            <span
              className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white"
              style={{ backgroundColor: primary }}
            />
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className={`${d.title} font-bold text-zinc-900`}>
              {w.company}
              {w.role ? ` · ${w.role}` : ""}
            </span>
            {w.period && (
              <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                {w.period}
              </span>
            )}
          </div>
          {w.highlights.filter((h) => h.trim()).length > 0 && (
            <ul className={`list-disc pl-4 space-y-1 ${d.body} text-zinc-700`}>
              {w.highlights
                .filter((h) => h.trim())
                .map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );

  const ProjectsBody = ({ timeline = false }: { timeline?: boolean }) => (
    <div className={timeline ? "space-y-3 border-l-2 pl-4 ml-1.5" : d.itemGap} style={timeline ? { borderColor: `${primary}45` } : undefined}>
      {projectList.map((p) => (
        <div key={p.id} className="relative space-y-1">
          {timeline && (
            <span
              className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white"
              style={{ backgroundColor: primary }}
            />
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className={`${d.title} font-bold text-zinc-900`}>
              {p.name}
              {p.role ? ` · ${p.role}` : ""}
            </span>
            {p.period && (
              <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                {p.period}
              </span>
            )}
          </div>
          {p.techStack && p.techStack.filter(Boolean).length > 0 && (
            <div className="text-[11px] text-zinc-500">
              技术栈：{p.techStack.filter(Boolean).join(" / ")}
            </div>
          )}
          {p.highlights.filter((h) => h.trim()).length > 0 && (
            <ul className={`list-disc pl-4 space-y-1 ${d.body} text-zinc-700`}>
              {p.highlights
                .filter((h) => h.trim())
                .map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );

  const SkillsBody = () => (
    <div className="flex flex-wrap gap-1.5">
      {skillList.map((sk, i) => (
        <span
          key={i}
          className="rounded px-2.5 py-0.5 text-[11.5px] font-medium border"
          style={{
            backgroundColor: tint,
            color: secondary,
            borderColor: `${primary}25`,
          }}
        >
          {sk}
        </span>
      ))}
    </div>
  );

  const ListBody = ({ items }: { items: string[] }) => (
    <ul className={`list-disc pl-4 space-y-1 ${d.body} text-zinc-700`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );

  const SelfEvalBody = () => (
    <p className={`${d.body} text-zinc-700 whitespace-pre-line`}>
      {profile.selfEvaluation}
    </p>
  );

  const EmptyNotice = () =>
    isEmptyAll ? (
      <div className="py-16 text-center text-xs text-zinc-400">
        在左侧填写您的教育背景、技能或经历，右侧 A4 成稿将 0 秒实时排版呈现。
      </div>
    ) : null;

  const StandardSections = ({
    variant,
    timeline = false,
  }: {
    variant: "ribbon" | "bar" | "pill" | "underline" | "tag";
    timeline?: boolean;
  }) => (
    <>
      {hasEducation && (
        <section>
          <Heading title="教育背景" en="EDUCATION" variant={variant} />
          <EduBody />
        </section>
      )}
      {skillList.length > 0 && (
        <section>
          <Heading title="专业技能" en="SKILLS" variant={variant} />
          <SkillsBody />
        </section>
      )}
      {workList.length > 0 && (
        <section>
          <Heading title="工作 / 实习经历" en="EXPERIENCE" variant={variant} />
          <WorkBody timeline={timeline} />
        </section>
      )}
      {projectList.length > 0 && (
        <section>
          <Heading title="核心项目经历" en="PROJECTS" variant={variant} />
          <ProjectsBody timeline={timeline} />
        </section>
      )}
      {campusList.length > 0 && (
        <section>
          <Heading title="校园实践" en="CAMPUS" variant={variant} />
          <ListBody items={campusList} />
        </section>
      )}
      {certList.length > 0 && (
        <section>
          <Heading title="技能证书与获奖" en="AWARDS" variant={variant} />
          <ListBody items={certList} />
        </section>
      )}
      {hasSelfEval && (
        <section>
          <Heading title="自我评价" en="SUMMARY" variant={variant} />
          <SelfEvalBody />
        </section>
      )}
      <EmptyNotice />
    </>
  );

  const sheetFrame =
    "w-full bg-white text-zinc-900 rounded-md shadow-[0_18px_50px_rgba(0,0,0,0.45)] overflow-hidden border border-zinc-200/90 min-h-[960px] flex flex-col";

  // =========================================================================
  // FORMAT 1: 经典丝带栏 (ribbon-classic · 源自单页001)
  // =========================================================================
  if (format.id === "ribbon-classic") {
    return (
      <div className={sheetFrame}>
        <div className="px-8 pt-6 pb-4 flex items-end justify-between border-b-4" style={{ borderColor: primary }}>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold tracking-wider" style={{ color: primary }}>
              个人简历
            </span>
            <span className="text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-medium">
              PERSONAL RESUME
            </span>
          </div>
          {profile.targetRole?.trim() && (
            <span className="text-xs font-semibold" style={{ color: primary }}>
              求职意向：{profile.targetRole}
            </span>
          )}
        </div>

        <div className={`${d.pad} ${d.gap} flex-1`}>
          {/* Basic Info Grid + Top-Right Photo */}
          <section>
            <Heading title="基本信息" en="PROFILE" variant="ribbon" />
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1 space-y-2">
                <div className="text-xl font-bold text-zinc-950">
                  {profile.name?.trim() || "您的姓名"}
                </div>
                <div className={`grid grid-cols-2 gap-x-6 gap-y-1.5 ${d.meta} text-zinc-700`}>
                  {basicMetaPairs.map((item) => (
                    <div key={item.label} className="truncate">
                      <span className="text-zinc-400 mr-1.5">{item.label}：</span>
                      <span className="font-medium text-zinc-800">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <PhotoBox size="md" rounded="rounded" />
            </div>
          </section>

          <StandardSections variant="ribbon" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 2: 左标右文栏 (left-card-split · 源自单页004/068)
  // =========================================================================
  if (format.id === "left-card-split") {
    const SplitRow = ({ label, en, children }: { label: string; en: string; children: React.ReactNode }) => (
      <div className="grid grid-cols-12 gap-5 pt-4 border-t border-zinc-200/90">
        <div className="col-span-3 space-y-0.5">
          <div className="text-sm font-bold" style={{ color: primary }}>
            {label}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-400">
            {en}
          </div>
        </div>
        <div className="col-span-9">{children}</div>
      </div>
    );

    return (
      <div className={`${sheetFrame} ${d.pad} ${d.gap}`}>
        <header className="flex items-start justify-between gap-6 pb-2">
          <div className="space-y-2 flex-1">
            <div className="flex items-baseline gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
                {profile.name?.trim() || "您的姓名"}
              </h1>
              {profile.targetRole?.trim() && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded" style={{ backgroundColor: tint, color: primary }}>
                  {profile.targetRole}
                </span>
              )}
            </div>
            <div className={`grid grid-cols-2 gap-x-5 gap-y-1 ${d.meta} text-zinc-600`}>
              {basicMetaPairs.map((item) => (
                <div key={item.label}>
                  <span className="text-zinc-400">{item.label}：</span>
                  {item.value}
                </div>
              ))}
            </div>
          </div>
          <PhotoBox size="md" rounded="rounded-md" />
        </header>

        <div className="space-y-4 flex-1">
          {hasEducation && <SplitRow label="教育背景" en="Education"><EduBody /></SplitRow>}
          {workList.length > 0 && <SplitRow label="实习经历" en="Experience"><WorkBody /></SplitRow>}
          {projectList.length > 0 && <SplitRow label="核心项目" en="Projects"><ProjectsBody /></SplitRow>}
          {skillList.length > 0 && <SplitRow label="专业技能" en="Skills"><SkillsBody /></SplitRow>}
          {campusList.length > 0 && <SplitRow label="校园实践" en="Campus"><ListBody items={campusList} /></SplitRow>}
          {certList.length > 0 && <SplitRow label="证书荣誉" en="Awards"><ListBody items={certList} /></SplitRow>}
          {hasSelfEval && <SplitRow label="自我评价" en="Summary"><SelfEvalBody /></SplitRow>}
          <EmptyNotice />
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 3: 左照右讯风 (photo-left-header · 源自单页006/015/044)
  // =========================================================================
  if (format.id === "photo-left-header") {
    return (
      <div className={sheetFrame}>
        <div className="h-2.5 w-full" style={{ backgroundColor: primary }} />
        <header className="px-8 pt-6 pb-5 flex items-center gap-6 border-b border-zinc-200" style={{ backgroundColor: `${tint}85` }}>
          <PhotoBox size="lg" rounded="rounded-xl" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight" style={{ color: primary }}>
                {profile.name?.trim() || "您的姓名"}
              </h1>
              {profile.targetRole?.trim() && (
                <span className="rounded-full px-3 py-0.5 text-xs font-semibold text-white" style={{ backgroundColor: primary }}>
                  {profile.targetRole}
                </span>
              )}
            </div>
            <div className={`flex flex-wrap gap-x-4 gap-y-1.5 ${d.meta} text-zinc-700`}>
              {basicMetaPairs.map((m) => (
                <span key={m.label}>
                  <strong className="text-zinc-900 font-medium">{m.label}：</strong>
                  {m.value}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div className={`${d.pad} ${d.gap} flex-1`}>
          <StandardSections variant="tag" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 4: 胶囊时间轴 (pill-timeline · 源自单页022)
  // =========================================================================
  if (format.id === "pill-timeline") {
    return (
      <div className={sheetFrame}>
        <div className="px-8 pt-6 pb-5 flex items-center justify-between gap-6 border-b border-zinc-200">
          <div className="space-y-2 flex-1">
            <div className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-bold text-white" style={{ backgroundColor: primary }}>
              <span>求职简历</span>
              {profile.targetRole?.trim() && <span>· {profile.targetRole}</span>}
            </div>
            <h1 className="text-2xl font-bold text-zinc-950 pt-1">
              {profile.name?.trim() || "您的姓名"}
            </h1>
            <div className={`flex flex-wrap gap-x-4 gap-y-1 ${d.meta} text-zinc-600`}>
              {basicMetaPairs.map((m) => (
                <span key={m.label}>{m.label}：{m.value}</span>
              ))}
            </div>
          </div>
          <PhotoBox size="md" rounded="rounded-xl" />
        </div>

        <div className={`${d.pad} ${d.gap} flex-1`}>
          <StandardSections variant="pill" timeline />
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 5 & 6: 深色左侧栏 (dark-left-sidebar) & 浅雅左侧栏 (light-left-sidebar)
  // =========================================================================
  if (format.id === "dark-left-sidebar" || format.id === "light-left-sidebar") {
    const isDark = format.id === "dark-left-sidebar";
    return (
      <div className="w-full bg-white text-zinc-900 rounded-md shadow-[0_18px_50px_rgba(0,0,0,0.45)] overflow-hidden border border-zinc-200/90 grid grid-cols-12 min-h-[960px]">
        <aside
          className={`col-span-4 p-6 space-y-5 ${
            isDark ? "text-white" : "text-zinc-900 border-r border-zinc-200"
          }`}
          style={{ backgroundColor: isDark ? primary : tint }}
        >
          <div className="flex flex-col items-center text-center space-y-2.5">
            <PhotoBox
              size="lg"
              rounded={isDark ? "rounded-full" : "rounded-xl"}
              onDark={isDark}
            />
            <h1
              className="text-2xl font-bold tracking-tight"
              style={!isDark ? { color: primary } : undefined}
            >
              {profile.name?.trim() || "您的姓名"}
            </h1>
            {profile.targetRole?.trim() && (
              <div
                className={`inline-block rounded-full px-3 py-0.5 text-[11.5px] font-medium ${
                  isDark
                    ? "bg-white/15 text-white"
                    : "text-white"
                }`}
                style={!isDark ? { backgroundColor: primary } : undefined}
              >
                {profile.targetRole}
              </div>
            )}
          </div>

          {basicMetaPairs.length > 0 && (
            <div className={`space-y-1.5 pt-3 border-t border-current/15 ${d.meta}`}>
              <div className="font-bold opacity-85 mb-1">基本信息</div>
              {basicMetaPairs.map((m) => (
                <div key={m.label} className="opacity-90 break-all">
                  <span className="opacity-70">{m.label}：</span>
                  {m.value}
                </div>
              ))}
            </div>
          )}

          {skillList.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-current/15">
              <div className="text-xs font-bold opacity-85">专业技能</div>
              <div className="flex flex-wrap gap-1.5">
                {skillList.map((sk, i) => (
                  <span
                    key={i}
                    className={`rounded px-2 py-0.5 text-[11px] ${
                      isDark
                        ? "bg-white/15 text-white"
                        : "bg-white text-zinc-800 border border-zinc-200"
                    }`}
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {certList.length > 0 && (
            <div className={`space-y-1.5 pt-3 border-t border-current/15 ${d.meta}`}>
              <div className="font-bold opacity-85">证书荣誉</div>
              {certList.map((c, i) => (
                <div key={i} className="opacity-90">• {c}</div>
              ))}
            </div>
          )}
        </aside>

        <main className={`col-span-8 ${d.pad} ${d.gap}`}>
          {hasEducation && (
            <section>
              <Heading title="教育背景" en="EDUCATION" variant={isDark ? "bar" : "tag"} />
              <EduBody />
            </section>
          )}
          {workList.length > 0 && (
            <section>
              <Heading title="工作 / 实习经历" en="EXPERIENCE" variant={isDark ? "bar" : "tag"} />
              <WorkBody />
            </section>
          )}
          {projectList.length > 0 && (
            <section>
              <Heading title="核心项目经历" en="PROJECTS" variant={isDark ? "bar" : "tag"} />
              <ProjectsBody />
            </section>
          )}
          {campusList.length > 0 && (
            <section>
              <Heading title="校园实践" en="CAMPUS" variant={isDark ? "bar" : "tag"} />
              <ListBody items={campusList} />
            </section>
          )}
          {hasSelfEval && (
            <section>
              <Heading title="自我评价" en="SUMMARY" variant={isDark ? "bar" : "tag"} />
              <SelfEvalBody />
            </section>
          )}
          <EmptyNotice />
        </main>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 7: 深色大通栏 (top-banner-pro · 源自单页068/016)
  // =========================================================================
  if (format.id === "top-banner-pro") {
    return (
      <div className={sheetFrame}>
        <header
          className="px-8 py-6 text-white flex items-center gap-6 shrink-0"
          style={{
            background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
          }}
        >
          <PhotoBox size="md" rounded="rounded-lg" onDark />
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight">
                {profile.name?.trim() || "您的姓名"}
              </h1>
              {profile.targetRole?.trim() && (
                <span className="text-xs font-medium text-white/95 rounded-full bg-white/15 px-3 py-0.5">
                  求职意向：{profile.targetRole}
                </span>
              )}
            </div>
            {basicMetaPairs.length > 0 && (
              <div className={`grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 ${d.meta} text-white/90 pt-1`}>
                {basicMetaPairs.map((m) => (
                  <span key={m.label} className="truncate">
                    {m.label}：{m.value}
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>

        <div className={`${d.pad} ${d.gap} flex-1`}>
          <StandardSections variant="bar" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 8: 标准表格式 (classic-table-grid · 源自单页061 · 国企/银行/考公)
  // =========================================================================
  if (format.id === "classic-table-grid") {
    const borderClr = `${primary}55`;
    return (
      <div className={`${sheetFrame} ${d.pad} space-y-4`}>
        <h1
          className="text-center text-2xl font-bold tracking-[0.25em] pb-1"
          style={{ color: primary }}
        >
          个人简历
        </h1>

        <table className="w-full border-collapse text-xs" style={{ borderColor: borderClr }}>
          <tbody>
            <tr>
              <td className="border px-3 py-2 font-semibold w-[14%]" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>姓名</td>
              <td className="border px-3 py-2 w-[26%] font-semibold text-zinc-900" style={{ borderColor: borderClr }}>{profile.name || "—"}</td>
              <td className="border px-3 py-2 font-semibold w-[14%]" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>求职意向</td>
              <td className="border px-3 py-2 w-[26%] text-zinc-900" style={{ borderColor: borderClr }}>{profile.targetRole || "—"}</td>
              <td rowSpan={4} className="border p-2 w-[20%] text-center align-middle" style={{ borderColor: borderClr }}>
                <div className="flex justify-center">
                  <PhotoBox size="md" rounded="rounded-sm" />
                </div>
              </td>
            </tr>
            <tr>
              <td className="border px-3 py-2 font-semibold" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>年龄/出生</td>
              <td className="border px-3 py-2 text-zinc-800" style={{ borderColor: borderClr }}>{profile.age || "—"}</td>
              <td className="border px-3 py-2 font-semibold" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>政治面貌</td>
              <td className="border px-3 py-2 text-zinc-800" style={{ borderColor: borderClr }}>{profile.politicalStatus || "—"}</td>
            </tr>
            <tr>
              <td className="border px-3 py-2 font-semibold" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>联系电话</td>
              <td className="border px-3 py-2 text-zinc-800" style={{ borderColor: borderClr }}>{profile.phone || "—"}</td>
              <td className="border px-3 py-2 font-semibold" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>现居城市</td>
              <td className="border px-3 py-2 text-zinc-800" style={{ borderColor: borderClr }}>{profile.city || "—"}</td>
            </tr>
            <tr>
              <td className="border px-3 py-2 font-semibold" style={{ borderColor: borderClr, backgroundColor: tint, color: secondary }}>电子邮箱</td>
              <td colSpan={3} className="border px-3 py-2 text-zinc-800 break-all" style={{ borderColor: borderClr }}>
                {profile.email || "—"}
                {profile.github ? `  |  ${profile.github}` : ""}
              </td>
            </tr>

            {hasEducation && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    教 育 背 景
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3" style={{ borderColor: borderClr }}>
                    <EduBody />
                  </td>
                </tr>
              </>
            )}

            {workList.length > 0 && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    工 作 / 实 习 经 历
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3" style={{ borderColor: borderClr }}>
                    <WorkBody />
                  </td>
                </tr>
              </>
            )}

            {projectList.length > 0 && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    核 心 项 目 经 历
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3" style={{ borderColor: borderClr }}>
                    <ProjectsBody />
                  </td>
                </tr>
              </>
            )}

            {(skillList.length > 0 || certList.length > 0) && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    专 业 技 能 与 证 书
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3 space-y-2" style={{ borderColor: borderClr }}>
                    {skillList.length > 0 && <SkillsBody />}
                    {certList.length > 0 && <ListBody items={certList} />}
                  </td>
                </tr>
              </>
            )}

            {campusList.length > 0 && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    校 园 实 践
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3" style={{ borderColor: borderClr }}>
                    <ListBody items={campusList} />
                  </td>
                </tr>
              </>
            )}

            {hasSelfEval && (
              <>
                <tr>
                  <td colSpan={5} className="border px-3 py-1.5 font-bold text-center tracking-widest" style={{ borderColor: borderClr, backgroundColor: tint, color: primary }}>
                    自 我 评 价
                  </td>
                </tr>
                <tr>
                  <td colSpan={5} className="border px-4 py-3" style={{ borderColor: borderClr }}>
                    <SelfEvalBody />
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 9: 现代杂志双栏 (dual-column-editorial · 源自单页100/两页030)
  // =========================================================================
  if (format.id === "dual-column-editorial") {
    return (
      <div className={sheetFrame}>
        <div className="flex items-stretch justify-between border-b border-zinc-200">
          <div className="flex-1 px-8 py-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: primary }}>
                CURRICULUM VITAE
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
                {profile.name?.trim() || "您的姓名"}
              </h1>
              {profile.targetRole?.trim() && (
                <div className="text-xs font-semibold text-zinc-600">
                  {profile.targetRole}
                </div>
              )}
            </div>
            <PhotoBox size="md" rounded="rounded-full" />
          </div>
          <div
            className="w-10 shrink-0 flex items-center justify-center text-white text-[10px] font-bold tracking-[0.35em]"
            style={{ backgroundColor: primary, writingMode: "vertical-rl" }}
          >
            RESUME
          </div>
        </div>

        <div className={`${d.pad} grid grid-cols-12 gap-7 flex-1`}>
          <div className={`col-span-5 ${d.gap} pr-2 border-r border-zinc-100`}>
            {basicMetaPairs.length > 0 && (
              <section>
                <Heading title="联系方式" variant="underline" />
                <div className={`space-y-1.5 ${d.meta} text-zinc-700`}>
                  {basicMetaPairs.map((m) => (
                    <div key={m.label} className="break-all">
                      <span className="text-zinc-400">{m.label}：</span>
                      {m.value}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {skillList.length > 0 && (
              <section>
                <Heading title="专业技能" variant="underline" />
                <SkillsBody />
              </section>
            )}
            {certList.length > 0 && (
              <section>
                <Heading title="获奖证书" variant="underline" />
                <ListBody items={certList} />
              </section>
            )}
            {hasSelfEval && (
              <section>
                <Heading title="自我评价" variant="underline" />
                <SelfEvalBody />
              </section>
            )}
          </div>

          <div className={`col-span-7 ${d.gap}`}>
            {hasEducation && (
              <section>
                <Heading title="教育背景" variant="underline" />
                <EduBody />
              </section>
            )}
            {workList.length > 0 && (
              <section>
                <Heading title="工作 / 实习经历" variant="underline" />
                <WorkBody />
              </section>
            )}
            {projectList.length > 0 && (
              <section>
                <Heading title="核心项目经历" variant="underline" />
                <ProjectsBody />
              </section>
            )}
            {campusList.length > 0 && (
              <section>
                <Heading title="校园实践" variant="underline" />
                <ListBody items={campusList} />
              </section>
            )}
            <EmptyNotice />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMAT 10: 名校居中极简 (academic-centered · 源自单页029/037/040 · 支持右上证件照!)
  // =========================================================================
  return (
    <div className={`${sheetFrame} ${d.pad} ${d.gap}`}>
      <header
        className="relative pb-4 border-b-2 flex items-center justify-center min-h-[104px] shrink-0"
        style={{ borderColor: primary }}
      >
        <div className="text-center space-y-1.5 px-24">
          <h1
            className="text-2xl sm:text-[28px] font-bold tracking-wide"
            style={{ color: primary }}
          >
            {profile.name?.trim() || "您的姓名"}
          </h1>
          {profile.targetRole?.trim() && (
            <div className="text-xs font-semibold text-zinc-700">
              {profile.targetRole}
            </div>
          )}
          <div className={`flex flex-wrap justify-center gap-x-3 gap-y-1 ${d.meta} text-zinc-600`}>
            {basicMetaPairs.map((m) => (
              <span key={m.label}>{m.label}：{m.value}</span>
            ))}
          </div>
        </div>
        <div className="absolute right-0 top-0">
          <PhotoBox size="sm" rounded="rounded" />
        </div>
      </header>

      <div className={`${d.gap} flex-1`}>
        <StandardSections variant="underline" />
      </div>
    </div>
  );
  };

  return (
    <div style={{ fontSize: `${effectiveFontPx}px` }}>
      {renderBody()}
    </div>
  );
}
