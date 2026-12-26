import test from "node:test";
import assert from "node:assert/strict";
import { ENGINE_NAME, ENGINE_VERSION } from "../dist/index.js";

test("exports the expected engine identity", () => {
  assert.equal(ENGINE_NAME, "Usr Animation Engine");
  assert.equal(ENGINE_VERSION, "0.1.0");
});
