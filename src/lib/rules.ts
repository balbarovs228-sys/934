import type { DayStats, RewardDef } from "../types";

export function evaluateDailyRewards(
  day: DayStats,
  rewards: RewardDef[],
): string[] {
  const unlocked: string[] = [];

  for (const reward of rewards) {
    if (reward.kind !== "time" || !reward.daily) continue;
    const r = reward.daily;
    const bodyOk = (r.minPushups ?? 0) <= day.pushups;
    const readOk = (r.minPages ?? 0) <= day.pagesRead;
    const phoneOk =
      r.maxPhoneMinutes == null || day.phoneMinutes <= r.maxPhoneMinutes;
    const codeOk = (r.minCodingMinutes ?? 0) <= day.codingMinutes;
    const fundOk = !r.requireFundHit || day.fundDeposit > 0;

    // Time reward unlocks if phone is under control AND at least one progress hit landed
    const progressHit =
      (r.minPushups != null && bodyOk) ||
      (r.minPages != null && readOk) ||
      (r.minCodingMinutes != null && codeOk) ||
      (r.requireFundHit && fundOk);

    const needs: boolean[] = [];
    if (r.maxPhoneMinutes != null) needs.push(Boolean(phoneOk));
    if (
      r.minPushups != null ||
      r.minPages != null ||
      r.minCodingMinutes != null ||
      r.requireFundHit
    ) {
      needs.push(Boolean(progressHit));
    }

    if (needs.length > 0 && needs.every(Boolean)) {
      unlocked.push(reward.id);
    }
  }

  return unlocked;
}

export function evaluateItemRewards(
  fundCurrent: number,
  rewards: RewardDef[],
): string[] {
  return rewards
    .filter(
      (r) =>
        r.kind === "item" &&
        r.fundRequired != null &&
        fundCurrent >= r.fundRequired,
    )
    .map((r) => r.id);
}

export function bossHpPercent(current: number, target: number): number {
  if (target <= 0) return 100;
  const remaining = Math.max(0, target - current);
  return Math.round((remaining / target) * 100);
}

export function damagePercent(current: number, target: number): number {
  if (target <= 0) return 100;
  return Math.min(100, Math.round((current / target) * 100));
}

export function xpForClaim(day: DayStats): number {
  let xp = 15;
  if (day.pushups >= 40) xp += 10;
  if (day.pagesRead >= 10) xp += 8;
  if (day.fundDeposit > 0) xp += 20;
  if (day.phoneMinutes <= 150) xp += 7;
  if (day.codingMinutes >= 60) xp += 8;
  return xp;
}
