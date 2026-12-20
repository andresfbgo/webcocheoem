// WCO-407/411/412/430 · Parseo determinista del GLB (sin decodificar Draco:
// los conteos salen de accessors; dimensiones WebP de la cabecera RIFF).
import { createHash } from "node:crypto";
export const SHADOW_CASTER_NODES = ["se87_body","se87_hood","se87_door_FL","se87_door_FR","se87_door_RL","se87_door_RR",
 "se87_bumper_F_a","se87_bumper_R_a","se87_fender_L","se87_fender_R","se87_tailgate","wheel_FL","wheel_FR","wheel_RL","wheel_RR"];
export const INTERACTIVE_NODES = ["se87_hood"];
export function webpDimensions(buf){
  if(buf.length<30 || buf.toString("ascii",0,4)!=="RIFF" || buf.toString("ascii",8,12)!=="WEBP") return null;
  const kind=buf.toString("ascii",12,16);
  if(kind==="VP8X") return {width:1+buf.readUIntLE(24,3),height:1+buf.readUIntLE(27,3),format:"VP8X"};
  if(kind==="VP8 ") return {width:buf.readUInt16LE(26)&0x3fff,height:buf.readUInt16LE(28)&0x3fff,format:"VP8"};
  if(kind==="VP8L"){ const b0=buf[21],b1=buf[22],b2=buf[23],b3=buf[24];
    return {width:1+(((b1&0x3f)<<8)|b0),height:1+(((b3&0x0f)<<10)|(b2<<2)|((b1&0xc0)>>6)),format:"VP8L"}; }
  return null;
}
export function parseGlb(buffer){
  if(buffer.toString("ascii",0,4)!=="glTF") throw new Error("No es GLB");
  const jsonLen=buffer.readUInt32LE(12);
  const gltf=JSON.parse(buffer.toString("utf8",20,20+jsonLen));
  let binOffset=20+jsonLen;
  if(binOffset<buffer.length) binOffset+=8; // cabecera chunk BIN
  const prims=(gltf.meshes||[]).flatMap((m)=>m.primitives||[]);
  let triangles=0;
  for(const p of prims){ const acc=gltf.accessors[p.indices ?? p.attributes?.POSITION];
    if(acc) triangles+=Math.floor(acc.count/3); }
  const materialByTexture={};
  (gltf.materials||[]).forEach((m)=>{ const t=m.pbrMetallicRoughness?.baseColorTexture?.index;
    if(t!==undefined) materialByTexture[t]=m.name||null; });
  const textures=(gltf.images||[]).map((image,i)=>{
    const view=gltf.bufferViews[image.bufferView];
    const start=binOffset+(view.byteOffset||0);
    const dims=webpDimensions(buffer.subarray(start,start+view.byteLength));
    const width=dims?.width??null, height=dims?.height??null;
    // VRAM estimada RGBA8 + mipmaps (x4/3), sin compresión GPU: estimación, no medición.
    const vramBytesEstimate=width&&height?Math.round(width*height*4*4/3):null;
    return {index:i,material:materialByTexture[i]??null,mimeType:image.mimeType||null,
      bytes:view.byteLength,width,height,format:dims?.format??null,vramBytesEstimate};
  });
  const nodeNames=(gltf.nodes||[]).map((n)=>n.name||null);
  const shadowPrimitives=(gltf.nodes||[]).filter((n)=>SHADOW_CASTER_NODES.includes(n.name))
    .reduce((sum,n)=>sum+((gltf.meshes[n.mesh]?.primitives)||[]).length,0);
  return { gltf, manifest:{
    glbSha256:createHash("sha256").update(buffer).digest("hex"),
    bytes:buffer.length, nodeCount:nodeNames.length, meshCount:(gltf.meshes||[]).length,
    primitiveCount:prims.length, triangleCount:triangles,
    materialCount:(gltf.materials||[]).length, textureCount:textures.length,
    interactiveNodes:INTERACTIVE_NODES.filter((n)=>nodeNames.includes(n)),
    shadowCasterNodes:SHADOW_CASTER_NODES.filter((n)=>nodeNames.includes(n)),
    shadowPrimitiveCount:shadowPrimitives,
    license:{status:"sin-confirmar",verified:false,
      source:"model3d.source del catálogo (BeamNG); licencia no verificada, no afirmar uso comercial"},
    textures, vramBytesEstimate:textures.reduce((s,t)=>s+(t.vramBytesEstimate||0),0),
    extensionsUsed:gltf.extensionsUsed||[],
  }};
}
export function classifyNodes(gltf){
  // WCO-412 propuesta, verified:false hasta que Andres la apruebe.
  return (gltf.nodes||[]).map((n)=>({name:n.name||null,hasMesh:n.mesh!==undefined,
    proposedClass:INTERACTIVE_NODES.includes(n.name)?"interactive":"decorative-proposed",verified:false}));
}
if(import.meta.url===`file://${process.argv[1]}`){
  const {readFileSync}=await import("node:fs");
  const path=process.argv[2]||new URL("../models/bmw-e87.glb",import.meta.url).pathname;
  console.log(JSON.stringify(parseGlb(readFileSync(path)).manifest,null,2));
}
