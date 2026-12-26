/** WebGL2 depth-texture framebuffer for directional shadow passes. */
export interface ShadowMap { readonly framebuffer:WebGLFramebuffer; readonly depthTexture:WebGLTexture; readonly width:number; readonly height:number; dispose():void; }
export function createShadowMap(gl:WebGL2RenderingContext,width=1024,height=1024):ShadowMap {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1) throw new RangeError("Shadow map dimensions must be positive integers.");
  const texture=gl.createTexture();if(!texture)throw new Error("WebGL could not allocate shadow depth texture.");
  const framebuffer=gl.createFramebuffer();if(!framebuffer){gl.deleteTexture(texture);throw new Error("WebGL could not allocate shadow framebuffer.");}
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,width,height,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const status=gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  if(status!==gl.FRAMEBUFFER_COMPLETE){gl.deleteFramebuffer(framebuffer);gl.deleteTexture(texture);throw new Error("Shadow framebuffer is incomplete: "+status);}
  let disposed=false;
  return {framebuffer,depthTexture:texture,width,height,dispose(){if(!disposed){gl.deleteFramebuffer(framebuffer);gl.deleteTexture(texture);disposed=true;}}};
}

import type { Matrix4 } from "../scene/scene-graph.js";
import { lookAtViewMatrix } from "../camera/camera-3d.js";
import type { Vector3 } from "../math/vector3.js";
export interface ShadowCaster { readonly positions:Float32Array; readonly indices?:Uint16Array; readonly worldMatrix:Matrix4; }
export interface ShadowPassResult { readonly drawCalls:number; }
export function directionalLightViewProjection(direction:Vector3,target:Vector3,extent=10,near=0.1,far=100):Matrix4 {
  if(!Number.isFinite(extent)||extent<=0||!Number.isFinite(near)||near<=0||!Number.isFinite(far)||far<=near) throw new RangeError("Shadow camera bounds are invalid.");
  const length=Math.hypot(direction.x,direction.y,direction.z);if(length<1e-9)throw new RangeError("Shadow direction must be non-zero.");
  const d={x:direction.x/length,y:direction.y/length,z:direction.z/length};
  const eye={x:target.x-d.x*extent*2,y:target.y-d.y*extent*2,z:target.z-d.z*extent*2};
  const view=lookAtViewMatrix(eye,target,Math.abs(d.y)>0.98?{x:0,y:0,z:1}:{x:0,y:1,z:0});
  const f=1/extent,nf=1/(near-far);
  const projection:Matrix4=[f,0,0,0,0,f,0,0,0,0,2*nf,0,0,0,(far+near)*nf,1];
  const out=new Array<number>(16).fill(0);
  for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)out[col*4+row]=out[col*4+row]!+projection[k*4+row]!*view[col*4+k]!;
  return out;
}
/** Executes a real depth-only draw pass for Scene Graph world-space caster meshes. */
export function renderShadowDepthPass(gl:WebGL2RenderingContext,map:ShadowMap,casters:readonly ShadowCaster[],lightViewProjection:Matrix4):ShadowPassResult {
  if(lightViewProjection.length!==16||lightViewProjection.some(v=>!Number.isFinite(v)))throw new RangeError("Light view-projection must be a finite 4x4 matrix.");
  const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER);if(!vs||!fs)throw new Error("Unable to allocate shadow shaders.");
  gl.shaderSource(vs,"#version 300 es\nin vec3 aPosition;uniform mat4 uMvp;void main(){gl_Position=uMvp*vec4(aPosition,1.0);}");
  gl.shaderSource(fs,"#version 300 es\nprecision highp float;void main(){}");
  gl.compileShader(vs);gl.compileShader(fs);
  if(!gl.getShaderParameter(vs,gl.COMPILE_STATUS)||!gl.getShaderParameter(fs,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(vs)+" "+gl.getShaderInfoLog(fs);gl.deleteShader(vs);gl.deleteShader(fs);throw new Error("Shadow shader compilation failed: "+msg);}
  const program=gl.createProgram();if(!program){gl.deleteShader(vs);gl.deleteShader(fs);throw new Error("Unable to allocate shadow program.");}
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const msg=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw new Error("Shadow program link failed: "+msg);}
  const loc=gl.getUniformLocation(program,"uMvp"),attrib=gl.getAttribLocation(program,"aPosition");if(loc===null||attrib<0){gl.deleteProgram(program);throw new Error("Shadow shader interface is incomplete.");}
  const buffers:WebGLBuffer[]=[];let draws=0;
  try {
    gl.bindFramebuffer(gl.FRAMEBUFFER,map.framebuffer);gl.viewport(0,0,map.width,map.height);gl.colorMask(false,false,false,false);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
    for(const caster of casters){
      if(caster.worldMatrix.length!==16||caster.positions.length<9)throw new RangeError("Invalid shadow caster geometry or transform.");
      const buffer=gl.createBuffer();if(!buffer)throw new Error("Unable to allocate shadow vertex buffer.");buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,caster.positions,gl.STATIC_DRAW);gl.enableVertexAttribArray(attrib);gl.vertexAttribPointer(attrib,3,gl.FLOAT,false,0,0);
      const mvp=new Array<number>(16).fill(0);for(let col=0;col<4;col++)for(let row=0;row<4;row++)for(let k=0;k<4;k++)mvp[col*4+row]=mvp[col*4+row]!+lightViewProjection[k*4+row]!*caster.worldMatrix[col*4+k]!;
      gl.uniformMatrix4fv(loc,false,new Float32Array(mvp));
      if(caster.indices){const index=gl.createBuffer();if(!index)throw new Error("Unable to allocate shadow index buffer.");buffers.push(index);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,caster.indices,gl.STATIC_DRAW);gl.drawElements(gl.TRIANGLES,caster.indices.length,gl.UNSIGNED_SHORT,0);}
      else gl.drawArrays(gl.TRIANGLES,0,caster.positions.length/3);
      draws++;
    }
  } finally {
    gl.colorMask(true,true,true,true);gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program);
  }
  return {drawCalls:draws};
}
