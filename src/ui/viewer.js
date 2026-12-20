// WCO-409/413/410/411/414/415/416 · Visor diferido: no importar estáticamente.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import bundledModelUrl from "../../models/bmw-e87.glb?url";
import { loadModel, preloadDracoDecoder, ModelLoadError, classifyModelLoadError, modelLoadErrorMessage } from "../core3d/model-loader.js";
import { RenderGate, pinBobOffset, pixelRatioFor } from "./render-loop.js";
import { disposeObject, validateUserGlb } from "./dispose.js";
import { snapshotMaterials, applyXray, dedupeMaterials } from "./xray.js";
import { layoutPinPositions } from "./pins.js";
import { buildProvisionalCar } from "./provisional-car.js";

export function startViewer(options) {
  "use strict";
  var PARTS = options.parts;
  var errBox = document.getElementById('errBox');
  function partById(id){for(var i=0;i<PARTS.length;i++)if(PARTS[i].id===id)return PARTS[i];return null;}
  function selectPart(id,focus){options.onSelectPart(id,focus);}
  // Precarga del decodificador Draco propio (public/draco/) al activar.
  preloadDracoDecoder();

/* ============ THREE · VISOR ============ */
var stage=document.getElementById('stage'),statusEl=document.getElementById('stageStatus');
var scene,camera,renderer,controls,carGroup,baseGroup,hoodPivot,pinMeshes=[],partMeshes=[],liftOn=false,carLiftY=0;
var bodyMats=[],keysDown={};
function makeLabelSprite(num){
  var c=document.createElement('canvas');c.width=96;c.height=96;var g=c.getContext('2d');
  g.beginPath();g.arc(48,48,40,0,Math.PI*2);g.fillStyle='#1c69d4';g.fill();g.lineWidth=6;g.strokeStyle='#ffffff';g.stroke();
  g.fillStyle='#fff';g.font='bold 44px Barlow, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(num),48,50);
  var tex=new THREE.CanvasTexture(c);var m=new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true});
  var s=new THREE.Sprite(m);s.scale.set(0.22,0.22,1);s.renderOrder=20;return s;
}
function init3D(){
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0x10151a,14,30);
  camera=new THREE.PerspectiveCamera(42,stage.clientWidth/stage.clientHeight,0.1,100);
  camera.position.set(5.4,2.5,5.6);  renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(pixelRatioFor({devicePixelRatio:window.devicePixelRatio,hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:navigator.deviceMemory}));
  renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','Visor 3D orientativo del BMW E87; selecciona piezas desde la lista del catálogo');
  renderer.setSize(stage.clientWidth,stage.clientHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  stage.appendChild(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.target.set(0,0.65,0);controls.enableDamping=true;controls.maxPolarAngle=Math.PI*0.62;controls.minDistance=2.2;controls.maxDistance=13;
  var key=new THREE.DirectionalLight(0xffffff,2.4);key.position.set(5,8,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
  scene.add(new THREE.HemisphereLight(0xbdd3e8,0x1a1d20,0.7));
  var rim=new THREE.DirectionalLight(0x7fb2ff,1.1);rim.position.set(-6,3,-5);scene.add(rim);
  // suelo de taller
  var ground=new THREE.Mesh(new THREE.CircleGeometry(16,48),new THREE.MeshStandardMaterial({color:0x1a2026,roughness:0.95}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  var grid=new THREE.GridHelper(24,48,0x2c3944,0x232c34);grid.position.y=0.01;scene.add(grid);
  carGroup=new THREE.Group();scene.add(carGroup);
  baseGroup=buildCar();carGroup.add(baseGroup);
  buildPins();
  // elevador (postes)
  var lift=new THREE.Group();lift.name="lift";
  var postMat=new THREE.MeshStandardMaterial({color:0xc9a227,roughness:0.5,metalness:0.4});
  [-2.6,2.6].forEach(function(z){var post=new THREE.Mesh(new THREE.BoxGeometry(0.22,2.6,0.22),postMat);post.position.set(0,1.3,z);post.castShadow=true;lift.add(post);});
  lift.visible=false;scene.add(lift);scene.userData.lift=lift;
  animate();
}
function buildCar(){
  var built=buildProvisionalCar(THREE);
  bodyMats=built.bodyMats;partMeshes=built.partMeshes;hoodPivot=built.hoodPivot;
  return built.group;
}
function buildPins(){
  pinMeshes.forEach(function(p){carGroup.remove(p.grp);disposeObject(p.grp);});pinMeshes=[];
  var positions=layoutPinPositions(PARTS,realModel);
  PARTS.forEach(function(p){
    var pos=positions.get(p.id); if(!pos)return; // pieza sin pin no desplaza al resto (WCO-416)
    var grp=new THREE.Group();grp.position.set(pos[0],pos[1],pos[2]);
    var sph=new THREE.Mesh(new THREE.SphereGeometry(0.038,14,12),new THREE.MeshStandardMaterial({color:0x1c69d4,emissive:0x1c69d4,emissiveIntensity:0.7,roughness:0.3}));
    sph.userData.partId=p.id;grp.add(sph);
    var spr=makeLabelSprite(p.n);spr.position.y=0.14;grp.add(spr);
    carGroup.add(grp);pinMeshes.push({id:p.id,grp:grp,sph:sph});
  });
}
function focusPin(id){
  var rec=null;pinMeshes.forEach(function(p){if(p.id===id)rec=p;});
  pinMeshes.forEach(function(p){p.sph.material.emissiveIntensity=(p.id===id)?2.2:0.7;p.sph.scale.setScalar(p.id===id?1.5:1);});
  if(rec&&controls){var v=rec.grp.position;controls.target.set(v.x*0.6,v.y,v.z*0.6);}
};
/* vistas */
var views={persp:[5.4,2.5,5.6],front:[6.4,1.1,0],side:[0,1.1,6.6],engine:[3.1,2.9,2.0],under:[3.6,0.5,3.8]};
document.querySelectorAll('[data-view]').forEach(function(b){b.addEventListener('click',function(){
  var v=views[b.getAttribute('data-view')];if(!v)return;
  camera.position.set(v[0],v[1],v[2]);
  if(b.getAttribute('data-view')==='engine'){setHood(true);controls.target.set(1.0,0.8,0);}
  else if(b.getAttribute('data-view')==='under'){setLift(true);controls.target.set(0,0.5,0);}
  else controls.target.set(0,0.65,0);
});});
var hoodOpen=false,glbHoodNodes=[],glbMats=[];
var shadowCasters=new Set(options.shadowCasterNodes||[]);
var realModel=false,hoodNode=null;
var modelNoteEl=document.getElementById('modelNote');
var ORIG_NOTE=modelNoteEl?modelNoteEl.innerHTML:"";
var REAL_NOTE='<strong>Alcance del visor 3D:</strong> el GLB disponible es una carrocería LCI del mod de BeamNG y se usa solo para orientación visual. Los pins son aproximados; no muestran el despiece, las piezas internas ni una posición segura para meter la mano. Una guía visual de reparación necesita CAD/diagramas correctos para el Pre-LCI y pasos de taller enlazados a fuente. Si el modelo no carga, el esquema provisional tampoco representa piezas reales.';
/* En el modelo real el motor va más adelantado y compacto que en el esquema:
   la brida y la bomba de vacío (trasera de culata) se recolocan sobre el bloque. */
function layoutPins(){ // WCO-416: por id, ancla en representation.realModelPin
  var positions=layoutPinPositions(PARTS,realModel);
  pinMeshes.forEach(function(p){var pos=positions.get(p.id);if(pos)p.grp.position.set(pos[0],pos[1],pos[2]);});
}
function setHood(open){
  // Con un .glb real cargado: se ocultan los nodos cuyo nombre sea capó/hood/bonnet.
  if(scene&&scene.userData.glb){
    if(!glbHoodNodes.length){statusEl.textContent="Este .glb no trae capó separable por nombre (hood / bonnet / capó): usa Rayos X para ver el vano motor.";return;}
    hoodOpen=open;glbHoodNodes.forEach(function(n){n.visible=!open;});
    document.getElementById('hoodBtn').setAttribute('aria-pressed',open?"true":"false");
    document.getElementById('hoodBtn').textContent=open?"Mostrar capó":"Ocultar capó";
    statusEl.textContent=open?"Capó del .glb oculto: vano motor a la vista.":"Capó del .glb visible.";
    return;
  }
  hoodOpen=open;document.getElementById('hoodBtn').setAttribute('aria-pressed',open?"true":"false");document.getElementById('hoodBtn').textContent=open?"Cerrar capó":"Abrir capó";
}
document.getElementById('hoodBtn').addEventListener('click',function(){setHood(!hoodOpen);});
function setLift(on){liftOn=on;document.getElementById('liftBtn').setAttribute('aria-pressed',on?"true":"false");if(scene&&scene.userData.lift)scene.userData.lift.visible=on;}
document.getElementById('liftBtn').addEventListener('click',function(){setLift(!liftOn);});
var xray=false,xraySnapshot=null;
document.getElementById('xrayBtn').addEventListener('click',function(){
  xray=!xray;this.setAttribute('aria-pressed',xray?"true":"false");
  if(xray)xraySnapshot=snapshotMaterials(dedupeMaterials(bodyMats.concat(glbMats)));
  if(xraySnapshot)applyXray(xraySnapshot,xray); // restaura estado exacto (WCO-415)
  if(!xray)xraySnapshot=null;
});
document.getElementById('rotBtn').addEventListener('click',function(){
  if(!controls)return;if(reducedMotion){statusEl.textContent='Giro automático desactivado por prefers-reduced-motion.';return;}controls.autoRotate=!controls.autoRotate;controls.autoRotateSpeed=1.1;
  this.setAttribute('aria-pressed',controls.autoRotate?"true":"false");
});
/* WASD — solo cuando no se está escribiendo en un campo */
function typingTarget(e){var t=e.target;return t&&(t.tagName==="INPUT"||t.tagName==="SELECT"||t.tagName==="TEXTAREA"||t.isContentEditable);}
window.addEventListener('keydown',function(e){var inStage=stage.contains(document.activeElement)||document.activeElement===stage;
  if(!inStage||typingTarget(e)||e.metaKey||e.ctrlKey||e.altKey){keysDown={};return;}keysDown[e.key.toLowerCase()]=true;});
window.addEventListener('keyup',function(e){keysDown[e.key.toLowerCase()]=false;});
window.addEventListener('blur',function(){keysDown={};});
/* raycast clic / toque */
var ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),downPos=null;
function onTap(cx,cy){
  var r=renderer.domElement.getBoundingClientRect();
  ptr.x=((cx-r.left)/r.width)*2-1;ptr.y=-((cy-r.top)/r.height)*2+1;
  ray.setFromCamera(ptr,camera);
  var targets=[];pinMeshes.forEach(function(p){targets.push(p.sph);});partMeshes.forEach(function(m){targets.push(m);});
  var hits=ray.intersectObjects(targets,false);
  if(hits.length&&hits[0].object.userData.partId){selectPart(hits[0].object.userData.partId,true);statusEl.textContent="Pieza: "+partById(hits[0].object.userData.partId).nombre;}
}
stage.addEventListener('pointerdown',function(e){downPos=[e.clientX,e.clientY];});
stage.addEventListener('pointerup',function(e){if(downPos&&Math.hypot(e.clientX-downPos[0],e.clientY-downPos[1])<6)onTap(e.clientX,e.clientY);downPos=null;});
/* Carga con progreso real, cancelación y errores por causa (WCO-413).
   Un token por carga descarta resultados tardíos o cancelados; el loader
   Draco es único y compartido (core3d/model-loader.js), no se dispone
   tras cada carga. */
var loadToken=0;
var currentLoadAbort=null;
async function loadModelIntoScene(source,label,options){
  options=options||{};
  var token=++loadToken;
  if(currentLoadAbort)currentLoadAbort.abort();
  var controller=new AbortController();
  currentLoadAbort=controller;
  if(options.signal){
    if(options.signal.aborted)controller.abort();
    else options.signal.addEventListener('abort',function(){controller.abort();},{once:true});
  }
  statusEl.textContent="Cargando "+label+"…";
  try{
    var gltf=await loadModel(source,{signal:controller.signal,onProgress:options.onProgress});
    if(token!==loadToken)throw new ModelLoadError("aborted","Carga sustituida o cancelada.",{phase:"aborted"});
    installGLTF(gltf,label);
    return gltf;
  }catch(error){
    var classified=classifyModelLoadError(error,error&&error.phase);
    if(token===loadToken){
      if(classified.kind==="aborted"){
        statusEl.textContent="Carga del modelo cancelada · esquema provisional · pins activos";
      }else if(options.isBundled){
        realModel=false;
        layoutPins();
        statusEl.textContent="No se pudo cargar la carrocería visual · esquema provisional · pins activos";
        errBox.style.display="block";
        errBox.textContent=modelLoadErrorMessage(classified);
      }else{
        statusEl.textContent=modelLoadErrorMessage(classified);
      }
    }
    throw classified;
  }
}
function loadGLB(file,options){
  var check=validateUserGlb(file);
  if(!check.ok){statusEl.textContent=check.message;return Promise.reject(new ModelLoadError("file",check.message,{phase:"parse"}));}
  return loadModelIntoScene(file,file.name,options||{});
}
/* ============ GLB · instalación del modelo real ============ */
function installGLTF(gltf,label){
  if(baseGroup){carGroup.remove(baseGroup);disposeObject(baseGroup);baseGroup=null;hoodPivot=null;partMeshes.length=0;}
  if(scene.userData.glb){carGroup.remove(scene.userData.glb);disposeObject(scene.userData.glb);scene.userData.glb=null;}
  xraySnapshot=null;
  var m=gltf.scene;
  // El mod trae el frente del coche en +Z; el visor y los pins trabajan con el frente en +X.
  m.rotation.y=Math.PI/2;
  m.updateMatrixWorld(true);
  var box=new THREE.Box3().setFromObject(m);var size=box.getSize(new THREE.Vector3());var center=box.getCenter(new THREE.Vector3());
  var scale=4.42/Math.max(size.x,size.z);m.scale.setScalar(scale);
  m.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
  glbHoodNodes=[];glbMats=[];hoodNode=null;
  m.traverse(function(o){
    if(o.name==="se87_hood")hoodNode=o;
    if(/hood|bonnet|capo|capó|engine_cover/i.test(o.name||"")&&glbHoodNodes.indexOf(o)<0)glbHoodNodes.push(o);
    if(o.isMesh){o.castShadow=shadowCasters.has(o.name); // WCO-411: solo carrocería declarada
      if(o.material&&glbMats.indexOf(o.material)<0)glbMats.push(o.material);}
  });
  if(hoodNode&&glbHoodNodes.indexOf(hoodNode)<0)glbHoodNodes.unshift(hoodNode);
  carGroup.add(m);scene.userData.glb=m;hoodOpen=false;realModel=true;
  layoutPins();
  var hb=document.getElementById('hoodBtn');hb.textContent=glbHoodNodes.length?"Ocultar capó":"Abrir capó";hb.setAttribute('aria-pressed',"false");
  var pb=document.getElementById('provBanner');if(pb)pb.style.display="none";
  if(modelNoteEl)modelNoteEl.innerHTML=REAL_NOTE;
  statusEl.textContent="Carrocería visual cargada: "+label+" · escala 4,42 m · pins aproximados"+(hoodNode?" · capó se87_hood separable con el botón":(glbHoodNodes.length?" · capó separable detectado":" · capó no separable por nombre: usa Rayos X"));
}
/* GLB drag & drop + file */
document.getElementById('glbFile').addEventListener('change',function(){loadGLB(this.files[0]).catch(function(){});});
['dragover','dragleave','drop'].forEach(function(ev){stage.addEventListener(ev,function(e){e.preventDefault();stage.classList.toggle('dragover',ev==='dragover');if(ev==='drop'&&e.dataTransfer.files.length)loadGLB(e.dataTransfer.files[0]).catch(function(){});});});
/* Modelo real incluido en el proyecto: se carga solo al abrir el visor.
   Si falla, se queda el esquema provisional y se avisa del error. */
function loadBundledModel(options){
  return loadModelIntoScene(bundledModelUrl,"bmw-e87.glb",Object.assign({},options||{},{isBundled:true}));
}
document.getElementById('resetModel').addEventListener('click',function(){
  loadToken++;if(currentLoadAbort)currentLoadAbort.abort();
  if(scene.userData.glb){carGroup.remove(scene.userData.glb);disposeObject(scene.userData.glb);scene.userData.glb=null;glbHoodNodes=[];glbMats=[];hoodNode=null;xraySnapshot=null;}
  if(!baseGroup){baseGroup=buildCar();carGroup.add(baseGroup);}
  realModel=false;layoutPins();
  var pb2=document.getElementById('provBanner');if(pb2)pb2.style.display="";
  if(modelNoteEl)modelNoteEl.innerHTML=ORIG_NOTE;
  hoodOpen=false;var hb2=document.getElementById('hoodBtn');hb2.textContent="Abrir capó";hb2.setAttribute('aria-pressed',"false");
  statusEl.textContent="Esquema provisional (no real) · pins activos";
});
var renderGate=new RenderGate(),rafId=null;
var reducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var tmpFwd=null,tmpRight=null,tmpMv=null;
function scheduleFrame(){ if(rafId===null)rafId=requestAnimationFrame(animate); }
function animate(){
  rafId=null;
  renderGate.set({documentHidden:document.hidden,animating:true});
  if(!renderGate.tick())return; // WCO-410: sin frames fuera de pantalla/oculta
  scheduleFrame();
  try{
    var targetY=liftOn?0.85:0;carLiftY+=(targetY-carLiftY)*0.06;carGroup.position.y=carLiftY;
    if(hoodPivot){var hTarget=hoodOpen?0.98:0;hoodPivot.rotation.z+=(hTarget-hoodPivot.rotation.z)*0.12;}
    // WASD mueve foco y cámara a la par
    var sp=0.045;tmpFwd=tmpFwd||new THREE.Vector3();tmpRight=tmpRight||new THREE.Vector3();tmpMv=tmpMv||new THREE.Vector3();
    var fwd=tmpFwd;camera.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
    var right=tmpRight.crossVectors(fwd,THREE.Object3D.DEFAULT_UP).negate();
    var mv=tmpMv.set(0,0,0);
    if(keysDown['w'])mv.add(fwd);if(keysDown['s'])mv.sub(fwd);if(keysDown['a'])mv.add(right);if(keysDown['d'])mv.sub(right);
    if(keysDown['q'])mv.y-=1;if(keysDown['e'])mv.y+=1;
    if(mv.lengthSq()>0){mv.normalize().multiplyScalar(sp);camera.position.add(mv);controls.target.add(mv);}
    var t=performance.now()*0.001;
    var positions=layoutPinPositions(PARTS,realModel);
    pinMeshes.forEach(function(p,i){var pos=positions.get(p.id);if(pos)p.grp.position.y=pos[1]+pinBobOffset(t,i,reducedMotion);});
    controls.update();renderer.render(scene,camera);
  }catch(err){errBox.style.display='block';errBox.textContent='Error de render: '+err.message;}
}
window.addEventListener('resize',function(){if(!renderer)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);});
try{init3D();
  renderer.domElement.addEventListener('webglcontextlost',function(e){e.preventDefault();renderGate.set({visible:false});
    statusEl.textContent='Contexto WebGL perdido; catálogo, OBD e ITV siguen operativos. Recarga para recuperar el visor.';});
  renderer.domElement.addEventListener('webglcontextrestored',function(){renderGate.set({visible:true,dirty:true});scheduleFrame();
    statusEl.textContent='Contexto WebGL restaurado.';});
  if('IntersectionObserver' in window)new IntersectionObserver(function(entries){
    renderGate.set({visible:entries.some(function(e){return e.isIntersecting;}),dirty:true});
    if(renderGate.visible)scheduleFrame();
  }).observe(stage);
  document.addEventListener('visibilitychange',function(){renderGate.set({documentHidden:document.hidden,dirty:true});if(!document.hidden)scheduleFrame();});
}catch(e){throw new ModelLoadError("webgl","El visor 3D no pudo arrancar: "+(e&&e.message?e.message:e),{phase:"webgl",cause:e});}
focusPin(options.selectedId||'vanos');
/* Intención registrada antes de cargar (vista/capó/elevador/rayos X/giro). */
var intent=options.initialIntent||{};
if(intent.view){var viewBtn=document.querySelector('[data-view="'+intent.view+'"]');if(viewBtn)viewBtn.click();}
if(intent.hood)document.getElementById('hoodBtn').click();
if(intent.lift)document.getElementById('liftBtn').click();
if(intent.xray)document.getElementById('xrayBtn').click();
if(intent.rot)document.getElementById('rotBtn').click();
/* El GLB incluido (2.468.864 B) se descarga solo ahora, con progreso y
   cancelación; si el usuario soltó un archivo antes de activar, ese manda. */
var modelPromise=options.pendingFile
  ? loadGLB(options.pendingFile,{signal:options.signal,onProgress:options.onProgress})
  : loadBundledModel({signal:options.signal,onProgress:options.onProgress});
return {
  focusPin:focusPin,
  loadBundledModel:loadBundledModel,
  loadFile:loadGLB,
  modelPromise:modelPromise,
  isRealModel:function(){return realModel;},
  getRendererInfo:function(){return renderer?{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,frames:renderGate.frames}:null;}
};
}
