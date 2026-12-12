import type { PracticeCase, PracticeScenario } from "./types";

const STORAGE_PREFIX = "fs-practice-case-v3";

export function getUserPracticeCaseStorageKey(
  owner: string,
  scenario: PracticeScenario
): string {
  const safeOwner = (owner || "guest").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  return `${STORAGE_PREFIX}:${safeOwner}:${scenario}`;
}

export function loadUserPracticeCase(
  owner: string,
  scenario: PracticeScenario
): PracticeCase | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      getUserPracticeCaseStorageKey(owner, scenario)
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PracticeCase;
    if (
      parsed &&
      parsed.scenario === scenario &&
      !parsed.isDemoSample &&
      Array.isArray(parsed.slides) &&
      parsed.slides.length > 0
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveUserPracticeCase(
  owner: string,
  practiceCase: PracticeCase
): void {
  if (typeof window === "undefined") return;
  // Never overwrite a user's personal case slot with a reviewer demo sample
  if (practiceCase.isDemoSample) return;
  try {
    window.localStorage.setItem(
      getUserPracticeCaseStorageKey(owner, practiceCase.scenario),
      JSON.stringify({ ...practiceCase, owner, isDemoSample: false })
    );
  } catch {
    // ignore quota errors
  }
}
