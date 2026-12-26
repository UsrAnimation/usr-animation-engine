/** WebGL2 depth-texture framebuffer foundation for directional shadow passes. */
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
