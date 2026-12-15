// Bake the same indexed, vertex-coloured miniatures used by the WebGL fallback.
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const models = path.join(root,'assets','models');
const ctx = vm.createContext({ console });
ctx.window=ctx;
for(const script of ['vendor/three.min.js','js/diorama.js']){
  vm.runInContext(fs.readFileSync(path.join(root,script),'utf8'),ctx,{filename:script});
}
function glb(name,g) {
  const chunks=[], bufferViews=[], accessors=[];
  let length=0;
  function write(data) {
    const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
    chunks.push(bytes);
    const offset=length;
    length+=bytes.length;
    if(length%4) {
      const pad=4-length%4;
      chunks.push(Buffer.alloc(pad));length+=pad;
    }
    return {buffer:0,byteOffset:offset,byteLength:bytes.length};
  }
  for(const a of ['position','normal','color','index']){
    const attr=a==='index'?g.index:g.attributes[a];
    const view=write(attr.array);
    const acc={bufferView:bufferViews.length,componentType:a==='index'?(attr.array.BYTES_PER_ELEMENT===2?5123:5125):5126,
      type:a==='index'?'SCALAR':'VEC3',count:attr.count};
    if(a==='position'){
      g.computeBoundingBox();
      acc.min=g.boundingBox.min.toArray(); acc.max=g.boundingBox.max.toArray();
    }
    bufferViews.push(view); accessors.push(acc);
  }
  const doc={asset:{version:'2.0',generator:'Diorama'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
    meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],
    materials:[{name:'Paint',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.71}}],
    buffers:[{byteLength:length}],bufferViews,accessors};
  const json=JSON.stringify(doc);
  const payload=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4));
  function words(...values){const bytes=Buffer.alloc(values.length*4);values.forEach((v,i)=>bytes.writeUInt32LE(v,i*4));return bytes;}
  return Buffer.concat([words(0x46546c67,2,28+payload.length+length,payload.length,0x4e4f534a),payload,words(length,0x004e4942),...chunks]);
}
const lib=ctx.Momo.Diorama;
for(const [name,g] of Object.entries({goal_station:lib.station(),plane:lib.liner(),oidon:lib.companion()})){
  fs.writeFileSync(path.join(models,name+'.glb'),glb(name,g));
  console.log(name, g.index.count/3, 'triangles');
}
const embedded={};
for(const name of ['bomby','destroy_bomby','goal_station','king_bomby','oidon','plane','train']){
  embedded[name]=fs.readFileSync(path.join(models,name+'.glb')).toString('base64');
}
fs.writeFileSync(path.join(models,'models_bundle.js'),"(function (global) {\n  'use strict';\n\n  var Momo = (global.Momo = global.Momo || {});\n  Momo.EmbeddedModels = "+JSON.stringify(embedded,null,2)+";\n})(window);\n");


vm.runInContext(fs.readFileSync(path.join(root,'js/map_data.js'),'utf8'),ctx);
const landmarks = ctx.Momo.MapData.landmarks;
const types = landmarks.map(m=>m.type).filter(type=>type!=='fuji');
for (const type of [...types,'farm','lake','cave','volcano','onsen','windmill','lighthouse','torii']) {
  const geo = lib.landmark(type);
  if(!geo || !geo.index.count || !geo.attributes.position.array.every(Number.isFinite)) throw new Error('Invalid model: '+type);
  geo.dispose();
}
console.log('Verified',types.length,'landmarks + 8 scenery types. Mount Fuji is generated in renderer3d.');
