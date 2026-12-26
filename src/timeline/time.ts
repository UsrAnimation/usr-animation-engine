/**
 * Deterministic time and numeric animation primitives.
 *
 * All times are integer milliseconds. These functions are pure: the same
 * inputs always produce the same outputs, with no wall clock or frame loop.
 */

export type EasingName = "linear" | "ease-in" | "ease-out" | "ease-in-out";

export interface NumericKeyframe {
  /** Absolute position on the timeline, in milliseconds. */
  readonly atMs: number;
  readonly value: number;
}

export interface NumericTrack {
  readonly keyframes: readonly NumericKeyframe[];
  readonly easing?: EasingName;
}

function assertTime(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer in milliseconds.`);
  }
}

function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
}

/** Keep a requested time inside a timeline's inclusive bounds. */
export function clampTimeMs(timeMs: number, durationMs: number): number {
  assertTime(timeMs, "timeMs");
  if (!Number.isSafeInteger(durationMs) || durationMs <= 0) {
    throw new RangeError("durationMs must be a positive safe integer in milliseconds.");
  }
  return Math.min(timeMs, durationMs);
}

/** Return timeline progress from 0 to 1, clamping times outside the duration. */
export function progressAtTime(timeMs: number, durationMs: number): number {
  return clampTimeMs(timeMs, durationMs) / durationMs;
}

/** Linear interpolation between two finite numeric values. */
export function interpolateNumber(from: number, to: number, progress: number): number {
  assertFinite(from, "from");
  assertFinite(to, "to");
  assertFinite(progress, "progress");
  const boundedProgress = Math.min(1, Math.max(0, progress));
  return from + (to - from) * boundedProgress;
}

/** Apply a named easing curve to a normalized progress value. */
export function applyEasing(progress: number, easing: EasingName = "linear"): number {
  assertFinite(progress, "progress");
  const t = Math.min(1, Math.max(0, progress));

  switch (easing) {
    case "linear":
      return t;
    case "ease-in":
      return t * t;
    case "ease-out":
      return 1 - (1 - t) * (1 - t);
    case "ease-in-out":
      return t * t * (3 - 2 * t);
    default: {
      const exhaustive: never = easing;
      throw new RangeError(`Unsupported easing: ${String(exhaustive)}`);
    }
  }
}

/**
 * Sample a numeric track at an absolute timeline time.
 * Keyframes must be ordered by strictly increasing atMs values.
 * Values before/after the track hold the first/last keyframe respectively.
 */
export function sampleNumericTrack(track: NumericTrack, timeMs: number): number {
  assertTime(timeMs, "timeMs");

  if (track.keyframes.length === 0) {
    throw new RangeError("A numeric track must contain at least one keyframe.");
  }

  let previousAtMs = -1;
  for (const [index, keyframe] of track.keyframes.entries()) {
    assertTime(keyframe.atMs, `keyframes[${index}].atMs`);
    assertFinite(keyframe.value, `keyframes[${index}].value`);
    if (keyframe.atMs <= previousAtMs) {
      throw new RangeError("Keyframes must be ordered by strictly increasing atMs values.");
    }
    previousAtMs = keyframe.atMs;
  }

  const first = track.keyframes[0]!;
  const last = track.keyframes[track.keyframes.length - 1]!;

  if (timeMs <= first.atMs) return first.value;
  if (timeMs >= last.atMs) return last.value;

  for (let index = 1; index < track.keyframes.length; index += 1) {
    const right = track.keyframes[index]!;
    if (timeMs <= right.atMs) {
      const left = track.keyframes[index - 1]!;
      const localProgress = (timeMs - left.atMs) / (right.atMs - left.atMs);
      const easedProgress = applyEasing(localProgress, track.easing);
      return interpolateNumber(left.value, right.value, easedProgress);
    }
  }

  // The boundary checks above make this unreachable for a valid track.
  return last.value;
}
