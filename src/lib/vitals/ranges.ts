export type GlucoseContext =
  | "fasting"
  | "pre_meal"
  | "post_meal"
  | "bedtime"
  | "random";

export type RangeStatus = "low" | "in_range" | "high" | "critical_low" | "critical_high";

export interface TargetRanges {
  glucose_fasting_min: number;
  glucose_fasting_max: number;
  glucose_post_meal_max: number;
  glucose_critical_low: number;
  glucose_critical_high: number;
  bp_systolic_max: number;
  bp_diastolic_max: number;
  bp_critical_systolic: number;
  bp_critical_diastolic: number;
}

export const DEFAULT_TARGET_RANGES: TargetRanges = {
  glucose_fasting_min: 70,
  glucose_fasting_max: 130,
  glucose_post_meal_max: 180,
  glucose_critical_low: 54,
  glucose_critical_high: 300,
  bp_systolic_max: 140,
  bp_diastolic_max: 90,
  bp_critical_systolic: 180,
  bp_critical_diastolic: 120,
};

export function evaluateGlucose(
  valueMgdl: number,
  context: GlucoseContext,
  ranges: TargetRanges = DEFAULT_TARGET_RANGES,
): RangeStatus {
  if (valueMgdl < ranges.glucose_critical_low) return "critical_low";
  if (valueMgdl > ranges.glucose_critical_high) return "critical_high";

  if (context === "post_meal") {
    if (valueMgdl > ranges.glucose_post_meal_max) return "high";
    if (valueMgdl < ranges.glucose_fasting_min) return "low";
    return "in_range";
  }

  if (valueMgdl < ranges.glucose_fasting_min) return "low";
  if (valueMgdl > ranges.glucose_fasting_max) return "high";
  return "in_range";
}

export function evaluateBloodPressure(
  systolic: number,
  diastolic: number,
  ranges: TargetRanges = DEFAULT_TARGET_RANGES,
): RangeStatus {
  if (systolic >= ranges.bp_critical_systolic || diastolic >= ranges.bp_critical_diastolic) {
    return "critical_high";
  }
  if (systolic > ranges.bp_systolic_max || diastolic > ranges.bp_diastolic_max) {
    return "high";
  }
  if (systolic < 90 || diastolic < 60) return "low";
  return "in_range";
}

export function isCriticalStatus(status: RangeStatus): boolean {
  return status === "critical_low" || status === "critical_high";
}

export function statusLabel(status: RangeStatus): string {
  switch (status) {
    case "critical_low":
      return "Critically low";
    case "critical_high":
      return "Critically high";
    case "low":
      return "Low";
    case "high":
      return "High";
    case "in_range":
      return "In range";
  }
}
