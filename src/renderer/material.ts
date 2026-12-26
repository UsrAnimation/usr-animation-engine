import type { ColorRGBA } from "./webgl2-renderer.js";

export interface UnlitMaterial {
  readonly type: "unlit";
  readonly baseColor: ColorRGBA;
  readonly opacity: number;
  readonly transparent: boolean;
}

/** Provider-neutral, serializable-friendly unlit material for the first renderer tier. */
export function createUnlitMaterial(
  baseColor: ColorRGBA = [1, 1, 1, 1],
  options: { opacity?: number; transparent?: boolean } = {},
): UnlitMaterial {
  const opacity = options.opacity ?? 1;
  if (baseColor.length !== 4 || baseColor.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new RangeError("Material baseColor must contain four finite values between 0 and 1.");
  }
  if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError("Material opacity must be between 0 and 1.");
  }
  return {
    type: "unlit",
    baseColor: [baseColor[0], baseColor[1], baseColor[2], baseColor[3]],
    opacity,
    transparent: options.transparent ?? opacity < 1,
  };
}

export function validateMaterial(material: UnlitMaterial): void {
  if (!material || material.type !== "unlit") throw new TypeError("Unsupported material type.");
  createUnlitMaterial(material.baseColor, { opacity: material.opacity, transparent: material.transparent });
}
