/**
 * Minimal browser WebGL2 renderer.
 *
 * This is a real GPU rendering path for colored triangle meshes. Scene Graph
 * world matrices and the selected camera's world matrix are evaluated for
 * every frame; geometry remains local to its Scene Graph node.
 *
 * GPU vertex buffers are retained by stable Scene Graph node ID and reused
 * across frames. This avoids creating and deleting a WebGL resource for every
 * draw, which is important when the scene grows beyond a single test mesh.
 */
import type { Camera3D } from "../camera/camera-3d.js";
import { cameraViewMatrix, perspectiveMatrix } from "../camera/camera-3d.js";
import type { Matrix4, SceneGraph } from "../scene/scene-graph.js";
import { evaluateSceneGraph, multiplyMatrix4 } from "../scene/scene-graph.js";

export type ColorRGBA = readonly [number, number, number, number];

export interface RenderableMesh {
  readonly nodeId: string;
  /** XYZ positions in the node's local coordinate system. */
  readonly positions: Float32Array;
  readonly color: ColorRGBA;
}

export interface RenderFrameResult {
  readonly drawCalls: number;
  readonly renderedNodeIds: readonly string[];
}

export interface Renderer3D {
  renderFrame(
    graph: SceneGraph,
    cameraNodeId: string,
    camera: Camera3D,
    meshes: readonly RenderableMesh[],
  ): RenderFrameResult;
  dispose(): void;
}

const VERTEX_SHADER = `#version 300 es
in vec3 aPosition;
uniform mat4 uMvp;
void main() {
  gl_Position = uMvp * vec4(aPosition, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  outColor = uColor;
}`;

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
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    throw new Error("WebGL could not create a shader program.");
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? "Unknown program linking error.";
    gl.deleteProgram(program);
    throw new Error(`WebGL shader program linking failed: ${message}`);
  }
  return program;
}

function validateMesh(mesh: RenderableMesh): void {
  if (typeof mesh.nodeId !== "string" || !mesh.nodeId.trim()) {
    throw new TypeError("Renderable mesh nodeId must not be empty.");
  }
  if (!(mesh.positions instanceof Float32Array) || mesh.positions.length < 9 || mesh.positions.length % 3 !== 0) {
    throw new RangeError("Mesh positions must contain at least three XYZ vertices.");
  }
  if ([...mesh.positions].some((value) => !Number.isFinite(value))) {
    throw new RangeError("Mesh positions must contain finite values.");
  }
  if (mesh.color.length !== 4 || mesh.color.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new RangeError("Mesh color must contain four finite values between 0 and 1.");
  }
}

/** Create a renderer bound to a browser WebGL2 context. No third-party package is required. */
export function createWebGL2Renderer(
  gl: WebGL2RenderingContext,
  clearColor: ColorRGBA = [0, 0, 0, 1],
): Renderer3D {
  if (clearColor.length !== 4 || clearColor.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new RangeError("Clear color must contain four finite values between 0 and 1.");
  }
  const program = createProgram(gl);
  const positionLocation = gl.getAttribLocation(program, "aPosition");
  const mvpLocation = gl.getUniformLocation(program, "uMvp");
  const colorLocation = gl.getUniformLocation(program, "uColor");
  if (positionLocation < 0 || mvpLocation === null || colorLocation === null) {
    gl.deleteProgram(program);
    throw new Error("WebGL shader program is missing a required attribute or uniform.");
  }

  const buffers = new Map<string, WebGLBuffer>();
  let disposed = false;

  return {
    renderFrame(graph, cameraNodeId, camera, meshes) {
      if (disposed) throw new Error("Renderer has been disposed.");

      // Evaluate and validate the complete frame before issuing draw calls.
      const evaluated = evaluateSceneGraph(graph);
      const cameraNode = evaluated.find((node) => node.id === cameraNodeId);
      if (!cameraNode) throw new RangeError(`Camera node not found in Scene Graph: ${cameraNodeId}`);
      const nodes = new Map(evaluated.map((node) => [node.id, node]));
      const seenNodeIds = new Set<string>();
      for (const mesh of meshes) {
        validateMesh(mesh);
        if (!nodes.has(mesh.nodeId)) {
          throw new RangeError(`Mesh references unknown Scene Graph node: ${mesh.nodeId}`);
        }
        if (seenNodeIds.has(mesh.nodeId)) {
          throw new RangeError(`Only one mesh per Scene Graph node is supported: ${mesh.nodeId}`);
        }
        seenNodeIds.add(mesh.nodeId);
      }

      const view = cameraViewMatrix(cameraNode.worldMatrix);
      const projection = perspectiveMatrix(camera.projection);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(clearColor[0], clearColor[1], clearColor[2], clearColor[3]);
      gl.clearDepth(1);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);

      const renderedNodeIds: string[] = [];
      for (const mesh of meshes) {
        const node = nodes.get(mesh.nodeId)!;
        let buffer = buffers.get(mesh.nodeId);
        if (!buffer) {
          buffer = gl.createBuffer() ?? undefined;
          if (!buffer) throw new Error(`WebGL could not allocate a vertex buffer for node ${mesh.nodeId}.`);
          buffers.set(mesh.nodeId, buffer);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(positionLocation);
        gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
        const modelViewProjection: Matrix4 = multiplyMatrix4(
          projection,
          multiplyMatrix4(view, node.worldMatrix),
        );
        gl.uniformMatrix4fv(mvpLocation, false, new Float32Array(modelViewProjection));
        gl.uniform4f(colorLocation, mesh.color[0], mesh.color[1], mesh.color[2], mesh.color[3]);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.positions.length / 3);
        renderedNodeIds.push(mesh.nodeId);
      }
      return { drawCalls: renderedNodeIds.length, renderedNodeIds };
    },
    dispose() {
      if (!disposed) {
        for (const buffer of buffers.values()) gl.deleteBuffer(buffer);
        buffers.clear();
        gl.deleteProgram(program);
        disposed = true;
      }
    },
  };
}
