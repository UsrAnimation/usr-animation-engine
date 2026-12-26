import test from "node:test";
import assert from "node:assert/strict";
import {
  addVector3,
  identityTransform3D,
  interpolateVector3,
  sampleTransformTrack,
  scaleVector3,
  subtractVector3,
  transform3D,
  vector3,
} from "../dist/math/index.js";

test("creates vectors and performs vector arithmetic", () => {
  assert.deepEqual(addVector3(vector3(1, 2, 3), vector3(4, 5, 6)), vector3(5, 7, 9));
  assert.deepEqual(subtractVector3(vector3(4, 5, 6), vector3(1, 2, 3)), vector3(3, 3, 3));
  assert.deepEqual(scaleVector3(vector3(1, -2, 3), 2), vector3(2, -4, 6));
});

test("validates vector values and interpolation progress", () => {
  assert.throws(() => vector3(Number.NaN, 0, 0), RangeError);
  assert.throws(() => scaleVector3(vector3(), Number.POSITIVE_INFINITY), RangeError);
  assert.deepEqual(interpolateVector3(vector3(0, 0, 0), vector3(10, 20, 30), 0.5), vector3(5, 10, 15));
  assert.deepEqual(interpolateVector3(vector3(), vector3(1, 2, 3), 2), vector3(1, 2, 3));
});

test("provides a neutral identity transform", () => {
  assert.deepEqual(identityTransform3D(), {
    position: vector3(0, 0, 0),
    rotation: vector3(0, 0, 0),
    scale: vector3(1, 1, 1),
  });
});

test("creates transforms with validated components", () => {
  assert.deepEqual(transform3D(vector3(1, 2, 3), vector3(0, 1, 0), vector3(2, 2, 2)), {
    position: vector3(1, 2, 3),
    rotation: vector3(0, 1, 0),
    scale: vector3(2, 2, 2),
  });
  assert.throws(() => transform3D(vector3(), vector3(), vector3(Number.NaN, 1, 1)), RangeError);
});

test("samples position, rotation, and scale together on the timeline", () => {
  const track = {
    keyframes: [
      {
        atMs: 0,
        value: transform3D(vector3(0, 0, 0), vector3(0, 0, 0), vector3(1, 1, 1)),
      },
      {
        atMs: 1000,
        value: transform3D(vector3(10, 20, 30), vector3(1, 2, 3), vector3(3, 5, 7)),
      },
    ],
  };

  assert.deepEqual(sampleTransformTrack(track, 500), {
    position: vector3(5, 10, 15),
    rotation: vector3(0.5, 1, 1.5),
    scale: vector3(2, 3, 4),
  });
});

test("applies easing consistently to every transform component", () => {
  const track = {
    easing: "ease-in",
    keyframes: [
      { atMs: 0, value: identityTransform3D() },
      { atMs: 1000, value: transform3D(vector3(100, 100, 100), vector3(2, 2, 2), vector3(5, 5, 5)) },
    ],
  };

  assert.deepEqual(sampleTransformTrack(track, 500), {
    position: vector3(25, 25, 25),
    rotation: vector3(0.5, 0.5, 0.5),
    scale: vector3(2, 2, 2),
  });
});

test("holds transform endpoints and rejects invalid tracks", () => {
  const track = {
    keyframes: [
      { atMs: 100, value: identityTransform3D() },
      { atMs: 200, value: transform3D(vector3(2, 0, 0)) },
    ],
  };
  assert.deepEqual(sampleTransformTrack(track, 0), identityTransform3D());
  assert.deepEqual(sampleTransformTrack(track, 300), transform3D(vector3(2, 0, 0)));
  assert.throws(() => sampleTransformTrack({ keyframes: [] }, 0), RangeError);
  assert.throws(() => sampleTransformTrack({
    keyframes: [
      { atMs: 100, value: identityTransform3D() },
      { atMs: 100, value: identityTransform3D() },
    ],
  }, 100), RangeError);
  assert.throws(() => sampleTransformTrack(track, -1), RangeError);
});
