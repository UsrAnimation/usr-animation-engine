import test from "node:test";
import assert from "node:assert/strict";
import { createTextureData, createTextureStore, validateTextureData } from "../dist/renderer/texture.js";
import { createShadowMap } from "../dist/renderer/shadow-map.js";
import { createPlaneGeometry, createBoxGeometry, validateGeometry } from "../dist/renderer/geometry.js";
import { createLitMaterial, createUnlitMaterial, validateMaterial } from "../dist/renderer/material.js";
import { createTextureAtlasRegion, mapAtlasUV } from "../dist/renderer/texture.js";
import { directionalLightViewProjection } from "../dist/renderer/shadow-map.js";

function textureGL(overrides={}) {
  const calls={created:0,deleted:0,uploads:0,framebuffers:0};
  const gl={
    TEXTURE_2D:1,TEXTURE_MIN_FILTER:2,TEXTURE_MAG_FILTER:3,TEXTURE_WRAP_S:4,TEXTURE_WRAP_T:5,
    NEAREST:6,CLAMP_TO_EDGE:7,UNPACK_ALIGNMENT:8,RGBA8:9,RGBA:10,UNSIGNED_BYTE:11,
    DEPTH_COMPONENT24:12,DEPTH_COMPONENT:13,UNSIGNED_INT:14,FRAMEBUFFER:15,DEPTH_ATTACHMENT:16,
    NONE:0,FRAMEBUFFER_COMPLETE:17,
    createTexture(){calls.created++;return {id:calls.created};},deleteTexture(){calls.deleted++;},
    bindTexture(){},pixelStorei(){},texParameteri(){},texImage2D(){calls.uploads++;},
    createFramebuffer(){calls.framebuffers++;return {id:calls.framebuffers};},deleteFramebuffer(){},
    bindFramebuffer(){},framebufferTexture2D(){},drawBuffers(){},readBuffer(){},checkFramebufferStatus(){return 17;},
    ...overrides
  };
  return {gl,calls};
}

test("texture data validates RGBA dimensions and copies source bytes",()=>{
  const source=new Uint8Array([255,0,0,255]);
  const data=createTextureData("red",1,1,source);
  source[0]=0;
  assert.equal(data.pixels[0],255);
  validateTextureData(data);
  assert.throws(()=>createTextureData("bad",2,2,new Uint8Array(4)),/RGBA bytes/);
  assert.throws(()=>createTextureData("",1,1,new Uint8Array(4)),/key/);
});

test("texture store reuses GPU texture by key and disposes owned resources",()=>{
  const {gl,calls}=textureGL(),store=createTextureStore(gl);
  const data=createTextureData("pixel",1,1,new Uint8Array([255,255,255,255]));
  const first=store.get(data),second=store.get(data);
  assert.equal(first,second);
  assert.equal(store.size,1);
  assert.equal(calls.created,1);
  assert.equal(calls.uploads,1);
  assert.throws(()=>store.get(createTextureData("pixel",1,1,new Uint8Array([0,0,0,255]))),/different pixel data/);
  store.delete("pixel");
  assert.equal(calls.deleted,1);
  store.dispose();
  assert.throws(()=>store.get(data),/disposed/);
});

test("shadow map allocates a complete depth framebuffer and releases it",()=>{
  const {gl,calls}=textureGL(),map=createShadowMap(gl,256,128);
  assert.equal(map.width,256);
  assert.equal(map.height,128);
  assert.equal(calls.uploads,1);
  map.dispose();
  assert.equal(calls.deleted,1);
  assert.throws(()=>createShadowMap(gl,0,128),/positive integers/);
});

test("shadow map rejects incomplete framebuffers without leaking depth textures",()=>{
  const {gl,calls}=textureGL({checkFramebufferStatus:()=>99});
  assert.throws(()=>createShadowMap(gl,64,64),/incomplete/);
  assert.equal(calls.deleted,1);
});

test("primitive geometry supplies validated UV coordinates and lit material keeps texture key",()=>{
  for(const geometry of [createPlaneGeometry(),createBoxGeometry()]) {
    validateGeometry(geometry);
    assert.equal(geometry.uvs.length,(geometry.positions.length/3)*2);
    assert.ok(Array.from(geometry.uvs).every(value=>value>=0&&value<=1));
  }
  const material=createLitMaterial([1,1,1,1],{textureKey:"atlas"});
  validateMaterial(material);
  assert.equal(material.textureKey,"atlas");
  assert.throws(()=>createLitMaterial([1,1,1,1],{textureKey:"  "}),/Texture key/);
  const unlit=createUnlitMaterial([1,1,1,1],{textureKey:"sprite-atlas"});
  validateMaterial(unlit);
  assert.equal(unlit.textureKey,"sprite-atlas");
  assert.throws(()=>validateGeometry({positions:new Float32Array([0,0,0,1,0,0,0,1,0]),uvs:new Float32Array([0,0,1,0])}),/UVs/);
});

test("texture atlas regions map local UV coordinates into atlas space",()=>{
  const region=createTextureAtlasRegion(16,8,32,16,64,32);
  assert.deepEqual(mapAtlasUV([0,0],region),[0.25,0.25]);
  assert.deepEqual(mapAtlasUV([1,1],region),[0.75,0.75]);
  assert.throws(()=>createTextureAtlasRegion(60,0,8,8,64,64),/fit inside/);
  assert.throws(()=>mapAtlasUV([2,0],region),/0..1/);
});

test("directional shadow camera returns a finite light-space matrix",()=>{
  const matrix=directionalLightViewProjection({x:0,y:-1,z:-1},{x:0,y:0,z:0},5,0.1,50);
  assert.equal(matrix.length,16);
  assert.ok(matrix.every(Number.isFinite));
  assert.throws(()=>directionalLightViewProjection({x:0,y:0,z:0},{x:0,y:0,z:0}),/non-zero/);
});
