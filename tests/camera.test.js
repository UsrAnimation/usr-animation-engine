import test from "node:test";
import assert from "node:assert/strict";
import {
  camera3D, cameraLocalMatrix, cameraViewMatrix, identityCameraWorldMatrix,
  invertMatrix4, lookAtViewMatrix, perspectiveMatrix, sampleCameraTrack,
} from "../dist/camera/index.js";
import { transform3D } from "../dist/math/index.js";
import { vector3 } from "../dist/math/index.js";
import { transformPoint3, evaluateSceneGraph } from "../dist/scene/index.js";

const close = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} near ${expected}`);
const projection = { fieldOfViewY: Math.PI / 2, aspectRatio: 16 / 9, near: 0.1, far: 100 };

test("camera at origin with zero rotation has identity view matrix", () => {
  const camera = camera3D(transform3D(), projection);
  assert.deepEqual(cameraViewMatrix(cameraLocalMatrix(camera)), identityCameraWorldMatrix());
});

test("camera translation is inverted in view space", () => {
  const world = cameraLocalMatrix(camera3D(transform3D(vector3(5, 0, 0)), projection));
  const view = cameraViewMatrix(world);
  assert.deepEqual(transformPoint3(view, vector3(5, 0, -4)), { x: 0, y: 0, z: -4 });
});

test("camera rotation is inverted in view space", () => {
  const world = cameraLocalMatrix(camera3D(transform3D(vector3(), vector3(0, Math.PI / 2, 0)), projection));
  const originInView = transformPoint3(cameraViewMatrix(world), vector3(0, 0, -2));
  close(originInView.x, -2);
  close(originInView.z, 0);
});

test("look-at aims the camera toward a target on negative Z", () => {
  const view = lookAtViewMatrix(vector3(0, 0, 5), vector3(0, 0, 0));
  const targetInView = transformPoint3(view, vector3(0, 0, 0));
  close(targetInView.x, 0); close(targetInView.y, 0); close(targetInView.z, -5);
});

test("look-at aims toward a target on positive X", () => {
  const view = lookAtViewMatrix(vector3(0, 0, 0), vector3(5, 0, 0));
  const targetInView = transformPoint3(view, vector3(5, 0, 0));
  close(targetInView.x, 0); close(targetInView.y, 0); close(targetInView.z, -5);
});

test("perspective matrix encodes vertical FOV and aspect ratio", () => {
  const matrix = perspectiveMatrix(projection);
  close(matrix[5], 1);
  close(matrix[0], 9 / 16);
  assert.equal(matrix[11], -1);
});

test("perspective rejects invalid clipping and field-of-view values", () => {
  assert.throws(() => perspectiveMatrix({ ...projection, fieldOfViewY: Math.PI }), RangeError);
  assert.throws(() => perspectiveMatrix({ ...projection, aspectRatio: 0 }), RangeError);
  assert.throws(() => perspectiveMatrix({ ...projection, near: 0 }), RangeError);
  assert.throws(() => perspectiveMatrix({ ...projection, far: 0.1 }), RangeError);
});

test("camera world transform can be inherited from its Scene Graph parent", () => {
  const graph = { roots: [{
    id: "rig", name: "Rig", transform: transform3D(vector3(10, 0, 0)), children: [{
      id: "camera", name: "Camera", transform: transform3D(vector3(0, 2, 0)), children: [],
    }],
  }] };
  const cameraNode = evaluateSceneGraph(graph)[1];
  const cameraOriginInView = transformPoint3(cameraViewMatrix(cameraNode.worldMatrix), vector3(10, 2, 0));
  close(cameraOriginInView.x, 0); close(cameraOriginInView.y, 0); close(cameraOriginInView.z, 0);
});

test("camera track animates transform and field of view on the Timeline", () => {
  const track = {
    transform: { keyframes: [
      { atMs: 0, value: transform3D(vector3(0, 0, 0)) },
      { atMs: 1000, value: transform3D(vector3(10, 4, 2), vector3(0, 1, 0)) },
    ] },
    fieldOfViewY: { keyframes: [{ atMs: 0, value: 1 }, { atMs: 1000, value: 2 }] },
  };
  const sampled = sampleCameraTrack(track, 500, { aspectRatio: 2, near: 0.1, far: 200 });
  close(sampled.transform.position.x, 5);
  close(sampled.transform.position.y, 2);
  close(sampled.transform.rotation.y, 0.5);
  close(sampled.projection.fieldOfViewY, 1.5);
});

test("matrix inversion rejects singular matrices", () => {
  assert.throws(() => invertMatrix4(new Array(16).fill(0)), /invertible/);
});
