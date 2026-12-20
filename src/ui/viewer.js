// WCO-409/WCO-413 · Visor 3D en chunk diferido.
// Este módulo (y con él Three.js, OrbitControls, el GLB y core3d) solo se
// descarga cuando application.js hace import("./viewer.js") al acercarse a
// la sección 05 o al pulsar «Activar visor 3D». No importar estáticamente
// desde main.js ni desde application.js: rompería la carga diferida.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import bundledModelUrl from "../../models/bmw-e87.glb?url";
import { loadModel, preloadDracoDecoder, ModelLoadError, classifyModelLoadError, modelLoadErrorMessage } from "../core3d/model-loader.js";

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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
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
  partMeshes.length=0;
  var g=new THREE.Group();
  var paint=new THREE.MeshStandardMaterial({color:0x7d868e,roughness:0.42,metalness:0.25});
  var paintLow=new THREE.MeshStandardMaterial({color:0x5b636a,roughness:0.5,metalness:0.2});
  bodyMats=[paint,paintLow];
  // Silueta lateral E87 extrusionada (largo X, alto Y, ancho Z)
  var s=new THREE.Shape();
  s.moveTo(-2.02,0.34);s.lineTo(2.02,0.34);s.quadraticCurveTo(2.18,0.38,2.16,0.62);s.quadraticCurveTo(2.14,0.8,1.95,0.86);
  s.lineTo(1.02,0.95);s.lineTo(0.52,1.36);s.quadraticCurveTo(0.42,1.42,-0.05,1.42);s.lineTo(-1.2,1.42);
  s.quadraticCurveTo(-1.8,1.4,-1.98,1.05);s.quadraticCurveTo(-2.1,0.8,-2.06,0.55);s.quadraticCurveTo(-2.04,0.4,-2.02,0.34);
  var bodyGeo=new THREE.ExtrudeGeometry(s,{depth:1.5,bevelEnabled:true,bevelThickness:0.09,bevelSize:0.08,bevelSegments:3,steps:1});
  var body=new THREE.Mesh(bodyGeo,paint);body.position.z=-0.75;body.castShadow=true;body.receiveShadow=true;g.add(body);
  // zócalo inferior
  var skirt=new THREE.Mesh(new THREE.BoxGeometry(3.7,0.2,1.62),paintLow);skirt.position.set(0,0.3,0);skirt.castShadow=true;g.add(skirt);
  // cristales laterales
  var glassMat=new THREE.MeshPhysicalMaterial({color:0x10161c,roughness:0.08,metalness:0.2,transparent:true,opacity:0.92});
  bodyMats.push(glassMat);
  var gs=new THREE.Shape();
  gs.moveTo(0.42,1.02);gs.lineTo(0.52,1.33);gs.lineTo(-0.1,1.35);gs.lineTo(-1.18,1.35);gs.lineTo(-1.72,1.08);gs.lineTo(-1.55,1.02);gs.lineTo(-0.55,1.02);gs.lineTo(-0.5,1.33);gs.lineTo(-0.42,1.02);gs.lineTo(0.05,1.02);gs.lineTo(0.08,1.33);gs.lineTo(0.14,1.02);gs.closePath();
  [0.845,-0.845].forEach(function(z){var gm=new THREE.Mesh(new THREE.ShapeGeometry(gs),glassMat);gm.position.z=z;if(z<0)gm.rotation.y=Math.PI;g.add(gm);});
  // parabrisas y luneta
  var shield=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.52,1.3),glassMat);shield.position.set(0.56,1.18,0);shield.rotation.z=-0.62;g.add(shield);
  var rearG=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.5,1.28),glassMat);rearG.position.set(-1.85,1.16,0);rearG.rotation.z=0.5;g.add(rearG);
  // riñones + faros
  var dark=new THREE.MeshStandardMaterial({color:0x14181b,roughness:0.5,metalness:0.3});
  [-0.28,0.28].forEach(function(z){var k=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.2,0.34),dark);k.position.set(2.14,0.62,z);g.add(k);});
  var lampMat=new THREE.MeshStandardMaterial({color:0xd9e6f2,roughness:0.15,metalness:0.6,emissive:0x2a3d52,emissiveIntensity:0.5});
  [-0.62,0.62].forEach(function(z){var l=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.13,0.42),lampMat);l.position.set(2.13,0.72,z);g.add(l);
    var t=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.1,0.4),new THREE.MeshStandardMaterial({color:0x7d1610,roughness:0.3,emissive:0x3d0803,emissiveIntensity:0.6}));t.position.set(-2.1,0.82,z);g.add(t);});
  // capó articulado
  hoodPivot=new THREE.Group();hoodPivot.position.set(1.0,0.97,0);
  var hood=new THREE.Mesh(new THREE.BoxGeometry(1.02,0.045,1.5),paint);hood.position.set(0.5,0.02,0);hood.castShadow=true;hoodPivot.add(hood);g.add(hoodPivot);
  bodyMats.push(paint);
  // ===== motor (bajo el capó) =====
  var eng=new THREE.Group();eng.position.set(0.95,0.52,0);g.add(eng);
  var blockMat=new THREE.MeshStandardMaterial({color:0x2c3136,roughness:0.45,metalness:0.7});
  var aluMat=new THREE.MeshStandardMaterial({color:0x9aa2a8,roughness:0.3,metalness:0.85});
  var block=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.34,0.66),blockMat);block.position.y=0.1;block.castShadow=true;eng.add(block);
  var cover=new THREE.Mesh(new THREE.BoxGeometry(0.85,0.11,0.5),new THREE.MeshStandardMaterial({color:0x191d20,roughness:0.35,metalness:0.3}));cover.position.y=0.33;cover.userData.partId="tapa";eng.add(cover);partMeshes.push(cover);
  for(var i=0;i<4;i++){var stripe=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.02,0.05),aluMat);stripe.position.set(0,0.39,-0.15+i*0.1);eng.add(stripe);}
  var vanos=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.07,20),aluMat);vanos.rotation.z=Math.PI/2;vanos.position.set(0.53,0.3,0.14);vanos.userData.partId="vanos";eng.add(vanos);partMeshes.push(vanos);
  var servo=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.2,14),blockMat);servo.rotation.x=Math.PI/2;servo.position.set(0.15,0.42,-0.1);servo.userData.partId="valvetronic";eng.add(servo);partMeshes.push(servo);
  var airbox=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.2,0.34),dark);airbox.position.set(-0.05,0.3,0.52);airbox.userData.partId="caja";eng.add(airbox);partMeshes.push(airbox);
  var thermo=new THREE.Mesh(new THREE.SphereGeometry(0.06,14,12),aluMat);thermo.position.set(0.55,0.12,-0.25);thermo.userData.partId="termostato";eng.add(thermo);partMeshes.push(thermo);
  var vac=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.06,16),blockMat);vac.rotation.z=Math.PI/2;vac.position.set(-0.52,0.3,0.2);vac.userData.partId="bomba-vacio";eng.add(vac);partMeshes.push(vac);
  var brida=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.12,0.16),dark);brida.position.set(-0.52,0.28,-0.22);brida.userData.partId="brida";eng.add(brida);partMeshes.push(brida);
  // radiador frontal
  var rad=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.42,1.15),aluMat);rad.position.set(2.02,0.6,0);rad.userData.partId="radiador";g.add(rad);partMeshes.push(rad);
  // escape por los bajos
  var curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0.6,0.16,0.25),new THREE.Vector3(0,0.13,0.3),new THREE.Vector3(-1.2,0.13,0.3),new THREE.Vector3(-2.0,0.2,0.3)]);
  var exh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,0.045,10),aluMat);g.add(exh);
  // ruedas + frenos + suspensión
  var tireMat=new THREE.MeshStandardMaterial({color:0x0c0d0e,roughness:0.92});
  var hubMat=new THREE.MeshStandardMaterial({color:0xb9c0c6,roughness:0.25,metalness:0.9});
  [[1.38,0.86],[1.38,-0.86],[-1.38,0.86],[-1.38,-0.86]].forEach(function(wp,idx){
    var wheel=new THREE.Group();wheel.position.set(wp[0],0.34,wp[1]);
    var tire=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.23,28),tireMat);tire.rotation.x=Math.PI/2;tire.castShadow=true;wheel.add(tire);
    var hub=new THREE.Mesh(new THREE.CylinderGeometry(0.19,0.19,0.24,20),hubMat);hub.rotation.x=Math.PI/2;wheel.add(hub);
    for(var k2=0;k2<5;k2++){var spk=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.05,0.245),hubMat);spk.rotation.z=k2*Math.PI*2/5;wheel.add(spk);}
    g.add(wheel);
    if(idx===0){var disc=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.03,24),new THREE.MeshStandardMaterial({color:0xd4d9dd,roughness:0.2,metalness:0.95}));disc.rotation.x=Math.PI/2;disc.position.set(1.38,0.34,0.99);disc.userData.partId="disco";g.add(disc);partMeshes.push(disc);
      var strut=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.55,10),new THREE.MeshStandardMaterial({color:0x8a9298,roughness:0.3,metalness:0.85}));strut.position.set(1.3,0.62,0.82);strut.rotation.x=0.25;strut.userData.partId="amortiguador";g.add(strut);partMeshes.push(strut);}
  });
  return g;
}
function buildPins(){
  pinMeshes.forEach(function(p){carGroup.remove(p.grp);});pinMeshes=[];
  PARTS.forEach(function(p){
    var grp=new THREE.Group();grp.position.set(p.pin[0],p.pin[1],p.pin[2]);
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
var realModel=false,hoodNode=null;
var modelNoteEl=document.getElementById('modelNote');
var ORIG_NOTE=modelNoteEl?modelNoteEl.innerHTML:"";
var REAL_NOTE='<strong>Alcance del visor 3D:</strong> el GLB disponible es una carrocería LCI del mod de BeamNG y se usa solo para orientación visual. Los pins son aproximados; no muestran el despiece, las piezas internas ni una posición segura para meter la mano. Una guía visual de reparación necesita CAD/diagramas correctos para el Pre-LCI y pasos de taller enlazados a fuente. Si el modelo no carga, el esquema provisional tampoco representa piezas reales.';
/* En el modelo real el motor va más adelantado y compacto que en el esquema:
   la brida y la bomba de vacío (trasera de culata) se recolocan sobre el bloque. */
var REAL_PIN_X={"brida":1.05,"bomba-vacio":1.05};
function layoutPins(){
  pinMeshes.forEach(function(p,i){
    var pin=PARTS[i].pin, x=pin[0];
    if(realModel&&REAL_PIN_X[p.id]!==undefined)x=REAL_PIN_X[p.id];
    p.grp.position.set(x,pin[1],realModel?-pin[2]:pin[2]);
  });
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
var xray=false;
document.getElementById('xrayBtn').addEventListener('click',function(){
  xray=!xray;this.setAttribute('aria-pressed',xray?"true":"false");
  bodyMats.forEach(function(m){m.transparent=xray;m.opacity=xray?0.22:0.92;m.depthWrite=!xray;});
  glbMats.forEach(function(m){m.transparent=xray;m.opacity=xray?0.22:1;m.depthWrite=!xray;});
});
document.getElementById('rotBtn').addEventListener('click',function(){
  if(!controls)return;controls.autoRotate=!controls.autoRotate;controls.autoRotateSpeed=1.1;
  this.setAttribute('aria-pressed',controls.autoRotate?"true":"false");
});
/* WASD — solo cuando no se está escribiendo en un campo */
function typingTarget(e){var t=e.target;return t&&(t.tagName==="INPUT"||t.tagName==="SELECT"||t.tagName==="TEXTAREA"||t.isContentEditable);}
window.addEventListener('keydown',function(e){if(typingTarget(e)||e.metaKey||e.ctrlKey||e.altKey){keysDown={};return;}keysDown[e.key.toLowerCase()]=true;});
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
  if(!file)return Promise.reject(new ModelLoadError("file","No se eligió ningún archivo .glb.",{phase:"parse"}));
  return loadModelIntoScene(file,file.name,options||{});
}
/* ============ GLB · instalación del modelo real ============ */
function installGLTF(gltf,label){
  if(baseGroup){carGroup.remove(baseGroup);baseGroup=null;hoodPivot=null;partMeshes.length=0;}
  if(scene.userData.glb)carGroup.remove(scene.userData.glb);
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
    if(o.isMesh){o.castShadow=true;if(o.material&&glbMats.indexOf(o.material)<0)glbMats.push(o.material);}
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
  if(scene.userData.glb){carGroup.remove(scene.userData.glb);scene.userData.glb=null;glbHoodNodes=[];glbMats=[];hoodNode=null;}
  if(!baseGroup){baseGroup=buildCar();carGroup.add(baseGroup);}
  realModel=false;layoutPins();
  var pb2=document.getElementById('provBanner');if(pb2)pb2.style.display="";
  if(modelNoteEl)modelNoteEl.innerHTML=ORIG_NOTE;
  hoodOpen=false;var hb2=document.getElementById('hoodBtn');hb2.textContent="Abrir capó";hb2.setAttribute('aria-pressed',"false");
  statusEl.textContent="Esquema provisional (no real) · pins activos";
});
function animate(){
  requestAnimationFrame(animate);
  try{
    var targetY=liftOn?0.85:0;carLiftY+=(targetY-carLiftY)*0.06;carGroup.position.y=carLiftY;
    if(hoodPivot){var hTarget=hoodOpen?0.98:0;hoodPivot.rotation.z+=(hTarget-hoodPivot.rotation.z)*0.12;}
    // WASD mueve foco y cámara a la par
    var sp=0.045,fwd=new THREE.Vector3();camera.getWorldDirection(fwd);fwd.y=0;fwd.normalize();
    var right=new THREE.Vector3().crossVectors(fwd,new THREE.Vector3(0,1,0)).negate();
    var mv=new THREE.Vector3();
    if(keysDown['w'])mv.add(fwd);if(keysDown['s'])mv.sub(fwd);if(keysDown['a'])mv.add(right);if(keysDown['d'])mv.sub(right);
    if(keysDown['q'])mv.y-=1;if(keysDown['e'])mv.y+=1;
    if(mv.lengthSq()>0){mv.normalize().multiplyScalar(sp);camera.position.add(mv);controls.target.add(mv);}
    var t=performance.now()*0.001;
    pinMeshes.forEach(function(p,i){p.grp.position.y=PARTS[i].pin[1]+carLiftY*0+Math.sin(t*2+i)*0.012;});
    controls.update();renderer.render(scene,camera);
  }catch(err){errBox.style.display='block';errBox.textContent='Error de render: '+err.message;}
}
window.addEventListener('resize',function(){if(!renderer)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);});
try{init3D();}catch(e){throw new ModelLoadError("webgl","El visor 3D no pudo arrancar: "+(e&&e.message?e.message:e),{phase:"webgl",cause:e});}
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
  isRealModel:function(){return realModel;}
};
}
