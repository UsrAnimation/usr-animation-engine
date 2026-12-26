/**
 * WebGL2 geometry renderer foundation.
 * Supports indexed/non-indexed triangle geometry and modular unlit materials.
 * Legacy positions/color meshes remain supported for API compatibility.
 */
import type { Camera3D } from "../camera/camera-3d.js";
import { cameraViewMatrix, perspectiveMatrix } from "../camera/camera-3d.js";
import type { Matrix4, SceneGraph } from "../scene/scene-graph.js";
import { evaluateSceneGraph, multiplyMatrix4 } from "../scene/scene-graph.js";
import { validateGeometry, type GeometryData } from "./geometry.js";
import { validateMaterial, type UnlitMaterial } from "./material.js";

export type ColorRGBA = readonly [number, number, number, number];
export interface RenderableMesh {
  readonly nodeId: string;
  /** Legacy CPU vertex positions; use geometry for indexed meshes. */
  readonly positions: Float32Array;
  /** Legacy flat color; material takes precedence when provided. */
  readonly color: ColorRGBA;
  readonly indices?: Uint16Array;
  readonly geometry?: GeometryData;
  readonly material?: UnlitMaterial;
}
export interface RenderFrameResult {
  readonly drawCalls: number;
  readonly renderedNodeIds: readonly string[];
}
export interface Renderer3D {
  renderFrame(graph: SceneGraph, cameraNodeId: string, camera: Camera3D, meshes: readonly RenderableMesh[]): RenderFrameResult;
  dispose(): void;
}
interface GpuGeometry {
  readonly vertexBuffer: WebGLBuffer;
  readonly indexBuffer?: WebGLBuffer;
  readonly positions: Float32Array;
  readonly indices?: Uint16Array;
}

const VERTEX_SHADER = `#version 300 es
in vec3 aPosition;
uniform mat4 uMvp;
void main() { gl_Position = uMvp * vec4(aPosition, 1.0); }`;
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() { outColor = uColor; }`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("WebGL could not create a shader.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Unknown shader compilation error.";
    gl.deleteShader(shader);
    throw new Error(`WebGL shader compilation failed: ${message}`);
  }
  return shader;
}
function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!program) { gl.deleteShader(vertex); gl.deleteShader(fragment); throw new Error("WebGL could not create a shader program."); }
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? "Unknown program linking error.";
    gl.deleteProgram(program);
    throw new Error(`WebGL shader program linking failed: ${message}`);
  }
  return program;
}
function validateMesh(mesh: RenderableMesh): { positions: Float32Array; indices?: Uint16Array; color: ColorRGBA; transparent: boolean } {
  if (!mesh || typeof mesh.nodeId !== "string" || !mesh.nodeId.trim()) throw new TypeError("Renderable mesh nodeId must not be empty.");
  const geometry = mesh.geometry ?? { positions: mesh.positions, ...(mesh.indices ? { indices: mesh.indices } : {}) };
  validateGeometry(geometry);
  const material = mesh.material;
  if (material) validateMaterial(material);
  const color = material
    ? [material.baseColor[0], material.baseColor[1], material.baseColor[2], material.baseColor[3] * material.opacity] as const
    : mesh.color;
  if (!color || color.length !== 4 || color.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new RangeError("Mesh color must contain four finite values between 0 and 1.");
  }
  const indices = geometry.indices;
  return { positions: geometry.positions, ...(indices ? { indices } : {}), color, transparent: material?.transparent ?? false };
}

export function createWebGL2Renderer(gl: WebGL2RenderingContext, clearColor: ColorRGBA = [0, 0, 0, 1]): Renderer3D {
  if (clearColor.length !== 4 || clearColor.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new RangeError("Clear color must contain four finite values between 0 and 1.");
  }
  const program = createProgram(gl);
  const positionLocation = gl.getAttribLocation(program, "aPosition");
  const mvpLocation = gl.getUniformLocation(program, "uMvp");
  const colorLocation = gl.getUniformLocation(program, "uColor");
  if (positionLocation < 0 || mvpLocation === null || colorLocation === null) {
    gl.deleteProgram(program); throw new Error("WebGL shader program is missing a required attribute or uniform.");
  }
  const resources = new Map<string, GpuGeometry>();
  let disposed = false;
  function release(resource: GpuGeometry): void {
    gl.deleteBuffer(resource.vertexBuffer);
    if (resource.indexBuffer) gl.deleteBuffer(resource.indexBuffer);
  }
  return {
    renderFrame(graph, cameraNodeId, camera, meshes) {
      if (disposed) throw new Error("Renderer has been disposed.");
      const evaluated = evaluateSceneGraph(graph);
      const cameraNode = evaluated.find((node) => node.id === cameraNodeId);
      if (!cameraNode) throw new RangeError(`Camera node not found in Scene Graph: ${cameraNodeId}`);
      const nodes = new Map(evaluated.map((node) => [node.id, node]));
      const seen = new Set<string>();
      const prepared = meshes.map((mesh) => {
        const validated = validateMesh(mesh);
        if (!nodes.has(mesh.nodeId)) throw new RangeError(`Mesh references unknown Scene Graph node: ${mesh.nodeId}`);
        if (seen.has(mesh.nodeId)) throw new RangeError(`Only one mesh per Scene Graph node is supported: ${mesh.nodeId}`);
        seen.add(mesh.nodeId);
        return { mesh, ...validated };
      });
      const view = cameraViewMatrix(cameraNode.worldMatrix);
      const projection = perspectiveMatrix(camera.projection);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(clearColor[0], clearColor[1], clearColor[2], clearColor[3]);
      gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      const renderedNodeIds: string[] = [];
      for (const item of prepared) {
        let resource = resources.get(item.mesh.nodeId);
        if (!resource || resource.positions !== item.positions || resource.indices !== item.indices) {
          if (resource) release(resource);
          const vertexBuffer = gl.createBuffer();
          if (!vertexBuffer) throw new Error(`WebGL could not allocate vertex buffer for ${item.mesh.nodeId}.`);
          gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, item.positions, gl.STATIC_DRAW);
          let indexBuffer: WebGLBuffer | undefined;
          if (item.indices) {
            indexBuffer = gl.createBuffer() ?? undefined;
            if (!indexBuffer) { gl.deleteBuffer(vertexBuffer); throw new Error(`WebGL could not allocate index buffer for ${item.mesh.nodeId}.`); }
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, item.indices, gl.STATIC_DRAW);
          }
          resource = { vertexBuffer, ...(indexBuffer ? { indexBuffer } : {}), positions: item.positions, ...(item.indices ? { indices: item.indices } : {}) };
          resources.set(item.mesh.nodeId, resource);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, resource.vertexBuffer);
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
        if (resource.indexBuffer) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, resource.indexBuffer);
        const mvp: Matrix4 = multiplyMatrix4(projection, multiplyMatrix4(view, nodes.get(item.mesh.nodeId)!.worldMatrix));
        gl.uniformMatrix4fv(mvpLocation, false, new Float32Array(mvp));
        gl.uniform4f(colorLocation, item.color[0], item.color[1], item.color[2], item.color[3]);
        if (item.transparent) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
        else gl.disable(gl.BLEND);
        if (resource.indexBuffer && item.indices) gl.drawElements(gl.TRIANGLES, item.indices.length, gl.UNSIGNED_SHORT, 0);
        else gl.drawArrays(gl.TRIANGLES, 0, item.positions.length / 3);
        renderedNodeIds.push(item.mesh.nodeId);
      }
      return { drawCalls: renderedNodeIds.length, renderedNodeIds };
    },
    dispose() {
      if (!disposed) {
        for (const resource of resources.values()) release(resource);
        resources.clear(); gl.deleteProgram(program); disposed = true;
      }
    },
  };
}
