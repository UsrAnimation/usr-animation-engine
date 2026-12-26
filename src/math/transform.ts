/**
 * Serializable 3D transforms and deterministic transform-track sampling.
 *
 * Rotation components are expressed in radians (x, y, z). Interpolation is
 * component-wise linear interpolation; angle wrapping/shortest-path rotation
 * is intentionally left to a later motion-system layer.
 */

import {
  sampleNumericTrack,
  type EasingName,
  type NumericTrack,
} from "../timeline/time.js";
import { vector3, type Vector3 } from "./vector3.js";

export interface Transform3D {
  readonly position: Vector3;
  readonly rotation: Vector3;
  readonly scale: Vector3;
}

export interface TransformKeyframe {
  /** Absolute position on the timeline, in milliseconds. */
  readonly atMs: number;
  readonly value: Transform3D;
}

export interface TransformTrack {
  readonly keyframes: readonly TransformKeyframe[];
  readonly easing?: EasingName;
}

/** Return the neutral transform: origin, no rotation, and unit scale. */
export function identityTransform3D(): Transform3D {
  return {
    position: vector3(0, 0, 0),
    rotation: vector3(0, 0, 0),
    scale: vector3(1, 1, 1),
  };
}

/** Create a transform while validating that every component is finite. */
export function transform3D(
  position: Vector3 = vector3(0, 0, 0),
  rotation: Vector3 = vector3(0, 0, 0),
  scale: Vector3 = vector3(1, 1, 1),
): Transform3D {
  return {
    position: vector3(position.x, position.y, position.z),
    rotation: vector3(rotation.x, rotation.y, rotation.z),
    scale: vector3(scale.x, scale.y, scale.z),
  };
}

function sampleComponent(
  track: TransformTrack,
  timeMs: number,
  group: "position" | "rotation" | "scale",
  axis: "x" | "y" | "z",
): number {
  const numericTrack: NumericTrack = {
    ...(track.easing === undefined ? {} : { easing: track.easing }),
    keyframes: track.keyframes.map((keyframe) => ({
      atMs: keyframe.atMs,
      value: keyframe.value[group][axis],
    })),
  };
  return sampleNumericTrack(numericTrack, timeMs);
}

/**
 * Sample a transform at an absolute timeline time.
 * All nine components use the same keyframe times and easing curve.
 * Values outside the keyframe range hold the nearest endpoint.
 */
export function sampleTransformTrack(track: TransformTrack, timeMs: number): Transform3D {
  if (track.keyframes.length === 0) {
    throw new RangeError("A transform track must contain at least one keyframe.");
  }

  return transform3D(
    vector3(
      sampleComponent(track, timeMs, "position", "x"),
      sampleComponent(track, timeMs, "position", "y"),
      sampleComponent(track, timeMs, "position", "z"),
    ),
    vector3(
      sampleComponent(track, timeMs, "rotation", "x"),
      sampleComponent(track, timeMs, "rotation", "y"),
      sampleComponent(track, timeMs, "rotation", "z"),
    ),
    vector3(
      sampleComponent(track, timeMs, "scale", "x"),
      sampleComponent(track, timeMs, "scale", "y"),
      sampleComponent(track, timeMs, "scale", "z"),
    ),
  );
}
