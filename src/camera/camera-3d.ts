/**
 * Deterministic perspective camera math and timeline animation.
 *
 * Camera transforms use the same local position/rotation convention as the
 * Scene Graph. Camera forward is local -Z, up is +Y, rotations are radians,
 * and matrices are column-major. Vertical field of view is expressed in radians.
 */
import type { Transform3D, TransformTrack } from "../math/transform.js";
import { sampleTransformTrack } from "../math/transform.js";
import type { NumericTrack } from "../timeline/time.js";
import { sampleNumericTrack } from "../timeline/time.js";
import type { Matrix4 } from "../scene/scene-graph.js";
import { identityMatrix4, transformToMatrix4 } from "../scene/scene-graph.js";
import type { Vector3 } from "../math/vector3.js";

export interface PerspectiveProjection {
  readonly fieldOfViewY: number;
  readonly aspectRatio: number;
  readonly near: number;
  readonly far: number;
}

export interface Camera3D {
  readonly transform: Transform3D;
  readonly projection: PerspectiveProjection;
}

export interface CameraTrack {
  readonly transform: TransformTrack;
  readonly fieldOfViewY: NumericTrack;
}

function validateProjection(projection: PerspectiveProjection): void {
  if (typeof projection !== "object" || projection === null) throw new TypeError("projection must be an object.");
  const { fieldOfViewY, aspectRatio, near, far } = projection;
  if (!Number.isFinite(fieldOfViewY) || fieldOfViewY <= 0 || fieldOfViewY >= Math.PI) {
    throw new RangeError("fieldOfViewY must be between 0 and PI radians.");
  }
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) throw new RangeError("aspectRatio must be positive.");
  if (!Number.isFinite(near) || near <= 0) throw new RangeError("near must be positive.");
  if (!Number.isFinite(far) || far <= near) throw new RangeError("far must be greater than near.");
}

function validateMatrix(matrix: Matrix4): void {
  if (matrix.length !== 16 || matrix.some((value) => !Number.isFinite(value))) {
    throw new RangeError("A finite 4x4 matrix is required.");
  }
}

/** Create a camera with an explicit local transform and perspective settings. */
export function camera3D(transform: Transform3D, projection: PerspectiveProjection): Camera3D {
  validateProjection(projection);
  // Reuse Scene Graph transform validation and matrix convention.
  transformToMatrix4(transform);
  return { transform, projection: { ...projection } };
}

/** Invert any nonsingular column-major 4x4 matrix using Gauss-Jordan elimination. */
export function invertMatrix4(matrix: Matrix4): Matrix4 {
  validateMatrix(matrix);
  const rows = Array.from({ length: 4 }, (_, row) => [
    ...Array.from({ length: 4 }, (_, column) => matrix[column * 4 + row]!),
    ...Array.from({ length: 4 }, (_, column) => row === column ? 1 : 0),
  ]);
  for (let column = 0; column < 4; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < 4; row += 1) {
      if (Math.abs(rows[row]![column]!) > Math.abs(rows[pivot]![column]!)) pivot = row;
    }
    if (Math.abs(rows[pivot]![column]!) < 1e-12) throw new RangeError("Matrix must be invertible.");
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    const divisor = rows[column]![column]!;
    for (let index = 0; index < 8; index += 1) rows[column]![index] = rows[column]![index]! / divisor;
    for (let row = 0; row < 4; row += 1) {
      if (row === column) continue;
      const factor = rows[row]![column]!;
      for (let index = 0; index < 8; index += 1) rows[row]![index] = rows[row]![index]! - factor * rows[column]![index]!;
    }
  }
  const result = new Array<number>(16);
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 4; column += 1) result[column * 4 + row] = rows[row]![column + 4]!;
  }
  return result;
}

/** View matrix for a camera's world transform (including its Scene Graph parents). */
export function cameraViewMatrix(cameraWorldMatrix: Matrix4): Matrix4 {
  return invertMatrix4(cameraWorldMatrix);
}

/** Build a right-handed view matrix aimed from position toward target. */
export function lookAtViewMatrix(position: Vector3, target: Vector3, up: Vector3 = { x: 0, y: 1, z: 0 }): Matrix4 {
  const values = [...Object.values(position), ...Object.values(target), ...Object.values(up)];
  if (values.length !== 9 || values.some((value) => !Number.isFinite(value))) {
    throw new RangeError("lookAt vectors must contain finite coordinates.");
  }
  const dx = position.x - target.x, dy = position.y - target.y, dz = position.z - target.z;
  const length = Math.hypot(dx, dy, dz);
  if (length < 1e-12) throw new RangeError("Camera position and target must differ.");
  const zx = dx / length, zy = dy / length, zz = dz / length;
  let xx = up.y * zz - up.z * zy;
  let xy = up.z * zx - up.x * zz;
  let xz = up.x * zy - up.y * zx;
  const xLength = Math.hypot(xx, xy, xz);
  if (xLength < 1e-12) throw new RangeError("up must not be parallel to the viewing direction.");
  xx /= xLength; xy /= xLength; xz /= xLength;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return [
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * position.x + xy * position.y + xz * position.z),
    -(yx * position.x + yy * position.y + yz * position.z),
    -(zx * position.x + zy * position.y + zz * position.z), 1,
  ];
}

/** Standard right-handed perspective projection matrix (WebGL clip-space depth). */
export function perspectiveMatrix(projection: PerspectiveProjection): Matrix4 {
  validateProjection(projection);
  const f = 1 / Math.tan(projection.fieldOfViewY / 2);
  const nf = 1 / (projection.near - projection.far);
  return [
    f / projection.aspectRatio, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (projection.far + projection.near) * nf, -1,
    0, 0, 2 * projection.far * projection.near * nf, 0,
  ];
}

/** Sample animated position/rotation/scale and vertical field of view. */
export function sampleCameraTrack(
  track: CameraTrack,
  timeMs: number,
  projection: Omit<PerspectiveProjection, "fieldOfViewY">,
): Camera3D {
  return camera3D(sampleTransformTrack(track.transform, timeMs), {
    ...projection,
    fieldOfViewY: sampleNumericTrack(track.fieldOfViewY, timeMs),
  });
}

/** Local camera matrix, suitable for placing directly on a Scene Graph node. */
export function cameraLocalMatrix(camera: Camera3D): Matrix4 {
  validateProjection(camera.projection);
  return transformToMatrix4(camera.transform);
}

/** A neutral camera world transform helper. */
export function identityCameraWorldMatrix(): Matrix4 {
  return identityMatrix4();
}
