import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import bundledModelUrl from "../../models/bmw-e87.glb?url";
import { createModelLoader } from "../core3d/model-loader.js";

export function startApplication(catalog) {
  var PARTS = catalog.parts;
  var UPGRADES = catalog.upgrades;
"use strict";
var errBox=document.getElementById('errBox');
window.addEventListener('error',function(e){errBox.style.display='block';errBox.textContent='Error: '+(e.message||'fallo de render');});

var PARTS = catalog.parts;
var UPGRADES = catalog.upgrades;

function partById(id){for(var i=0;i<PARTS.length;i++)if(PARTS[i].id===id)return PARTS[i];return null;}
function upById(id){for(var i=0;i<UPGRADES.length;i++)if(UPGRADES[i].id===id)return UPGRADES[i];return null;}
function mid(r){return Math.round((r[0]+r[1])/2);}
function eur(n){return n.toLocaleString('es-ES')+" €";}
function itvBadge(v,txt){return '<span class="itv '+v+'"><span class="dot"></span>ITV · '+v+(txt?' — '+txt:'')+'</span>';}

/* ============ CATÁLOGO ============ */
var selectedId="vanos", sysFilter="Todos", build=[];var systems=["Todos"]; PARTS.forEach(function(p){if(systems.indexOf(p.sistema)<0)systems.push(p.sistema);});
var sysChips=document.getElementById('sysChips');
systems.forEach(function(s){
  var b=document.createElement('button');b.textContent=s;b.setAttribute('aria-pressed',s==="Todos"?"true":"false");
  b.addEventListener('click',function(){sysFilter=s;sysChips.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?"true":"false");});renderList();});
  sysChips.appendChild(b);
});
function renderList(){
  var q=norm(document.getElementById('q').value.trim());
  var toks=q.split(/\s+/).filter(function(t){return t.length>=2;});
  var box=document.getElementById('partList');box.innerHTML="";
  var shown=0;
  PARTS.filter(function(p){
    if(sysFilter!=="Todos"&&p.sistema!==sysFilter)return false;
    if(!toks.length)return true;
    var hay=norm(p.nombre+" "+p.oem+" "+p.sistema+" "+p.ubicacion+" "+p.obd.join(" ")+" "+p.sintomas.join(" "));
    return toks.every(function(t){return hay.indexOf(t)>=0;});
  }).forEach(function(p){shown++;
    var b=document.createElement('button');b.className="partbtn";b.setAttribute('aria-current',p.id===selectedId?"true":"false");
    b.innerHTML='<span class="nm">'+p.n+'. '+p.nombre+'</span><span class="ref mono">'+p.oem+'</span> · <span class="ref">'+p.sistema+' · Dificultad '+p.dificultad+'/5</span>';
    b.addEventListener('click',function(){selectPart(p.id,true);});
    box.appendChild(b);
  });
  if(!box.children.length)box.innerHTML='<p class="small">Nada con ese criterio. Prueba con una referencia, un código OBD o un síntoma.</p>';
  document.getElementById('catCount').textContent=shown+" de "+PARTS.length+" piezas"+(sysFilter!=="Todos"?" · sistema "+sysFilter:"")+(toks.length?" · con ese criterio":"");
}
document.getElementById('q').addEventListener('input',renderList);

/* ============ FICHA ============ */
function diffDots(d){var s='<span class="diff" aria-label="Dificultad '+d+' de 5">';for(var i=1;i<=5;i++)s+='<i class="'+(i<=d?'on':'')+'"></i>';return s+'</span>';}
function renderDetail(){
  var p=partById(selectedId); if(!p)return;
  var ups=UPGRADES.filter(function(u){return u.pieza===p.id;});
  var h='<h3 style="font-size:22px">'+p.n+'. '+p.nombre+'</h3>';
  h+='<p style="margin:5px 0"><span class="mono" style="font-weight:600;font-size:16px">'+p.oem+'</span></p>';
  h+=itvBadge("VERDE","pieza de serie: pasa directo");
  h+='<p style="margin:9px 0">'+p.desc+'</p>';
  h+='<dl class="kv"><dt>Sistema</dt><dd>'+p.sistema+'</dd><dt>Ubicación</dt><dd>'+p.ubicacion+'</dd><dt>Fabricantes</dt><dd>'+p.fab+'</dd><dt>Par de apriete</dt><dd>'+p.par+'</dd><dt>Tiempo estimado</dt><dd>'+p.tiempo+'</dd><dt>Dificultad DIY</dt><dd>'+diffDots(p.dificultad)+' '+p.dificultad+'/5</dd>';
  h+='<dt>Precio recambio</dt><dd>'+eur(p.precio[0])+' – '+eur(p.precio[1])+' (orientativo)</dd><dt>Mano de obra</dt><dd>≈ '+eur(p.manoObra)+' en taller</dd>';
  if(p.obd.length)h+='<dt>Códigos OBD</dt><dd class="mono">'+p.obd.join(' · ')+'</dd>';
  h+='<dt>Síntomas típicos</dt><dd>'+p.sintomas.join(', ')+'</dd></dl>';
  h+='<h3>Desmontar antes</h3><ol style="margin:5px 0;padding-left:19px">'+p.desmontar.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ol>';
  h+='<h3>Ya que abres, cambia</h3><ul style="margin:5px 0;padding-left:19px">'+p.yaque.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>';
  h+='<div class="totals"><div class="total"><span class="small">Hacerlo tú (DIY)</span><b>'+eur(mid(p.precio))+'</b><span class="small">solo recambio</span></div><div class="total"><span class="small">En taller</span><b>'+eur(mid(p.precio)+p.manoObra)+'</b><span class="small">recambio + mano de obra</span></div></div>';
  h+='<div class="detail-actions"><button class="btn" id="addPartBtn">Añadir recambio a mi build</button></div>';
  if(ups.length){
    h+='<h3 style="margin-top:14px">Mejora para esta pieza</h3>';
    ups.forEach(function(u){
      h+='<div class="upcard" style="margin-top:7px"><strong>'+u.nombre+'</strong> · '+eur(u.precio)+'<div class="bars"><div class="row"><span>Rend. real</span><span class="meter"><i style="width:'+u.real+'%"></i></span><span>'+u.real+'%</span></div><div class="row"><span>Percibido</span><span class="meter"><i style="width:'+u.percibido+'%;background:var(--amber)"></i></span><span>'+u.percibido+'%</span></div></div><p class="small" style="color:var(--ink)">'+u.nota+'</p>'+itvBadge(u.itv,u.itvTxt)+'<div class="detail-actions"><button class="btn-ghost" data-addup="'+u.id+'">Simular en mi build</button></div></div>';
    });
  }
  document.getElementById('detail').innerHTML=h;
  var ab=document.getElementById('addPartBtn');
  if(ab)ab.addEventListener('click',function(){flashBtn(ab,addToBuild({kind:"pieza",id:p.id,nombre:p.nombre+" (serie)",precio:mid(p.precio),manoObra:p.manoObra,itv:"VERDE"}));});
  document.querySelectorAll('[data-addup]').forEach(function(b){b.addEventListener('click',function(){var u=upById(b.getAttribute('data-addup'));flashBtn(b,addToBuild({kind:"upgrade",id:u.id,nombre:u.nombre,precio:u.precio,manoObra:0,itv:u.itv,homo:u.homo||null}));});});
}

/* ============ BUILD ============ */
function addToBuild(item){
  for(var i=0;i<build.length;i++)if(build[i].id===item.id&&build[i].kind===item.kind){renderBuild();return false;}
  build.push(item);renderBuild();return true;
}
function flashBtn(btn,added){
  if(!btn)return;var old=btn.textContent;btn.textContent=added?"Añadido ✓":"Ya está en tu build";
  setTimeout(function(){btn.textContent=old;},1400);
}
function compatAlerts(){
  var ids=build.map(function(b){return b.id;});var out=[];
  if(ids.indexOf("up-panel")>=0&&ids.indexOf("up-conico")>=0)out.push({t:"bad",m:"Incompatibles: filtro panel y filtro cónico son dos admisiones distintas para el mismo hueco. Elige una."});
  if(ids.indexOf("up-roscada")>=0&&ids.indexOf("amortiguador")>=0)out.push({t:"warnb",m:"La roscada sustituye al amortiguador de serie: no sumes los dos, la build cuenta ambas y en el coche solo cabe una."});
  if(ids.indexOf("up-escape")>=0&&ids.indexOf("up-stage1")>=0)out.push({t:"bad",m:"Stage 1 + escape sin catalizador: gases fuera de norma. En ITV es rechazo seguro, no solo homologación."});
  if(ids.indexOf("up-frenos")>=0&&ids.indexOf("disco")>=0)out.push({t:"warnb",m:"Discos perforados y disco de serie ocupan el mismo buje: quédate con una de las dos opciones."});
  if(ids.indexOf("up-conico")>=0&&ids.indexOf("caja")>=0)out.push({t:"warnb",m:"El cónico elimina la caja del filtro original: si montas el cónico, la caja completa sobra en la build."});
  return out;
}
function worstItv(){var w="VERDE";build.forEach(function(b){if(b.itv==="ROJO")w="ROJO";else if(b.itv==="AMARILLO"&&w==="VERDE")w="AMARILLO";});return w;}
function renderBuild(){
  var box=document.getElementById('buildBody');
  if(!build.length){box.innerHTML='<p class="small">Build vacía. Añade recambios desde la ficha o upgrades desde el simulador, o carga un preset.</p>';}
  else{
    var h='<table class="build"><tr><th>Elemento</th><th>ITV</th><th class="n">Precio</th><th></th></tr>';
    build.forEach(function(b,i){h+='<tr><td>'+b.nombre+'</td><td>'+b.itv+'</td><td class="n">'+eur(b.precio)+'</td><td class="n"><button class="btn-ghost" data-rm="'+i+'" aria-label="Quitar">✕</button></td></tr>';});
    h+='</table>';box.innerHTML=h;
    box.querySelectorAll('[data-rm]').forEach(function(btn){btn.addEventListener('click',function(){build.splice(parseInt(btn.getAttribute('data-rm'),10),1);renderBuild();});});
  }
  var diy=0,tal=0,hMin=0,hMax=0,hAny=false;build.forEach(function(b){diy+=b.precio;tal+=b.precio+b.manoObra;if(b.homo){hAny=true;hMin+=b.homo[0];hMax+=b.homo[1];}});
  document.getElementById('totDiy').textContent=eur(diy);
  document.getElementById('totTaller').textContent=eur(tal);
  var w=worstItv();
  document.getElementById('buildItv').innerHTML=build.length?itvBadge(w,w==="VERDE"?"todo pasa directo":w==="AMARILLO"?"hay piezas que requieren homologación":"hay al menos una pieza no apta"):'<span class="small">Sin elementos todavía.</span>';
  var hl=document.getElementById('homoLine');
  if(!build.length)hl.textContent="";
  else if(hAny)hl.textContent="Homologación estimada de las piezas AMARILLO con coste conocido: "+eur(hMin)+" – "+eur(hMax)+", no incluida en los totales de arriba.";
  else if(w==="AMARILLO")hl.textContent="Hay piezas AMARILLO en la build: su homologación no tiene coste estimado en la ficha, así que no entra en ningún total.";
  else hl.textContent="";
  var alerts=compatAlerts();
  if(build.length&&w==="ROJO")alerts.push({t:"bad",m:"Semáforo del conjunto en ROJO: con al menos una pieza no apta, el coche no pasa la ITV con la build tal cual está."});
  var cb=document.getElementById('compatBox');
  cb.innerHTML=alerts.length?alerts.map(function(a){return '<div class="alert '+a.t+'">'+a.m+'</div>';}).join(''):(build.length?'<div class="alert okb">Sin incompatibilidades detectadas en esta combinación.</div>':'');
}
document.getElementById('clearBuild').addEventListener('click',function(){build=[];renderBuild();});
document.getElementById('dlBuild').addEventListener('click',function(){
  if(!build.length){flashBtn(this,false);return;}
  var diy=0,tal=0,hMin=0,hMax=0,hAny=false;
  var lines=["WebCocheOEM — Mi build","BMW Serie 1 (E87) 118i · N46B20B · Pre-LCI (UF31/UF32)","Fecha: "+new Date().toLocaleDateString('es-ES'),""];
  build.forEach(function(b){lines.push("- "+b.nombre+" · ITV "+b.itv+" · "+eur(b.precio)+(b.manoObra?" (+ "+eur(b.manoObra)+" mano de obra)":""));diy+=b.precio;tal+=b.precio+b.manoObra;if(b.homo){hAny=true;hMin+=b.homo[0];hMax+=b.homo[1];}});
  lines.push("","Total DIY (solo recambios): "+eur(diy),"Total taller (recambio + mano de obra): "+eur(tal));
  if(hAny)lines.push("Homologación estimada (no incluida): "+eur(hMin)+" – "+eur(hMax));
  lines.push("Estado ITV del conjunto: "+worstItv(),"","Precios orientativos de recambio, no de un distribuidor en directo. La build vive solo en esta sesión.");
  var blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download="build-webcocheoem-e87.txt";document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  flashBtn(this,true);
});
document.querySelectorAll('[data-preset]').forEach(function(b){b.addEventListener('click',function(){
  var k=b.getAttribute('data-preset');build=[];
  if(k==="calle"){["up-panel","up-frenos"].forEach(function(id){var u=upById(id);build.push({kind:"upgrade",id:u.id,nombre:u.nombre,precio:u.precio,manoObra:0,itv:u.itv,homo:u.homo||null});});}
  if(k==="mant"){["filtro","tapa","termostato"].forEach(function(id){var p=partById(id);build.push({kind:"pieza",id:p.id,nombre:p.nombre+" (serie)",precio:mid(p.precio),manoObra:p.manoObra,itv:"VERDE"});});}
  if(k==="homo"){["up-roscada","up-stage1"].forEach(function(id){var u=upById(id);build.push({kind:"upgrade",id:u.id,nombre:u.nombre,precio:u.precio,manoObra:0,itv:u.itv,homo:u.homo||null});});}
  renderBuild();
});});

/* ============ UPGRADES GRID ============ */
var ug=document.getElementById('upGrid');
UPGRADES.forEach(function(u){
  var d=document.createElement('div');d.className="upcard";
  d.innerHTML='<h3>'+u.nombre+'</h3><span class="small">'+eur(u.precio)+' · sobre: '+(u.pieza?partById(u.pieza).nombre:(u.piezaTxt||'sin ficha en la semilla'))+'</span><div class="bars"><div class="row"><span>Real</span><span class="meter"><i style="width:'+u.real+'%"></i></span><span>'+u.real+'%</span></div><div class="row"><span>Percibido</span><span class="meter"><i style="width:'+u.percibido+'%;background:var(--amber)"></i></span><span>'+u.percibido+'%</span></div></div><p class="small" style="color:var(--ink)">'+u.nota+'</p>'+itvBadge(u.itv,u.itvTxt)+'<div class="detail-actions"><button class="btn-ghost">Añadir a la build</button></div>';
  d.querySelector('button').addEventListener('click',function(){var btn=this;flashBtn(btn,addToBuild({kind:"upgrade",id:u.id,nombre:u.nombre,precio:u.precio,manoObra:0,itv:u.itv,homo:u.homo||null}));});
  ug.appendChild(d);
});

/* ============ OBD / SÍNTOMAS ============ */
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function searchObd(){
  var raw=document.getElementById('obdQ').value.trim();var box=document.getElementById('obdResult');
  if(!raw){box.innerHTML="";return;}
  var q=norm(raw);
  var toks=q.split(/\s+/).filter(function(t){return t.length>=3;});
  var hits=PARTS.filter(function(p){
    var codeHit=p.obd.some(function(c){var nc=norm(c);return nc===q||nc.indexOf(q)>=0||(q.length>=4&&q.indexOf(nc)>=0);});
    if(codeHit)return true;
    var hay=norm(p.nombre+" "+p.sistema+" "+p.sintomas.join(" "));
    if(q.length>=3&&hay.indexOf(q)>=0)return true;
    return toks.length>0&&toks.every(function(t){return hay.indexOf(t)>=0;});
  });
  if(!hits.length){box.innerHTML='<div class="alert warnb">Sin coincidencia en la semilla actual. Revisa el código (formato P0xxx) o prueba con los accesos rápidos de abajo.</div>';return;}
  box.innerHTML=hits.map(function(p){return '<div class="alert okb">Revisa: <button class="btn-ghost" data-goto="'+p.id+'">'+p.nombre+'</button> <span class="mono">'+p.oem+'</span> — '+p.ubicacion+'</div>';}).join('');
  box.querySelectorAll('[data-goto]').forEach(function(b){b.addEventListener('click',function(){selectPart(b.getAttribute('data-goto'),true);});});
}
document.getElementById('obdBtn').addEventListener('click',searchObd);
document.getElementById('obdQ').addEventListener('keydown',function(e){if(e.key==='Enter')searchObd();});
/* accesos rápidos: códigos presentes en la semilla + síntomas frecuentes de las fichas */
(function(){
  var chips=[];PARTS.forEach(function(p){p.obd.forEach(function(c){if(chips.indexOf(c)<0)chips.push(c);});});
  ["pedal de freno duro","fuga de refrigerante","tirones en frío","temperatura alta","olor a aceite quemado","vibración al frenar"].forEach(function(s){chips.push(s);});
  var box=document.getElementById('obdChips');
  chips.forEach(function(c){
    var b=document.createElement('button');b.type="button";b.textContent=c;
    b.addEventListener('click',function(){document.getElementById('obdQ').value=c;searchObd();});
    box.appendChild(b);
  });
})();

/* ============ IDENTIFICACIÓN ============ */
document.getElementById('idForm').addEventListener('submit',function(e){
  e.preventDefault();
  var plate=document.getElementById('plate').value.trim(),vin=document.getElementById('vin').value.trim().toUpperCase();
  var gear=document.getElementById('selGear').value;var res=document.getElementById('idResult');
  if(vin){
    if(/^WBAUF3[12]/.test(vin)) {res.className="ok";res.textContent="✓ VIN coherente con E87 118i (tipo UF31/UF32): coche piloto confirmado, motor N46B20B, cambio "+gear+".";return;}
    if(vin.length>=11){res.className="warn";res.textContent="Ese VIN no empieza por WBAUF31/32: no coincide con el E87 118i del piloto. Se mantiene cargado el coche base hasta que exista ese modelo en el catálogo.";return;}
    res.className="warn";res.textContent="VIN demasiado corto: un VIN completo tiene 17 caracteres.";return;
  }
  if(plate){
    if(/^\d{4}\s?[A-Z]{3}$/i.test(plate)){res.className="ok";res.textContent="✓ Matrícula con formato válido. Asociada en esta sesión al coche piloto: BMW E87 118i N46B20B, cambio "+gear+".";return;}
    res.className="warn";res.textContent="Formato de matrícula no reconocido (esperado: 1234 ABC).";return;
  }
  res.className="ok";res.textContent="✓ Selector manual: BMW Serie 1 (E87) 118i · N46B20B · "+gear+". Es el coche piloto cargado en el visor.";
});

/* ============ SELECCIÓN + 3D (hooks definidos tras init) ============ */
var focusPin=null;
function selectPart(id,focus){selectedId=id;renderList();renderDetail();if(focus&&focusPin)focusPin(id);if(focus&&window.innerWidth<=720){var dh=document.getElementById('detH');if(dh)dh.scrollIntoView({behavior:'smooth',block:'start'});}}
renderList();renderDetail();renderBuild();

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
focusPin=function(id){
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
var REAL_NOTE='<strong>Modelo real cargado:</strong> BMW E87 del mod de BeamNG convertido (<span class="mono">bmw-e87.glb</span>, Draco, 4,42 m de largo), con los pins de cada sistema sobre la carrocería. El botón de capó oculta el nodo <span class="mono">se87_hood</span> para ver el vano motor. Ojo con su alcance: el mod es un LCI 2007–2011 con piezas mezcladas de E81/E82/E91, así que sirve como carrocería 3D para situar los pins, pero <strong>nunca para validar referencias OEM de carrocería o faros</strong>: el catálogo sigue siendo el del Pre-LCI (UF31/UF32, N46B20B). La carrocería queda en su blanco original del mod: en el .glb no hay un material de pintura propio (los paneles comparten materiales con chasis e interior), así que teñirla mancharía también esas piezas.';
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
function loadWithDraco(url, onLoad, onError){
  var instance = createModelLoader();
  instance.loader.load(url, function(gltf){
    instance.dracoLoader.dispose();
    onLoad(gltf);
  }, undefined, function(error){
    instance.dracoLoader.dispose();
    if(onError) onError(error);
  });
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
  statusEl.textContent="Modelo real cargado: "+label+" · centrado y escalado a 4,42 m · pins activos"+(hoodNode?" · capó se87_hood separable con el botón de capó":(glbHoodNodes.length?" · capó separable detectado":" · sin capó separable por nombre: usa Rayos X para el vano"));
}
/* GLB drag & drop + file */
function loadGLB(file){
  if(!file)return;
  statusEl.textContent="Cargando "+file.name+"…";
  var url=URL.createObjectURL(file);
  loadWithDraco(url,function(gltf){
    URL.revokeObjectURL(url);
    installGLTF(gltf,file.name);
  },function(err){
    URL.revokeObjectURL(url);
    statusEl.textContent="No se pudo cargar el .glb: "+(err&&err.message?err.message:"archivo no válido");
  });
}
document.getElementById('glbFile').addEventListener('change',function(){loadGLB(this.files[0]);});
['dragover','dragleave','drop'].forEach(function(ev){stage.addEventListener(ev,function(e){e.preventDefault();stage.classList.toggle('dragover',ev==='dragover');if(ev==='drop'&&e.dataTransfer.files.length)loadGLB(e.dataTransfer.files[0]);});});
/* Modelo real incluido en el proyecto: se carga solo al abrir el visor.
   Si falla, se queda el esquema provisional y se avisa del error. */
function loadBundledModel(){
  statusEl.textContent="Cargando el modelo real del E87 (bmw-e87.glb)…";
  loadWithDraco(bundledModelUrl,function(gltf){
    installGLTF(gltf,"bmw-e87.glb");
  },function(err){
    realModel=false;
    layoutPins();
    statusEl.textContent="El modelo real no se pudo cargar · esquema provisional (no real) · pins activos";
    errBox.style.display="block";
    errBox.textContent="Error al cargar el modelo real: "+(err&&err.message?err.message:"archivo no válido")+". Se muestra el esquema provisional.";
  });
}
document.getElementById('resetModel').addEventListener('click',function(){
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
try{init3D();selectPart('vanos',false);loadBundledModel();}catch(e){errBox.style.display='block';errBox.textContent='El visor 3D no pudo arrancar: '+e.message;}
}
