/**
 * Hierarchical scene graph with deterministic world-matrix evaluation.
 *
 * Nodes store local transforms. A child's world matrix is the product of its
 * ancestors' world matrices and its own local matrix. Matrices are column-major
 * 4x4 arrays, compatible with common 3D graphics conventions.
 */

import type { Transform3D } from "../math/transform.js";

export interface SceneNode {
  readonly id: string;
  readonly name: string;
  readonly transform: Transform3D;
  readonly children: readonly SceneNode[];
}

export interface SceneGraph {
  readonly roots: readonly SceneNode[];
}

export type Matrix4 = readonly number[];

export interface EvaluatedSceneNode {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
  readonly worldMatrix: Matrix4;
}

function assertNonEmpty(value: string, label: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${label} must be a non-empty string.`);
  }
}

function assertVector(value: unknown, label: string): asserts value is { x: number; y: number; z: number } {
  if (typeof value !== "object" || value === null) {
    throw new TypeError(`${label} must be a 3D vector.`);
  }
  const vector = value as { x?: unknown; y?: unknown; z?: unknown };
  for (const axis of ["x", "y", "z"] as const) {
    if (typeof vector[axis] !== "number" || !Number.isFinite(vector[axis])) {
      throw new RangeError(`${label}.${axis} must be a finite number.`);
    }
  }
}

function validateTransform(transform: Transform3D, label: string): void {
  if (typeof transform !== "object" || transform === null) {
    throw new TypeError(`${label} must be a transform.`);
  }
  assertVector(transform.position, `${label}.position`);
  assertVector(transform.rotation, `${label}.rotation`);
  assertVector(transform.scale, `${label}.scale`);
}

/** Identity matrix in column-major order. */
export function identityMatrix4(): Matrix4 {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
}

/** Multiply two column-major 4x4 matrices (result = a * b). */
export function multiplyMatrix4(a: Matrix4, b: Matrix4): Matrix4 {
  if (a.length !== 16 || b.length !== 16 ||
      [...a, ...b].some((value) => !Number.isFinite(value))) {
    throw new RangeError("Matrix multiplication requires two finite 4x4 matrices.");
  }

  const result = new Array<number>(16).fill(0);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let index = 0; index < 4; index += 1) {
        result[column * 4 + row]! += a[index * 4 + row]! * b[column * 4 + index]!;
      }
    }
  }
  return result;
}

/** Convert a local position/rotation/scale into a 4x4 matrix. */
export function transformToMatrix4(transform: Transform3D): Matrix4 {
  validateTransform(transform, "transform");
  const { position, rotation, scale } = transform;
  const cx = Math.cos(rotation.x), sx = Math.sin(rotation.x);
  const cy = Math.cos(rotation.y), sy = Math.sin(rotation.y);
  const cz = Math.cos(rotation.z), sz = Math.sin(rotation.z);

  // Euler rotation order: X, then Y, then Z (Rz * Ry * Rx).
  const r00 = cz * cy;
  const r01 = cz * sy * sx - sz * cx;
  const r02 = cz * sy * cx + sz * sx;
  const r10 = sz * cy;
  const r11 = sz * sy * sx + cz * cx;
  const r12 = sz * sy * cx - cz * sx;
  const r20 = -sy;
  const r21 = cy * sx;
  const r22 = cy * cx;

  return [
    r00 * scale.x, r10 * scale.x, r20 * scale.x, 0,
    r01 * scale.y, r11 * scale.y, r21 * scale.y, 0,
    r02 * scale.z, r12 * scale.z, r22 * scale.z, 0,
    position.x, position.y, position.z, 1,
  ];
}

/** Transform a point by a column-major 4x4 matrix. */
export function transformPoint3(matrix: Matrix4, point: { x: number; y: number; z: number }): {
  x: number; y: number; z: number;
} {
  if (matrix.length !== 16 || matrix.some((value) => !Number.isFinite(value))) {
    throw new RangeError("A finite 4x4 matrix is required.");
  }
  assertVector(point, "point");
  const { x, y, z } = point;
  const w = matrix[3]! * x + matrix[7]! * y + matrix[11]! * z + matrix[15]!;
  const outX = matrix[0]! * x + matrix[4]! * y + matrix[8]! * z + matrix[12]!;
  const outY = matrix[1]! * x + matrix[5]! * y + matrix[9]! * z + matrix[13]!;
  const outZ = matrix[2]! * x + matrix[6]! * y + matrix[10]! * z + matrix[14]!;
  if (w === 0) throw new RangeError("Transformed point has an invalid homogeneous coordinate.");
  return { x: outX / w, y: outY / w, z: outZ / w };
}

/**
 * Validate a graph and evaluate every node's world matrix in parent-first order.
 * IDs must be unique across the complete graph; malformed nodes and cycles fail.
 */
export function evaluateSceneGraph(graph: SceneGraph): readonly EvaluatedSceneNode[] {
  if (typeof graph !== "object" || graph === null || !Array.isArray(graph.roots)) {
    throw new TypeError("A scene graph must contain a roots array.");
  }

  const ids = new Set<string>();
  const results: EvaluatedSceneNode[] = [];

  function visit(node: SceneNode, parentWorld: Matrix4, depth: number): void {
    if (typeof node !== "object" || node === null) {
      throw new TypeError("Every scene graph node must be an object.");
    }
    assertNonEmpty(node.id, "node.id");
    assertNonEmpty(node.name, "node.name");
    if (ids.has(node.id)) throw new RangeError(`Duplicate scene node id: ${node.id}`);
    ids.add(node.id);
    if (!Array.isArray(node.children)) {
      throw new TypeError(`Node ${node.id} must contain a children array.`);
    }

    const worldMatrix = multiplyMatrix4(parentWorld, transformToMatrix4(node.transform));
    results.push({ id: node.id, name: node.name, depth, worldMatrix });
    for (const child of node.children) visit(child, worldMatrix, depth + 1);
  }

  const identity = identityMatrix4();
  for (const root of graph.roots) visit(root, identity, 0);
  return results;
}
