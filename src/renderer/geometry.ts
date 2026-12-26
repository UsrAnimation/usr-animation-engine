/** Immutable-by-contract CPU geometry data for the WebGL2 renderer. */
export interface GeometryData {
  readonly positions: Float32Array;
  readonly indices?: Uint16Array;
  /** Optional per-vertex normals. Geometry builders can generate these. */
  readonly normals?: Float32Array;
  /** Optional per-vertex UV coordinates in the 0..1 range. */
  readonly uvs?: Float32Array;
}

export function validateGeometry(geometry: GeometryData): void {
  if (!geometry || !(geometry.positions instanceof Float32Array) || geometry.positions.length < 9 || geometry.positions.length % 3 !== 0) {
    throw new RangeError("Geometry positions must contain at least three XYZ vertices.");
  }
  if (Array.from(geometry.positions).some((value) => !Number.isFinite(value))) throw new RangeError("Geometry positions must contain finite values.");
  if (geometry.normals !== undefined && (!(geometry.normals instanceof Float32Array) || geometry.normals.length !== geometry.positions.length ||
      Array.from(geometry.normals).some((value) => !Number.isFinite(value)))) {
    throw new RangeError("Geometry normals must be finite XYZ values matching the position buffer.");
  }
  if (geometry.uvs !== undefined && (!(geometry.uvs instanceof Float32Array) || geometry.uvs.length !== (geometry.positions.length / 3) * 2 || Array.from(geometry.uvs).some(v => !Number.isFinite(v) || v < 0 || v > 1))) throw new RangeError("Geometry UVs must contain two finite 0..1 values per vertex.");
  if (geometry.indices !== undefined) {
    if (!(geometry.indices instanceof Uint16Array) || geometry.indices.length < 3 || geometry.indices.length % 3 !== 0) throw new RangeError("Geometry indices must contain complete Uint16 triangles.");
    const vertexCount = geometry.positions.length / 3;
    if (Array.from(geometry.indices).some((index) => index >= vertexCount)) throw new RangeError("Geometry index references a vertex outside the position buffer.");
  }
}

/** Accumulate face normals per vertex and normalize; duplicated face vertices retain flat shading. */
export function computeVertexNormals(positions: Float32Array, indices?: Uint16Array): Float32Array {
  if (!(positions instanceof Float32Array) || positions.length < 9 || positions.length % 3 !== 0) throw new RangeError("Normal generation requires at least three XYZ vertices.");
  const count = positions.length / 3;
  const order = indices ? Array.from(indices) : Array.from({ length: count }, (_, i) => i);
  if (order.length < 3 || order.length % 3 !== 0 || order.some(i => i < 0 || i >= count)) throw new RangeError("Normal generation requires valid triangle indices.");
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < order.length; i += 3) {
    const ia=order[i]!, ib=order[i+1]!, ic=order[i+2]!;
    const a=ia*3,b=ib*3,c=ic*3;
    const abx=positions[b]!-positions[a]!, aby=positions[b+1]!-positions[a+1]!, abz=positions[b+2]!-positions[a+2]!;
    const acx=positions[c]!-positions[a]!, acy=positions[c+1]!-positions[a+1]!, acz=positions[c+2]!-positions[a+2]!;
    const nx=aby*acz-abz*acy, ny=abz*acx-abx*acz, nz=abx*acy-aby*acx;
    for (const v of [a,b,c]) {
      normals[v]=normals[v]!+nx; normals[v+1]=normals[v+1]!+ny; normals[v+2]=normals[v+2]!+nz;
    }
  }
  for (let i=0;i<normals.length;i+=3) {
    const nx=normals[i]!,ny=normals[i+1]!,nz=normals[i+2]!,length=Math.hypot(nx,ny,nz);
    if(length<1e-12)throw new RangeError("Cannot generate a normal for a degenerate vertex.");
    normals[i]=nx/length;normals[i+1]=ny/length;normals[i+2]=nz/length;
  }
  return normals;
}

export function createPlaneGeometry(width = 1, height = 1): GeometryData {
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) throw new RangeError("Plane width and height must be positive finite numbers.");
  const x = width / 2, y = height / 2;
  const positions = new Float32Array([-x,-y,0, x,-y,0, x,y,0, -x,y,0]);
  const indices = new Uint16Array([0,1,2, 0,2,3]);
  return { positions, indices, normals: computeVertexNormals(positions, indices), uvs:new Float32Array([0,0,1,0,1,1,0,1]) };
}

export function createBoxGeometry(width = 1, height = 1, depth = 1): GeometryData {
  if ([width,height,depth].some(v => !Number.isFinite(v) || v <= 0)) throw new RangeError("Box dimensions must be positive finite numbers.");
  const x=width/2, y=height/2, z=depth/2;
  const positions = new Float32Array([
    -x,-y,z, x,-y,z, x,y,z, -x,y,z,
    x,-y,-z, -x,-y,-z, -x,y,-z, x,y,-z,
    -x,-y,-z, -x,-y,z, -x,y,z, -x,y,-z,
    x,-y,z, x,-y,-z, x,y,-z, x,y,z,
    -x,y,z, x,y,z, x,y,-z, -x,y,-z,
    -x,-y,-z, x,-y,-z, x,-y,z, -x,-y,z,
  ]);
  const values:number[]=[];
  for(let face=0;face<6;face++){const s=face*4;values.push(s,s+1,s+2,s,s+2,s+3);}
  const indices=new Uint16Array(values);
  return {positions,indices,normals:computeVertexNormals(positions,indices),uvs:new Float32Array(Array.from({length:6},()=>[0,0,1,0,1,1,0,1]).flat())};
}

export function createTriangleGeometry(size = 1): GeometryData {
  if (!Number.isFinite(size) || size <= 0) throw new RangeError("Triangle size must be positive.");
  const h=size/2, positions=new Float32Array([-h,-h,0,h,-h,0,0,h,0]), indices=new Uint16Array([0,1,2]);
  return {positions,indices,normals:computeVertexNormals(positions,indices),uvs:new Float32Array([0,0,1,0,0.5,1])};
}
