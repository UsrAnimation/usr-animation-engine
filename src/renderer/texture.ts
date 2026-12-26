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
export interface ImageTextureSource { readonly width:number; readonly height:number; }
export interface TextureStore { get(data:TextureData):WebGLTexture; getImage(key:string,image:TexImageSource & ImageTextureSource):WebGLTexture; delete(key:string):void; dispose():void; readonly size:number; }
export interface TextureAtlasRegion { readonly u:number; readonly v:number; readonly width:number; readonly height:number; }
export function createTextureAtlasRegion(x:number,y:number,width:number,height:number,atlasWidth:number,atlasHeight:number):TextureAtlasRegion {
  const values=[x,y,width,height,atlasWidth,atlasHeight];
  if(values.some(v=>!Number.isFinite(v))||x<0||y<0||width<=0||height<=0||atlasWidth<=0||atlasHeight<=0||x+width>atlasWidth||y+height>atlasHeight) throw new RangeError("Texture atlas region must fit inside positive atlas dimensions.");
  return {u:x/atlasWidth,v:y/atlasHeight,width:width/atlasWidth,height:height/atlasHeight};
}
export function mapAtlasUV(uv:readonly [number,number],region:TextureAtlasRegion):readonly [number,number] {
  if(uv.length!==2||uv.some(v=>!Number.isFinite(v)||v<0||v>1)) throw new RangeError("Local UV coordinates must be in the 0..1 range.");
  return [region.u+uv[0]*region.width,region.v+uv[1]*region.height];
}
/** Loads an image URL with browser Image.decode before uploading it to the shared store. */
export async function loadImageTexture(url:string,key:string,store:TextureStore):Promise<WebGLTexture> {
  if(typeof Image==="undefined") throw new Error("Image texture loading requires a browser Image implementation.");
  if(!url.trim()||!key.trim()) throw new TypeError("Image URL and texture key must not be empty.");
  const image=new Image();image.crossOrigin="anonymous";image.src=url;
  if(typeof image.decode==="function") await image.decode();
  else await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("Failed to load image texture: "+url));});
  if(!image.naturalWidth||!image.naturalHeight) throw new Error("Loaded image has no drawable pixels: "+url);
  return store.getImage(key,image);
}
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
    getImage(key,image){
      if(disposed) throw new Error("Texture store has been disposed.");
      if(!key.trim()||!image||!Number.isInteger(image.width)||!Number.isInteger(image.height)||image.width<1||image.height<1) throw new RangeError("Image texture requires a key and positive dimensions.");
      const signature="image:"+image.width+"x"+image.height+":"+String(image);
      const cached=entries.get(key);if(cached){if(cached.signature!==signature)throw new Error("Texture key is already registered with different image data: "+key);return cached.texture;}
      const texture=gl.createTexture();if(!texture)throw new Error("WebGL could not allocate image texture: "+key);
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      entries.set(key,{signature,texture});return texture;
    },
    delete(key){const entry=entries.get(key);if(entry){gl.deleteTexture(entry.texture);entries.delete(key);}},
    dispose(){if(!disposed){for(const entry of entries.values())gl.deleteTexture(entry.texture);entries.clear();disposed=true;}}
  };
}
