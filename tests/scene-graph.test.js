import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateSceneGraph,
  identityMatrix4,
  multiplyMatrix4,
  transformPoint3,
  transformToMatrix4,
} from "../dist/scene/index.js";
import { identityTransform3D, transform3D } from "../dist/math/index.js";
import { vector3 } from "../dist/math/index.js";

const close = (actual, expected, epsilon = 1e-10) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be close to ${expected}`);
};

test("identity matrix leaves points unchanged", () => {
  assert.deepEqual(transformPoint3(identityMatrix4(), { x: 2, y: -3, z: 4 }), {
    x: 2, y: -3, z: 4,
  });
});

test("converts local position, rotation, and scale to a matrix", () => {
  const matrix = transformToMatrix4(transform3D(
    vector3(5, 6, 7),
    vector3(0, 0, Math.PI / 2),
    vector3(2, 2, 2),
  ));
  const point = transformPoint3(matrix, { x: 1, y: 0, z: 0 });
  close(point.x, 5);
  close(point.y, 8);
  close(point.z, 7);
});

test("multiplies matrices in parent-times-local order", () => {
  const parent = transformToMatrix4(transform3D(vector3(10, 0, 0)));
  const child = transformToMatrix4(transform3D(vector3(2, 0, 0)));
  const combined = multiplyMatrix4(parent, child);
  const point = transformPoint3(combined, { x: 0, y: 0, z: 0 });
  assert.deepEqual(point, { x: 12, y: 0, z: 0 });
});

test("parent translation, rotation, and scale affect child world position", () => {
  const graph = {
    roots: [{
      id: "character",
      name: "Character",
      transform: transform3D(
        vector3(10, 0, 0),
        vector3(0, 0, Math.PI / 2),
        vector3(2, 2, 2),
      ),
      children: [{
        id: "hand",
        name: "Hand",
        transform: transform3D(vector3(1, 0, 0)),
        children: [],
      }],
    }],
  };

  const evaluated = evaluateSceneGraph(graph);
  assert.deepEqual(evaluated.map(({ id, depth }) => ({ id, depth })), [
    { id: "character", depth: 0 },
    { id: "hand", depth: 1 },
  ]);
  const handOrigin = transformPoint3(evaluated[1].worldMatrix, { x: 0, y: 0, z: 0 });
  close(handOrigin.x, 10);
  close(handOrigin.y, 2);
  close(handOrigin.z, 0);
});

test("grandchildren inherit every ancestor transform", () => {
  const graph = {
    roots: [{
      id: "root",
      name: "Root",
      transform: transform3D(vector3(10, 0, 0)),
      children: [{
        id: "middle",
        name: "Middle",
        transform: transform3D(vector3(0, 5, 0)),
        children: [{
          id: "leaf",
          name: "Leaf",
          transform: transform3D(vector3(0, 0, 3)),
          children: [],
        }],
      }],
    }],
  };

  const leaf = evaluateSceneGraph(graph)[2];
  assert.deepEqual(transformPoint3(leaf.worldMatrix, { x: 0, y: 0, z: 0 }), {
    x: 10, y: 5, z: 3,
  });
});

test("supports multiple independent root nodes", () => {
  const graph = {
    roots: [
      { id: "a", name: "A", transform: transform3D(vector3(1, 0, 0)), children: [] },
      { id: "b", name: "B", transform: transform3D(vector3(0, 2, 0)), children: [] },
    ],
  };
  const evaluated = evaluateSceneGraph(graph);
  assert.equal(evaluated.length, 2);
  assert.deepEqual(transformPoint3(evaluated[0].worldMatrix, { x: 0, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
  assert.deepEqual(transformPoint3(evaluated[1].worldMatrix, { x: 0, y: 0, z: 0 }), { x: 0, y: 2, z: 0 });
});

test("rejects duplicate IDs and malformed nodes", () => {
  assert.throws(() => evaluateSceneGraph({
    roots: [
      { id: "same", name: "One", transform: identityTransform3D(), children: [] },
      { id: "same", name: "Two", transform: identityTransform3D(), children: [] },
    ],
  }), /Duplicate scene node id/);
  assert.throws(() => evaluateSceneGraph({ roots: [{ id: "", name: "Empty", transform: identityTransform3D(), children: [] }] }), TypeError);
  assert.throws(() => evaluateSceneGraph({ roots: [{ id: "bad", name: "Bad", transform: null, children: [] }] }), TypeError);
  assert.throws(() => evaluateSceneGraph({ roots: [{ id: "bad", name: "Bad", transform: identityTransform3D(), children: null }] }), TypeError);
});

test("rejects non-finite transform components and invalid matrices", () => {
  const invalid = {
    position: { x: Number.NaN, y: 0, z: 0 },
    rotation: vector3(),
    scale: vector3(1, 1, 1),
  };
  assert.throws(() => transformToMatrix4(invalid), RangeError);
  assert.throws(() => multiplyMatrix4([1], identityMatrix4()), RangeError);
});
