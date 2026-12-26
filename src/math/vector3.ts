/**
 * Immutable three-dimensional vector primitives.
 * Values are plain data so they can be serialized and reused by renderers.
 */

export interface Vector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
}

/** Create a validated vector. */
export function vector3(x = 0, y = 0, z = 0): Vector3 {
  assertFinite(x, "x");
  assertFinite(y, "y");
  assertFinite(z, "z");
  return { x, y, z };
}

/** Add two vectors component by component. */
export function addVector3(a: Vector3, b: Vector3): Vector3 {
  return vector3(a.x + b.x, a.y + b.y, a.z + b.z);
}

/** Subtract b from a component by component. */
export function subtractVector3(a: Vector3, b: Vector3): Vector3 {
  return vector3(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Multiply every component by a finite scalar. */
export function scaleVector3(value: Vector3, scalar: number): Vector3 {
  assertFinite(scalar, "scalar");
  return vector3(value.x * scalar, value.y * scalar, value.z * scalar);
}

/** Linearly interpolate between two vectors with clamped progress. */
export function interpolateVector3(from: Vector3, to: Vector3, progress: number): Vector3 {
  assertFinite(progress, "progress");
  const t = Math.min(1, Math.max(0, progress));
  return vector3(
    from.x + (to.x - from.x) * t,
    from.y + (to.y - from.y) * t,
    from.z + (to.z - from.z) * t,
  );
}
