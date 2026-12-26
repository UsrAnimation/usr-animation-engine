/** WebGL2 renderer supporting indexed geometry, unlit and diffuse-lit materials. */
import type { Camera3D } from "../camera/camera-3d.js";
import { cameraViewMatrix, perspectiveMatrix } from "../camera/camera-3d.js";
import type { Matrix4, SceneGraph } from "../scene/scene-graph.js";
import { evaluateSceneGraph, multiplyMatrix4 } from "../scene/scene-graph.js";
import { computeVertexNormals, validateGeometry, type GeometryData } from "./geometry.js";
import { validateMaterial, type Material } from "./material.js";
import { validateLighting, type SceneLighting } from "./lighting.js";

export type ColorRGBA=readonly [number,number,number,number];
export interface RenderableMesh {
 readonly nodeId:string; readonly positions:Float32Array; readonly color:ColorRGBA;
 readonly indices?:Uint16Array; readonly geometry?:GeometryData; readonly material?:Material;
}
export interface RenderFrameResult {readonly drawCalls:number;readonly renderedNodeIds:readonly string[];}
export interface Renderer3D {renderFrame(graph:SceneGraph,cameraNodeId:string,camera:Camera3D,meshes:readonly RenderableMesh[],lighting?:SceneLighting):RenderFrameResult;dispose():void;}
interface GpuGeometry {readonly vertexBuffer:WebGLBuffer;readonly normalBuffer?:WebGLBuffer;readonly uvBuffer?:WebGLBuffer;readonly indexBuffer?:WebGLBuffer;readonly positions:Float32Array;readonly indices?:Uint16Array;readonly normals?:Float32Array;readonly uvs?:Float32Array;}
const VS=`#version 300 es
in vec3 aPosition; in vec3 aNormal; in vec2 aUv;
uniform mat4 uMvp; uniform mat3 uNormalMatrix;
out vec3 vNormal; out vec2 vUv;
void main(){vNormal=uNormalMatrix*aNormal;vUv=aUv;gl_Position=uMvp*vec4(aPosition,1.0);}`;
const FS=`#version 300 es
precision highp float;
in vec3 vNormal; in vec2 vUv; uniform vec4 uColor; uniform int uLightingEnabled; uniform int uTextureEnabled; uniform sampler2D uTexture;
uniform vec3 uAmbientColor; uniform vec3 uDirectionalColor; uniform vec3 uDirectionalDirection; uniform float uDiffuseStrength;
out vec4 outColor;
void main(){
 vec4 texel=uTextureEnabled==1?texture(uTexture,vUv):vec4(1.0);
 vec3 base=uColor.rgb*texel.rgb;
 if(uLightingEnabled==1){
  vec3 n=normalize(vNormal); float diffuse=max(dot(n,normalize(-uDirectionalDirection)),0.0);
  vec3 illumination=uAmbientColor+uDirectionalColor*diffuse*uDiffuseStrength;
  base*=illumination;
 }
 outColor=vec4(base,uColor.a*texel.a);
}`;
function compileShader(gl:WebGL2RenderingContext,type:number,source:string):WebGLShader {
 const shader=gl.createShader(type);if(!shader)throw new Error("WebGL could not create a shader.");
 gl.shaderSource(shader,source);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(shader)??"Unknown shader compilation error.";gl.deleteShader(shader);throw new Error("WebGL shader compilation failed: "+msg);}
 return shader;
}
function createProgram(gl:WebGL2RenderingContext):WebGLProgram {
 const vertex=compileShader(gl,gl.VERTEX_SHADER,VS),fragment=compileShader(gl,gl.FRAGMENT_SHADER,FS),program=gl.createProgram();
 if(!program){gl.deleteShader(vertex);gl.deleteShader(fragment);throw new Error("WebGL could not create a shader program.");}
 gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const msg=gl.getProgramInfoLog(program)??"Unknown program linking error.";gl.deleteProgram(program);throw new Error("WebGL shader program linking failed: "+msg);}
 return program;
}
function normalMatrix(world:Matrix4):Float32Array {
 const a=world[0]!,b=world[4]!,c=world[8]!,d=world[1]!,e=world[5]!,f=world[9]!,g=world[2]!,h=world[6]!,i=world[10]!;
 const A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,det=a*A+b*B+c*C;
 if(!Number.isFinite(det)||Math.abs(det)<1e-12)throw new RangeError("Cannot calculate normal matrix for a singular world transform.");
 const inv=1/det;
 // inverse-transpose, column-major mat3
 return new Float32Array([A*inv,(c*h-b*i)*inv,(b*f-c*e)*inv,B*inv,(a*i-c*g)*inv,(c*d-a*f)*inv,C*inv,(b*g-a*h)*inv,(a*e-b*d)*inv]);
}
const generatedNormalCache = new WeakMap<Float32Array, { readonly indices?: Uint16Array; readonly normals: Float32Array }>();
function cachedVertexNormals(positions:Float32Array,indices?:Uint16Array):Float32Array {
 const cached=generatedNormalCache.get(positions);
 if(cached&&cached.indices===indices)return cached.normals;
 const normals=computeVertexNormals(positions,indices);
 generatedNormalCache.set(positions,{...(indices?{indices}:{}),normals});
 return normals;
}
function prepare(mesh:RenderableMesh):{positions:Float32Array;indices?:Uint16Array;normals?:Float32Array;color:ColorRGBA;lit:boolean;strength:number;transparent:boolean;textureKey?:string;uvs?:Float32Array} {
 if(!mesh||typeof mesh.nodeId!=="string"||!mesh.nodeId.trim())throw new TypeError("Renderable mesh nodeId must not be empty.");
 const geometry=mesh.geometry??{positions:mesh.positions,...(mesh.indices?{indices:mesh.indices}:{})};validateGeometry(geometry);
 if(mesh.material)validateMaterial(mesh.material);
 const material=mesh.material;const color=material? [material.baseColor[0],material.baseColor[1],material.baseColor[2],material.baseColor[3]*material.opacity] as const:mesh.color;
 if(!color||color.length!==4||color.some(v=>!Number.isFinite(v)||v<0||v>1))throw new RangeError("Mesh color must contain four finite values between 0 and 1.");
 const lit=material?.type==="lit";
 const normals=lit?(geometry.normals??cachedVertexNormals(geometry.positions,geometry.indices)):undefined;
 return {positions:geometry.positions,...(geometry.indices?{indices:geometry.indices}:{}),...(normals?{normals}:{}),...(material?.type==="lit"&&material.textureKey&&geometry.uvs?{textureKey:material.textureKey,uvs:geometry.uvs}:{}),color,lit,strength:lit?material.diffuseStrength:1,transparent:material?.transparent??false};
}
export function createWebGL2Renderer(gl:WebGL2RenderingContext,clearColor:ColorRGBA=[0,0,0,1],textures:ReadonlyMap<string,WebGLTexture>=new Map()):Renderer3D {
 if(clearColor.length!==4||clearColor.some(v=>!Number.isFinite(v)||v<0||v>1))throw new RangeError("Clear color must contain four finite values between 0 and 1.");
 const program=createProgram(gl),positionLoc=gl.getAttribLocation(program,"aPosition"),normalLoc=gl.getAttribLocation(program,"aNormal"),uvLoc=gl.getAttribLocation(program,"aUv");
 const uniform=(name:string)=>gl.getUniformLocation(program,name);
 const mvpLoc=uniform("uMvp"),normalMatrixLoc=uniform("uNormalMatrix"),colorLoc=uniform("uColor"),lightingLoc=uniform("uLightingEnabled"),ambientLoc=uniform("uAmbientColor"),directionalLoc=uniform("uDirectionalColor"),directionLoc=uniform("uDirectionalDirection"),strengthLoc=uniform("uDiffuseStrength"),textureEnabledLoc=uniform("uTextureEnabled"),textureLoc=uniform("uTexture");
 if(positionLoc<0||normalLoc<0||mvpLoc===null||normalMatrixLoc===null||colorLoc===null||lightingLoc===null||ambientLoc===null||directionalLoc===null||directionLoc===null||strengthLoc===null||textureEnabledLoc===null||textureLoc===null){gl.deleteProgram(program);throw new Error("WebGL shader program is missing a required attribute or uniform.");}
 const resources=new Map<string,GpuGeometry>();let disposed=false;
 function release(r:GpuGeometry){gl.deleteBuffer(r.vertexBuffer);if(r.normalBuffer)gl.deleteBuffer(r.normalBuffer);if(r.uvBuffer)gl.deleteBuffer(r.uvBuffer);if(r.indexBuffer)gl.deleteBuffer(r.indexBuffer);}
 return {
 renderFrame(graph,cameraNodeId,camera,meshes,lighting={}){
  if(disposed)throw new Error("Renderer has been disposed.");validateLighting(lighting);
  const evaluated=evaluateSceneGraph(graph),cameraNode=evaluated.find(n=>n.id===cameraNodeId);if(!cameraNode)throw new RangeError("Camera node not found in Scene Graph: "+cameraNodeId);
  const nodes=new Map(evaluated.map(n=>[n.id,n])),seen=new Set<string>();
  const prepared=meshes.map(mesh=>{const p=prepare(mesh);if(!nodes.has(mesh.nodeId))throw new RangeError("Mesh references unknown Scene Graph node: "+mesh.nodeId);if(seen.has(mesh.nodeId))throw new RangeError("Only one mesh per Scene Graph node is supported: "+mesh.nodeId);seen.add(mesh.nodeId);if(p.lit&&!p.normals)throw new RangeError("Lit mesh requires vertex normals.");if(p.textureKey&&(!p.uvs||!textures.has(p.textureKey)))throw new RangeError("Textured material requires UV coordinates and a registered texture: "+p.textureKey);return {mesh,...p};});
  const view=cameraViewMatrix(cameraNode.worldMatrix),projection=perspectiveMatrix(camera.projection);
  const ambient=lighting.ambient,dir=lighting.directional;
  const ambientColor:[number,number,number]=ambient?[ambient.color[0]*ambient.intensity,ambient.color[1]*ambient.intensity,ambient.color[2]*ambient.intensity]:[0.2,0.2,0.2];
  const dirColor:[number,number,number]=dir?[dir.color[0]*dir.intensity,dir.color[1]*dir.intensity,dir.color[2]*dir.intensity]:[0,0,0];
  const dirDirection:[number,number,number]=dir?[...dir.direction]:[0,-1,0];
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(...clearColor);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  const rendered:string[]=[];
  for(const item of prepared){
   let r=resources.get(item.mesh.nodeId);
   if(!r||r.positions!==item.positions||r.indices!==item.indices||r.normals!==item.normals||r.uvs!==item.uvs){
    if(r)release(r);
    const vb=gl.createBuffer();if(!vb)throw new Error("WebGL could not allocate vertex buffer for "+item.mesh.nodeId);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,item.positions,gl.STATIC_DRAW);
    let nb:WebGLBuffer|undefined,ub:WebGLBuffer|undefined,ib:WebGLBuffer|undefined;
    if(item.normals){nb=gl.createBuffer()??undefined;if(!nb){gl.deleteBuffer(vb);throw new Error("WebGL could not allocate normal buffer.");}gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,item.normals,gl.STATIC_DRAW);}
    if(item.uvs){ub=gl.createBuffer()??undefined;if(!ub){gl.deleteBuffer(vb);if(nb)gl.deleteBuffer(nb);throw new Error("WebGL could not allocate UV buffer.");}gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,item.uvs,gl.STATIC_DRAW);}
    if(item.indices){ib=gl.createBuffer()??undefined;if(!ib){gl.deleteBuffer(vb);if(nb)gl.deleteBuffer(nb);if(ub)gl.deleteBuffer(ub);throw new Error("WebGL could not allocate index buffer.");}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,item.indices,gl.STATIC_DRAW);}
    r={vertexBuffer:vb,...(nb?{normalBuffer:nb}:{}),...(ub?{uvBuffer:ub}:{}),...(ib?{indexBuffer:ib}:{}),positions:item.positions,...(item.indices?{indices:item.indices}:{}),...(item.normals?{normals:item.normals}:{}),...(item.uvs?{uvs:item.uvs}:{})};resources.set(item.mesh.nodeId,r);
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,r.vertexBuffer);gl.enableVertexAttribArray(positionLoc);gl.vertexAttribPointer(positionLoc,3,gl.FLOAT,false,0,0);
   if(r.normalBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,r.normalBuffer);gl.enableVertexAttribArray(normalLoc);gl.vertexAttribPointer(normalLoc,3,gl.FLOAT,false,0,0);}else gl.disableVertexAttribArray(normalLoc);
   if(r.uvBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,r.uvBuffer);gl.enableVertexAttribArray(uvLoc);gl.vertexAttribPointer(uvLoc,2,gl.FLOAT,false,0,0);}else gl.disableVertexAttribArray(uvLoc);
   if(r.indexBuffer)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indexBuffer);
   const world=nodes.get(item.mesh.nodeId)!.worldMatrix,mvp:Matrix4=multiplyMatrix4(projection,multiplyMatrix4(view,world));
   gl.uniformMatrix4fv(mvpLoc,false,new Float32Array(mvp));gl.uniformMatrix3fv(normalMatrixLoc,false,normalMatrix(world));
   gl.uniform4f(colorLoc,...item.color);gl.uniform1i(lightingLoc,item.lit?1:0);gl.uniform3f(ambientLoc,...ambientColor);gl.uniform3f(directionalLoc,...dirColor);gl.uniform3f(directionLoc,...dirDirection);gl.uniform1f(strengthLoc,item.strength);gl.uniform1i(textureEnabledLoc,item.textureKey?1:0);if(item.textureKey){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,textures.get(item.textureKey)!);gl.uniform1i(textureLoc,0);}
   if(item.transparent){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}else gl.disable(gl.BLEND);
   if(r.indexBuffer&&item.indices)gl.drawElements(gl.TRIANGLES,item.indices.length,gl.UNSIGNED_SHORT,0);else gl.drawArrays(gl.TRIANGLES,0,item.positions.length/3);
   rendered.push(item.mesh.nodeId);
  }
  return {drawCalls:rendered.length,renderedNodeIds:rendered};
 },
 dispose(){if(!disposed){for(const r of resources.values())release(r);resources.clear();gl.deleteProgram(program);disposed=true;}}
 };
}
