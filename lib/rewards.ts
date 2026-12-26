export const VIP_TIERS = [
  { name: "Wave", min: 0, perk: "Early drop notes and birthday eligibility." },
  { name: "Reef", min: 250, perk: "Priority restock alerts and 5% studio credit." },
  { name: "Deep Blue", min: 750, perk: "Free Accra delivery on eligible orders." },
  { name: "Ocean VIP", min: 1500, perk: "Private fittings and first access to numbered drops." },
] as const;

export function tierForPoints(points: number) {
  return [...VIP_TIERS].reverse().find((tier) => points >= tier.min) ?? VIP_TIERS[0];
}

export function nextTier(points: number) {
  return VIP_TIERS.find((tier) => tier.min > points) ?? null;
}

const LOCAL_REWARDS = "mars-rewards-local";

export function readLocalRewards() {
  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_REWARDS) ?? "null") as {
      points: number;
      history: Array<{ reason: string; points: number }>;
      referral: string;
    } | null;
  } catch {
    return null;
  }
}

export function writeLocalRewards(value: {
  points: number;
  history: Array<{ reason: string; points: number }>;
  referral: string;
}) {
  window.localStorage.setItem(LOCAL_REWARDS, JSON.stringify(value));
}
