import test from "node:test";
import assert from "node:assert/strict";
import { createWebGL2Renderer } from "../dist/renderer/webgl2-renderer.js";
import { computeVertexNormals, createBoxGeometry, createPlaneGeometry, createTriangleGeometry, validateGeometry } from "../dist/renderer/geometry.js";
import { createLitMaterial, createUnlitMaterial, validateMaterial } from "../dist/renderer/material.js";
import { createAmbientLight, createDirectionalLight, validateLighting } from "../dist/renderer/lighting.js";
import { camera3D } from "../dist/camera/index.js";
import { transform3D } from "../dist/math/index.js";
import { vector3 } from "../dist/math/index.js";

function fakeWebGL(overrides = {}) {
  let nextId = 0;
  const calls = { draws: [], matrices: [], colors: [], bufferUsages: [], createdBuffers: 0, deletedBuffers: 0, deletedPrograms: 0 };
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    DEPTH_TEST: 5, COLOR_BUFFER_BIT: 1, DEPTH_BUFFER_BIT: 2,
    ARRAY_BUFFER: 6, STATIC_DRAW: 7, FLOAT: 8, TRIANGLES: 9, DYNAMIC_DRAW: 10, ELEMENT_ARRAY_BUFFER: 11, UNSIGNED_SHORT: 12, BLEND: 13, SRC_ALPHA: 14, ONE_MINUS_SRC_ALPHA: 15,
    drawingBufferWidth: 640, drawingBufferHeight: 360,
    createShader: () => ({ id: ++nextId }),
    shaderSource: () => {}, compileShader: () => {},
    getShaderParameter: () => true, getShaderInfoLog: () => "",
    deleteShader: () => {},
    createProgram: () => ({ id: ++nextId }), attachShader: () => {}, linkProgram: () => {},
    getProgramParameter: () => true, getProgramInfoLog: () => "", deleteProgram: () => { calls.deletedPrograms += 1; },
    getAttribLocation: (_program, name) => name === "aNormal" ? 1 : 0, getUniformLocation: () => ({}), uniformMatrix3fv: () => {}, uniform1i: () => {}, uniform1f: () => {}, uniform3f: () => {},
    viewport: () => {}, clearColor: () => {}, clearDepth: () => {}, enable: () => {}, clear: () => {},
    useProgram: () => {}, createBuffer: () => { calls.createdBuffers += 1; return { id: ++nextId }; }, bindBuffer: () => {}, bufferData: (_target, _data, usage) => calls.bufferUsages.push(usage),
    enableVertexAttribArray: () => {}, disableVertexAttribArray: () => {}, vertexAttribPointer: () => {},
    uniformMatrix4fv: (_location, _transpose, matrix) => calls.matrices.push(Array.from(matrix)),
    uniform4f: (_location, ...color) => calls.colors.push(color),
    drawArrays: (_mode, _first, count) => calls.draws.push(count), drawElements: (_mode, count) => calls.draws.push(count), blendFunc: () => {}, disable: () => {},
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
  assert.deepEqual(calls.bufferUsages, [gl.STATIC_DRAW]);
  renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "triangle", positions: triangle, color: [0.2, 0.4, 0.6, 1],
  }]);
  assert.equal(calls.createdBuffers, 1);
  assert.deepEqual(calls.bufferUsages, [gl.STATIC_DRAW]);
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

test("geometry primitives create valid indexed plane and box meshes", () => {
  const plane = createPlaneGeometry(2, 4);
  const box = createBoxGeometry(2, 3, 4);
  const triangleGeometry = createTriangleGeometry(2);
  validateGeometry(plane); validateGeometry(box); validateGeometry(triangleGeometry);
  assert.equal(plane.positions.length / 3, 4);
  assert.equal(plane.indices.length, 6);
  assert.equal(box.positions.length / 3, 24);
  assert.equal(box.indices.length, 36);
  assert.equal(triangleGeometry.indices.length, 3);
  assert.throws(() => createBoxGeometry(0, 1, 1), /dimensions/);
  assert.throws(() => validateGeometry({ positions: new Float32Array([0,0,0, 1,0,0, 0,1,0]), indices: new Uint16Array([0,1,9]) }), /outside/);
});

test("unlit material validates color, opacity and transparency", () => {
  const material = createUnlitMaterial([0.2, 0.4, 0.6, 1], { opacity: 0.5 });
  validateMaterial(material);
  assert.equal(material.transparent, true);
  assert.equal(material.opacity, 0.5);
  assert.throws(() => createUnlitMaterial([2, 0, 0, 1]), /baseColor/);
  assert.throws(() => createUnlitMaterial([1, 1, 1, 1], { opacity: 2 }), /opacity/);
});

test("renderer draws indexed geometry with a modular material and releases both GPU buffers", () => {
  const { gl, calls } = fakeWebGL();
  const renderer = createWebGL2Renderer(gl);
  const graph = { roots: [
    { id: "camera", name: "Camera", transform: transform3D(vector3(0, 0, 5)), children: [] },
    { id: "box", name: "Box", transform: transform3D(), children: [] },
  ] };
  const geometry = createBoxGeometry();
  const material = createUnlitMaterial([0.8, 0.2, 0.1, 1]);
  const result = renderer.renderFrame(graph, "camera", camera, [{
    nodeId: "box", positions: geometry.positions, color: [1, 1, 1, 1], geometry, material,
  }]);
  assert.deepEqual(result.renderedNodeIds, ["box"]);
  assert.deepEqual(calls.draws, [36]);
  assert.equal(calls.createdBuffers, 2);
  renderer.dispose();
  assert.equal(calls.deletedBuffers, 2);
});

test("geometry generates normalized surface normals and rejects degenerate triangles", () => {
  const plane=createPlaneGeometry(2,2);
  assert.equal(plane.normals.length,plane.positions.length);
  for(let i=2;i<plane.normals.length;i+=3) assert.ok(Math.abs(plane.normals[i]-1)<1e-6);
  const box=createBoxGeometry();
  assert.equal(box.normals.length,box.positions.length);
  assert.ok(Math.abs(box.normals[2]-1)<1e-6);
  assert.throws(()=>computeVertexNormals(new Float32Array([0,0,0,1,1,1,2,2,2])),/degenerate/);
});

test("lit material validates diffuse response and lighting validates normalized directions", () => {
  const material=createLitMaterial([0.7,0.6,0.5,1],{diffuseStrength:1.5});
  validateMaterial(material);
  assert.equal(material.type,"lit");
  assert.equal(material.diffuseStrength,1.5);
  assert.throws(()=>createLitMaterial([1,1,1,1],{diffuseStrength:5}),/diffuseStrength/);
  const ambient=createAmbientLight([1,1,1,1],0.2);
  const directional=createDirectionalLight([0,0,-4],[1,0.9,0.8,1],1.2);
  assert.deepEqual(directional.direction,[0,0,-1]);
  validateLighting({ambient,directional});
  assert.throws(()=>createDirectionalLight([0,0,0]),/non-zero/);
});

test("renderer uploads normal buffers and supplies lighting uniforms for lit geometry", () => {
  const {gl,calls}=fakeWebGL();
  const renderer=createWebGL2Renderer(gl);
  const graph={roots:[
    {id:"camera",name:"Camera",transform:transform3D(vector3(0,0,5)),children:[]},
    {id:"box",name:"Box",transform:transform3D(),children:[]},
  ]};
  const geometry=createBoxGeometry();
  const result=renderer.renderFrame(graph,"camera",camera,[{
    nodeId:"box",positions:geometry.positions,color:[1,1,1,1],geometry,material:createLitMaterial([0.8,0.7,0.6,1]),
  }],{ambient:createAmbientLight(),directional:createDirectionalLight([0,0,-1])});
  assert.deepEqual(result.renderedNodeIds,["box"]);
  assert.equal(calls.createdBuffers,3);
  renderer.dispose();
  assert.equal(calls.deletedBuffers,3);
});

test("renderer caches generated normals and reuses all GPU buffers across lit frames", () => {
  const {gl,calls}=fakeWebGL();
  const renderer=createWebGL2Renderer(gl);
  const graph={roots:[
    {id:"camera",name:"Camera",transform:transform3D(vector3(0,0,5)),children:[]},
    {id:"plane",name:"Plane",transform:transform3D(),children:[]},
  ]};
  const positions=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]);
  const indices=new Uint16Array([0,1,2,0,2,3]);
  const mesh={nodeId:"plane",positions,color:[1,1,1,1],indices,material:createLitMaterial([0.4,0.5,0.6,1])};
  const lighting={ambient:createAmbientLight(),directional:createDirectionalLight([0,0,-1])};
  renderer.renderFrame(graph,"camera",camera,[mesh],lighting);
  assert.equal(calls.createdBuffers,3);
  renderer.renderFrame(graph,"camera",camera,[mesh],lighting);
  assert.equal(calls.createdBuffers,3);
  renderer.dispose();
  assert.equal(calls.deletedBuffers,3);
});
