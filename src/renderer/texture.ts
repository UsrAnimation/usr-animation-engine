/** Validated CPU texture data and reusable WebGL2 texture resource store. */
export interface TextureData {
  readonly width:number;
  readonly height:number;
  readonly pixels:Uint8Array;
  readonly key:string;
}
export function createTextureData(key:string,width:number,height:number,pixels:Uint8Array):TextureData {
  if(!key.trim()) throw new TypeError("Texture key must not be empty.");
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1) throw new RangeError("Texture dimensions must be positive integers.");
  if(!(pixels instanceof Uint8Array)||pixels.length!==width*height*4) throw new RangeError("Texture pixels must contain width * height * 4 RGBA bytes.");
  return {key,width,height,pixels:new Uint8Array(pixels)};
}
export function validateTextureData(data:TextureData):void {
  if(!data||typeof data.key!=="string"||!data.key.trim()) throw new TypeError("Texture key must not be empty.");
  if(!Number.isInteger(data.width)||!Number.isInteger(data.height)||data.width<1||data.height<1) throw new RangeError("Texture dimensions must be positive integers.");
  if(!(data.pixels instanceof Uint8Array)||data.pixels.length!==data.width*data.height*4) throw new RangeError("Texture pixel buffer has an invalid RGBA byte length.");
}
export interface TextureStore { get(data:TextureData):WebGLTexture; delete(key:string):void; dispose():void; readonly size:number; }
/** Uploads immutable RGBA8 data once per key and releases all owned GPU textures on disposal. */
export function createTextureStore(gl:WebGL2RenderingContext):TextureStore {
  const entries=new Map<string,{signature:string;texture:WebGLTexture}>();
  let disposed=false;
  return {
    get size(){return entries.size;},
    get(data){
      if(disposed) throw new Error("Texture store has been disposed.");
      validateTextureData(data);
      const signature=data.width+"x"+data.height+":"+data.pixels.length+":"+Array.from(data.pixels).join(",");
      const cached=entries.get(data.key);
      if(cached){if(cached.signature!==signature) throw new Error("Texture key is already registered with different pixel data: "+data.key);return cached.texture;}
      const texture=gl.createTexture();
      if(!texture) throw new Error("WebGL could not allocate texture: "+data.key);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,data.width,data.height,0,gl.RGBA,gl.UNSIGNED_BYTE,data.pixels);
      entries.set(data.key,{signature,texture});
      return texture;
    },
    delete(key){const entry=entries.get(key);if(entry){gl.deleteTexture(entry.texture);entries.delete(key);}},
    dispose(){if(!disposed){for(const entry of entries.values())gl.deleteTexture(entry.texture);entries.clear();disposed=true;}}
  };
}
