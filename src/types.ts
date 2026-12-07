export type TabId = "raid" | "work" | "life" | "jarvis";

export type RewardKind = "time" | "item";

export interface DayStats {
  date: string;
  phoneMinutes: number;
  pushups: number;
  pagesRead: number;
  codingMinutes: number;
  fundDeposit: number;
  claimed: boolean;
  unlockedRewardIds: string[];
}

export interface RewardDef {
  id: string;
  kind: RewardKind;
  title: string;
  detail: string;
  /** Minutes of guilt-free time, for kind=time */
  minutes?: number;
  /** Price milestone for kind=item */
  priceRub?: number;
  /** Fund progress needed to unlock item */
  fundRequired?: number;
  /** Daily rule keys for time rewards */
  daily?: {
    minPushups?: number;
    minPages?: number;
    maxPhoneMinutes?: number;
    minCodingMinutes?: number;
    requireFundHit?: boolean;
  };
}

export interface ChinaCampaign {
  title: string;
  targetRub: number;
  currentRub: number;
  deadline: string;
}

export interface WorkSnapshot {
  focus: string;
  openTasks: string[];
  codingMinutesYesterday: number;
  meetingsMinutes: number;
}

export interface AppState {
  playerName: string;
  level: number;
  xp: number;
  campaign: ChinaCampaign;
  rewards: RewardDef[];
  days: Record<string, DayStats>;
  work: WorkSnapshot;
  strategyNotes: string[];
  jarvisLog: { at: string; role: "jarvis" | "you"; text: string }[];
  purchasedItemIds: string[];
}
