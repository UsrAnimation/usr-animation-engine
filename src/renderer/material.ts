import type { ColorRGBA } from "./webgl2-renderer.js";

export interface UnlitMaterial {
  readonly type: "unlit";
  readonly baseColor: ColorRGBA;
  readonly opacity: number;
  readonly transparent: boolean;
  /** Optional key resolved by the renderer texture store. */
  readonly textureKey?: string;
}
export interface LitMaterial {
  readonly type: "lit";
  readonly baseColor: ColorRGBA;
  readonly opacity: number;
  readonly transparent: boolean;
  /** Scales the diffuse response; 1 is the neutral default. */
  readonly diffuseStrength: number;
  /** Optional key resolved by the renderer's texture store. */
  readonly textureKey?: string;
}
export type Material = UnlitMaterial | LitMaterial;

function validateColor(color: ColorRGBA): void {
  if (!color || color.length !== 4 || color.some(v => !Number.isFinite(v) || v < 0 || v > 1)) throw new RangeError("Material baseColor must contain four finite values between 0 and 1.");
}
export function createUnlitMaterial(baseColor: ColorRGBA = [1,1,1,1], options:{opacity?:number;transparent?:boolean;textureKey?:string}={}):UnlitMaterial {
  const opacity=options.opacity??1; validateColor(baseColor);
  if(!Number.isFinite(opacity)||opacity<0||opacity>1)throw new RangeError("Material opacity must be between 0 and 1.");
  if(options.textureKey!==undefined&&!options.textureKey.trim())throw new TypeError("Texture key must not be empty.");
  return {type:"unlit",baseColor:[...baseColor] as ColorRGBA,opacity,transparent:options.transparent??opacity<1,...(options.textureKey?{textureKey:options.textureKey}:{})};
}
export function createLitMaterial(baseColor:ColorRGBA=[1,1,1,1],options:{opacity?:number;transparent?:boolean;diffuseStrength?:number;textureKey?:string}={}):LitMaterial {
  const opacity=options.opacity??1,diffuseStrength=options.diffuseStrength??1;validateColor(baseColor);
  if(!Number.isFinite(opacity)||opacity<0||opacity>1)throw new RangeError("Material opacity must be between 0 and 1.");
  if(!Number.isFinite(diffuseStrength)||diffuseStrength<0||diffuseStrength>4)throw new RangeError("Material diffuseStrength must be between 0 and 4.");
  if(options.textureKey!==undefined&&!options.textureKey.trim())throw new TypeError("Texture key must not be empty.");
  return {type:"lit",baseColor:[...baseColor] as ColorRGBA,opacity,transparent:options.transparent??opacity<1,diffuseStrength,...(options.textureKey?{textureKey:options.textureKey}:{})};
}
export function validateMaterial(material:Material):void {
  if(!material||(material.type!=="unlit"&&material.type!=="lit"))throw new TypeError("Unsupported material type.");
  if(material.type==="lit")createLitMaterial(material.baseColor,{opacity:material.opacity,transparent:material.transparent,diffuseStrength:material.diffuseStrength,...(material.textureKey?{textureKey:material.textureKey}:{})});
  else createUnlitMaterial(material.baseColor,{opacity:material.opacity,transparent:material.transparent,...(material.textureKey?{textureKey:material.textureKey}:{})});
}
