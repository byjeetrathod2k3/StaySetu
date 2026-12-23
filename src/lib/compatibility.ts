export interface CompatibilityInput {
  preferredLocalities: string[];
  budgetMin: number;
  budgetMax: number;
  foodPreference: string;
  smokingPreference: string;
  sleepSchedule: string;
  cleanlinessLevel: number;
  wfhFrequency: string;
}

export interface CompatibilityResult {
  score: number;
  reasons: string[];
  conflicts: string[];
}

export function computeCompatibility(
  seeker: CompatibilityInput,
  candidate: CompatibilityInput
): CompatibilityResult {
  let points = 0;
  let maxPoints = 0;
  const reasons: string[] = [];
  const conflicts: string[] = [];

  // 1. Locality overlap (25 pts)
  maxPoints += 25;
  const sharedLocalities = seeker.preferredLocalities.filter((loc) =>
    candidate.preferredLocalities.includes(loc)
  );
  if (sharedLocalities.length > 0) {
    points += 25;
    reasons.push(`Shared locality interest (${sharedLocalities.slice(0, 2).join(", ")})`);
  } else if (seeker.preferredLocalities.length === 0 || candidate.preferredLocalities.length === 0) {
    points += 12;
  }

  // 2. Budget overlap (25 pts)
  maxPoints += 25;
  const overlapMin = Math.max(seeker.budgetMin, candidate.budgetMin);
  const overlapMax = Math.min(seeker.budgetMax, candidate.budgetMax);
  if (overlapMax >= overlapMin) {
    points += 25;
    reasons.push("Aligned monthly budget range");
  } else {
    const gap = overlapMin - overlapMax;
    if (gap <= 2000) {
      points += 12;
    } else {
      conflicts.push("Monthly budget ranges differ");
    }
  }

  // 3. Food preference (15 pts)
  maxPoints += 15;
  if (
    seeker.foodPreference === candidate.foodPreference ||
    seeker.foodPreference === "no_preference" ||
    candidate.foodPreference === "no_preference"
  ) {
    points += 15;
    reasons.push("Compatible food & kitchen preference");
  } else if (
    (seeker.foodPreference === "veg" && candidate.foodPreference === "non_veg") ||
    (seeker.foodPreference === "non_veg" && candidate.foodPreference === "veg")
  ) {
    points += 4;
    conflicts.push("Different veg / non-veg kitchen preference");
  } else {
    points += 10;
  }

  // 4. Smoking preference (15 pts)
  maxPoints += 15;
  if (seeker.smokingPreference === candidate.smokingPreference) {
    points += 15;
    if (seeker.smokingPreference === "non_smoker") {
      reasons.push("Both prefer a non-smoking home");
    }
  } else if (
    (seeker.smokingPreference === "non_smoker" && candidate.smokingPreference === "okay") ||
    (seeker.smokingPreference === "okay" && candidate.smokingPreference === "non_smoker")
  ) {
    points += 0;
    conflicts.push("Smoking preference mismatch");
  } else {
    points += 8;
  }

  // 5. Sleep schedule (10 pts)
  maxPoints += 10;
  if (
    seeker.sleepSchedule === candidate.sleepSchedule ||
    seeker.sleepSchedule === "flexible" ||
    candidate.sleepSchedule === "flexible"
  ) {
    points += 10;
    reasons.push("Compatible sleep & quiet hours");
  } else {
    points += 3;
    conflicts.push("Early bird vs. night owl schedule");
  }

  // 6. Cleanliness & WFH (10 pts)
  maxPoints += 10;
  const cleanDiff = Math.abs(seeker.cleanlinessLevel - candidate.cleanlinessLevel);
  if (cleanDiff <= 1) {
    points += 10;
    reasons.push("Similar cleanliness expectations");
  } else if (cleanDiff === 2) {
    points += 5;
  } else {
    conflicts.push("Different cleanliness ratings");
  }

  const score = Math.round((points / maxPoints) * 100);
  return { score, reasons, conflicts };
}
