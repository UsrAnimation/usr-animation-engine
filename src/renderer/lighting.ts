import type { ColorRGBA } from "./webgl2-renderer.js";

export interface AmbientLight { readonly type:"ambient"; readonly color:ColorRGBA; readonly intensity:number; }
export interface DirectionalLight { readonly type:"directional"; readonly color:ColorRGBA; readonly intensity:number; /** Direction travelled by light rays in world space. */ readonly direction:readonly [number,number,number]; }
export interface SceneLighting { readonly ambient?:AmbientLight; readonly directional?:DirectionalLight; }

function validateColor(color:ColorRGBA,label:string):void {
  if(!color||color.length!==4||color.some(v=>!Number.isFinite(v)||v<0||v>1))throw new RangeError(label+" must be RGBA values between 0 and 1.");
}
export function createAmbientLight(color:ColorRGBA=[1,1,1,1],intensity=0.25):AmbientLight {
  validateColor(color,"Ambient light color");
  if(!Number.isFinite(intensity)||intensity<0||intensity>4)throw new RangeError("Ambient intensity must be between 0 and 4.");
  return {type:"ambient",color:[...color] as ColorRGBA,intensity};
}
export function createDirectionalLight(direction:readonly [number,number,number],color:ColorRGBA=[1,1,1,1],intensity=1):DirectionalLight {
  validateColor(color,"Directional light color");
  if(direction.length!==3||direction.some(v=>!Number.isFinite(v))||Math.hypot(...direction)<1e-9)throw new RangeError("Directional light requires a finite non-zero direction.");
  if(!Number.isFinite(intensity)||intensity<0||intensity>4)throw new RangeError("Directional intensity must be between 0 and 4.");
  const length=Math.hypot(...direction);
  return {type:"directional",direction:[direction[0]/length,direction[1]/length,direction[2]/length],color:[...color] as ColorRGBA,intensity};
}
export function validateLighting(lighting:SceneLighting):void {
  if(lighting.ambient)createAmbientLight(lighting.ambient.color,lighting.ambient.intensity);
  if(lighting.directional)createDirectionalLight(lighting.directional.direction,lighting.directional.color,lighting.directional.intensity);
}
