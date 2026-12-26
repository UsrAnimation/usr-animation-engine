import test from "node:test";
import assert from "node:assert/strict";
import { PROJECT_FORMAT_VERSION, validateProject } from "../dist/domain/index.js";

const validProject = () => ({
  formatVersion: PROJECT_FORMAT_VERSION,
  id: "project-demo",
  name: "Demo project",
  createdAt: "2026-12-26T00:00:00.000Z",
  assets: [
    { id: "character-main", kind: "character", source: "assets/characters/main.json" },
  ],
  scenes: [
    { id: "scene-opening", name: "Opening", durationMs: 5000, assetIds: ["character-main"] },
  ],
});

test("accepts a valid version 1 project", () => {
  const result = validateProject(validProject());
  assert.equal(result.valid, true);
  if (result.valid) {
    assert.equal(result.value.scenes[0].durationMs, 5000);
    assert.equal(result.value.assets[0].kind, "character");
  }
});

test("rejects unsupported format versions", () => {
  const project = validProject();
  project.formatVersion = 99;
  const result = validateProject(project);
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.issues.some((issue) => issue.path === "$.formatVersion"));
  }
});

test("rejects scenes that reference missing assets", () => {
  const project = validProject();
  project.scenes[0].assetIds = ["missing-asset"];
  const result = validateProject(project);
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.issues.some((issue) => issue.message.includes("does not exist")));
  }
});

test("rejects duplicate scene identifiers", () => {
  const project = validProject();
  project.scenes.push({ ...project.scenes[0], name: "Duplicate" });
  const result = validateProject(project);
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.issues.some((issue) => issue.message.includes("Duplicate scene id")));
  }
});

test("rejects zero or fractional scene durations", () => {
  for (const durationMs of [0, 1.5, -100]) {
    const project = validProject();
    project.scenes[0].durationMs = durationMs;
    const result = validateProject(project);
    assert.equal(result.valid, false);
  }
});

test("rejects non-object input safely", () => {
  const result = validateProject(null);
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.equal(result.issues[0].path, "$");
  }
});
