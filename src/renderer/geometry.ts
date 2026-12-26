/** Immutable-by-contract CPU geometry data for the WebGL2 renderer. */
export interface GeometryData {
  /** Interleaved-free XYZ positions in local node space. */
  readonly positions: Float32Array;
  /** Optional triangle indices. Uint16 is sufficient for the initial engine limits. */
  readonly indices?: Uint16Array;
}

export function validateGeometry(geometry: GeometryData): void {
  if (!geometry || !(geometry.positions instanceof Float32Array) ||
      geometry.positions.length < 9 || geometry.positions.length % 3 !== 0) {
    throw new RangeError("Geometry positions must contain at least three XYZ vertices.");
  }
  if (Array.from(geometry.positions).some((value) => !Number.isFinite(value))) {
    throw new RangeError("Geometry positions must contain finite values.");
  }
  if (geometry.indices !== undefined) {
    if (!(geometry.indices instanceof Uint16Array) || geometry.indices.length < 3 ||
        geometry.indices.length % 3 !== 0) {
      throw new RangeError("Geometry indices must contain complete Uint16 triangles.");
    }
    const vertexCount = geometry.positions.length / 3;
    if (Array.from(geometry.indices).some((index) => index >= vertexCount)) {
      throw new RangeError("Geometry index references a vertex outside the position buffer.");
    }
  }
}

/** A centered unit XY plane made from two indexed triangles. */
export function createPlaneGeometry(width = 1, height = 1): GeometryData {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Plane width and height must be positive finite numbers.");
  }
  const x = width / 2, y = height / 2;
  return {
    positions: new Float32Array([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0]),
    indices: new Uint16Array([0, 1, 2, 0, 2, 3]),
  };
}

/** A centered box with per-face vertices and indexed triangles. */
export function createBoxGeometry(width = 1, height = 1, depth = 1): GeometryData {
  if ([width, height, depth].some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new RangeError("Box dimensions must be positive finite numbers.");
  }
  const x = width / 2, y = height / 2, z = depth / 2;
  const positions = new Float32Array([
    -x,-y, z,  x,-y, z,  x, y, z, -x, y, z,
     x,-y,-z, -x,-y,-z, -x, y,-z,  x, y,-z,
    -x,-y,-z, -x,-y, z, -x, y, z, -x, y,-z,
     x,-y, z,  x,-y,-z,  x, y,-z,  x, y, z,
    -x, y, z,  x, y, z,  x, y,-z, -x, y,-z,
    -x,-y,-z,  x,-y,-z,  x,-y, z, -x,-y, z,
  ]);
  const indices: number[] = [];
  for (let face = 0; face < 6; face += 1) {
    const start = face * 4;
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  return { positions, indices: new Uint16Array(indices) };
}

/** A small indexed triangle useful for diagnostics and lightweight props. */
export function createTriangleGeometry(size = 1): GeometryData {
  if (!Number.isFinite(size) || size <= 0) throw new RangeError("Triangle size must be positive.");
  const half = size / 2;
  return {
    positions: new Float32Array([-half, -half, 0, half, -half, 0, 0, half, 0]),
    indices: new Uint16Array([0, 1, 2]),
  };
}
