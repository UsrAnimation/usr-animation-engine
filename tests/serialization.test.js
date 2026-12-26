import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseProjectJson,
  serializeProject,
} from "../dist/domain/index.js";

test("parses the example project file", () => {
  const json = readFileSync(
    new URL("../examples/minimal-project.v1.json", import.meta.url),
    "utf8",
  );
  const result = parseProjectJson(json);
  assert.equal(result.valid, true);
  if (result.valid) {
    assert.equal(result.value.id, "example-project");
    assert.equal(result.value.scenes.length, 1);
  }
});

test("returns a useful issue for malformed JSON", () => {
  const result = parseProjectJson("{ this is not json }");
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.equal(result.issues[0].path, "$");
    assert.match(result.issues[0].message, /valid JSON/);
  }
});

test("serializes and parses a project without losing its data", () => {
  const input = {
    formatVersion: 1,
    id: "round-trip",
    name: "Round Trip",
    createdAt: "2026-12-26T00:00:00.000Z",
    assets: [],
    scenes: [
      { id: "scene-1", name: "First", durationMs: 2500, assetIds: [] },
    ],
  };

  const serialized = serializeProject(input);
  assert.equal(serialized.valid, true);
  if (serialized.valid) {
    const parsed = parseProjectJson(serialized.json);
    assert.equal(parsed.valid, true);
    if (parsed.valid) {
      assert.deepEqual(parsed.value, input);
    }
  }
});

test("does not serialize an invalid project", () => {
  const result = serializeProject({ id: "incomplete" });
  assert.equal(result.valid, false);
  if (!result.valid) {
    assert.ok(result.issues.length > 0);
  }
});
