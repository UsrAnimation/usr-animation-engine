import test from "node:test";
import assert from "node:assert/strict";
import { createWebGL2Renderer } from "../dist/renderer/webgl2-renderer.js";
import { camera3D } from "../dist/camera/index.js";
import { transform3D } from "../dist/math/index.js";
import { vector3 } from "../dist/math/index.js";

function fakeWebGL(overrides = {}) {
  let nextId = 0;
  const calls = { draws: [], matrices: [], colors: [], bufferUsages: [], createdBuffers: 0, deletedBuffers: 0, deletedPrograms: 0 };
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    DEPTH_TEST: 5, COLOR_BUFFER_BIT: 1, DEPTH_BUFFER_BIT: 2,
    ARRAY_BUFFER: 6, STATIC_DRAW: 7, FLOAT: 8, TRIANGLES: 9, DYNAMIC_DRAW: 10,
    drawingBufferWidth: 640, drawingBufferHeight: 360,
    createShader: () => ({ id: ++nextId }),
    shaderSource: () => {}, compileShader: () => {},
    getShaderParameter: () => true, getShaderInfoLog: () => "",
    deleteShader: () => {},
    createProgram: () => ({ id: ++nextId }), attachShader: () => {}, linkProgram: () => {},
    getProgramParameter: () => true, getProgramInfoLog: () => "", deleteProgram: () => { calls.deletedPrograms += 1; },
    getAttribLocation: () => 0, getUniformLocation: () => ({}),
    viewport: () => {}, clearColor: () => {}, clearDepth: () => {}, enable: () => {}, clear: () => {},
    useProgram: () => {}, createBuffer: () => { calls.createdBuffers += 1; return { id: ++nextId }; }, bindBuffer: () => {}, bufferData: (_target, _data, usage) => calls.bufferUsages.push(usage),
    enableVertexAttribArray: () => {}, vertexAttribPointer: () => {},
    uniformMatrix4fv: (_location, _transpose, matrix) => calls.matrices.push(Array.from(matrix)),
    uniform4f: (_location, ...color) => calls.colors.push(color),
    drawArrays: (_mode, _first, count) => calls.draws.push(count),
    deleteBuffer: () => { calls.deletedBuffers += 1; },
    ...overrides,
  };
  return { gl, calls };
}

const camera = camera3D(transform3D(), {
  fieldOfViewY: Math.PI / 2, aspectRatio: 16 / 9, near: 0.1, far: 100,
});
const triangle = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);

test("WebGL2 renderer draws a mesh using camera and inherited Scene Graph transforms", () => {
  const { gl, calls } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [
    { id: "camera", name: "Camera", transform: transform3D(vector3(0, 0, 5)), children: [] },
    { id: "group", name: "Group", transform: transform3D(vector3(1, 0, 0)), children: [
      { id: "triangle", name: "Triangle", transform: transform3D(vector3(2, 0, 0)), children: [] },
    ] },
  ] };
  const result = renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "triangle", positions: triangle, color: [0.2, 0.4, 0.6, 1],
  }]);
  assert.deepEqual(result, { drawCalls: 1, renderedNodeIds: ["triangle"] });
  assert.deepEqual(calls.draws, [3]);
  assert.equal(calls.matrices.length, 1);
  // The child inherits x=1 from its parent and adds its own local x=2.
  assert.ok(Math.abs(calls.matrices[0][12] - 1.6875) < 1e-6);
  assert.deepEqual(calls.colors[0], [0.2, 0.4, 0.6, 1]);
  assert.equal(calls.createdBuffers, 1);
  assert.deepEqual(calls.bufferUsages, [gl.DYNAMIC_DRAW]);
  renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "triangle", positions: triangle, color: [0.2, 0.4, 0.6, 1],
  }]);
  assert.equal(calls.createdBuffers, 1);
  assert.deepEqual(calls.bufferUsages, [gl.DYNAMIC_DRAW, gl.DYNAMIC_DRAW]);
  renderer.dispose();
  assert.equal(calls.deletedBuffers, 1);
  assert.equal(calls.deletedPrograms, 1);
});

test("renderer rejects missing camera and unknown mesh node", () => {
  const { gl } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [{ id: "camera", name: "Camera", transform: transform3D(), children: [] }] };
  assert.throws(() => renderer.renderFrame(graph, "missing", camera, []), /Camera node not found/);
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "absent", positions: triangle, color: [1, 1, 1, 1],
  }]), /unknown Scene Graph node/);
  renderer.dispose();
});

test("renderer validates mesh geometry and color before drawing", () => {
  const { gl, calls } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [{ id: "camera", name: "Camera", transform: transform3D(), children: [
    { id: "mesh", name: "Mesh", transform: transform3D(), children: [] },
  ] }] };
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "mesh", positions: new Float32Array([0, 0, 0]), color: [1, 1, 1, 1],
  }]), /at least three XYZ vertices/);
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "mesh", positions: triangle, color: [2, 1, 1, 1],
  }]), /between 0 and 1/);
  assert.equal(calls.draws.length, 0);
  renderer.dispose();
});

test("renderer validates the full frame before issuing any draw call", () => {
  const { gl, calls } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [{ id: "camera", name: "Camera", transform: transform3D(), children: [
    { id: "mesh", name: "Mesh", transform: transform3D(), children: [] },
  ] }] };
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, [
    { nodeId: "mesh", positions: triangle, color: [1, 1, 1, 1] },
    { nodeId: "missing", positions: triangle, color: [1, 1, 1, 1] },
  ]), /unknown Scene Graph node/);
  assert.equal(calls.draws.length, 0);
  assert.equal(calls.createdBuffers, 0);
  renderer.dispose();
});

test("renderer rejects duplicate meshes for the same scene node", () => {
  const { gl } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [{ id: "camera", name: "Camera", transform: transform3D(), children: [
    { id: "mesh", name: "Mesh", transform: transform3D(), children: [] },
  ] }] };
  const mesh = { nodeId: "mesh", positions: triangle, color: [1, 1, 1, 1] };
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, [mesh, mesh]), /Only one mesh/);
  renderer.dispose();
});

test("renderer reports shader compilation failures", () => {
  const { gl } = fakeWebGL({ getShaderParameter: () => false, getShaderInfoLog: () => "synthetic failure" });
  assert.throws(() => createWebGL2Renderer(gl), /shader compilation failed: synthetic failure/);
});

test("renderer cannot render after disposal", () => {
  const { gl } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  renderer.dispose();
  const graph = { roots: [{ id: "camera", name: "Camera", transform: transform3D(), children: [] }] };
  assert.throws(() => renderer.renderFrame(graph, "camera", camera, []), /disposed/);
});
