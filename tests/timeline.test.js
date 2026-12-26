import test from "node:test";
import assert from "node:assert/strict";
import {
  applyEasing,
  clampTimeMs,
  interpolateNumber,
  progressAtTime,
  sampleNumericTrack,
} from "../dist/timeline/index.js";

test("clamps timeline time to its duration", () => {
  assert.equal(clampTimeMs(1500, 1000), 1000);
  assert.equal(clampTimeMs(250, 1000), 250);
});

test("rejects invalid timeline time and duration", () => {
  assert.throws(() => clampTimeMs(-1, 1000), RangeError);
  assert.throws(() => clampTimeMs(1.5, 1000), RangeError);
  assert.throws(() => clampTimeMs(0, 0), RangeError);
});

test("calculates normalized timeline progress", () => {
  assert.equal(progressAtTime(0, 2000), 0);
  assert.equal(progressAtTime(1000, 2000), 0.5);
  assert.equal(progressAtTime(3000, 2000), 1);
});

test("interpolates numbers and clamps progress", () => {
  assert.equal(interpolateNumber(10, 20, 0.5), 15);
  assert.equal(interpolateNumber(10, 20, -1), 10);
  assert.equal(interpolateNumber(10, 20, 2), 20);
});

test("applies deterministic easing curves", () => {
  assert.equal(applyEasing(0.5, "linear"), 0.5);
  assert.equal(applyEasing(0.5, "ease-in"), 0.25);
  assert.equal(applyEasing(0.5, "ease-out"), 0.75);
  assert.equal(applyEasing(0.5, "ease-in-out"), 0.5);
});

test("samples a track at exact keyframes and between them", () => {
  const track = {
    keyframes: [
      { atMs: 0, value: 0 },
      { atMs: 1000, value: 100 },
    ],
  };
  assert.equal(sampleNumericTrack(track, 0), 0);
  assert.equal(sampleNumericTrack(track, 500), 50);
  assert.equal(sampleNumericTrack(track, 1000), 100);
});

test("holds first and last values outside the keyframe range", () => {
  const track = {
    keyframes: [
      { atMs: 200, value: 5 },
      { atMs: 800, value: 25 },
    ],
  };
  assert.equal(sampleNumericTrack(track, 0), 5);
  assert.equal(sampleNumericTrack(track, 1000), 25);
});

test("supports easing within a keyframe segment", () => {
  const track = {
    easing: "ease-in",
    keyframes: [
      { atMs: 0, value: 0 },
      { atMs: 1000, value: 100 },
    ],
  };
  assert.equal(sampleNumericTrack(track, 500), 25);
});

test("rejects empty, unordered, duplicate, or invalid keyframes", () => {
  assert.throws(() => sampleNumericTrack({ keyframes: [] }, 0), RangeError);
  assert.throws(() => sampleNumericTrack({
    keyframes: [{ atMs: 500, value: 1 }, { atMs: 100, value: 2 }],
  }, 200), RangeError);
  assert.throws(() => sampleNumericTrack({
    keyframes: [{ atMs: 100, value: 1 }, { atMs: 100, value: 2 }],
  }, 100), RangeError);
  assert.throws(() => sampleNumericTrack({
    keyframes: [{ atMs: 0, value: Number.NaN }],
  }, 0), RangeError);
});
