import { searchObdDetailed } from "../search/obd-search.js";
import { buildCatalogIndex, searchCatalog } from "../search/catalog-search.js";
import { escapeHtml, externalLinkMarkup } from "./html-safety.js";
import { buildRetailerSearchLinks } from "../commerce/retailer-search.js";
import { evaluateBuildRules } from "../configuration/evaluate-rules.js";
import { canOfferPurchaseSearch } from "../data/evidence.js";
import { estimatePriceRange } from "../pricing/estimate.js";
import { BUILD_STATUSES, loadBuildState, saveBuildState } from "../configuration/build-storage.js";
import { REPAIR_READINESS_STEPS, getRepairReadinessProgress, normalizeRepairReadiness } from "../repairs/readiness.js";
import { getItvBuildOptions, resolveItvChangeSelection } from "../itv/build-selection.js";
import { createViewerGateState, transitionViewerGate, canActivateViewer, canCancelViewer, formatViewerProgress } from "./viewer-gate.js";
// WCO-409: aquí NO se importa three, OrbitControls, el GLB ni core3d.
// El visor vive en ./viewer.js y solo entra por import() dinámico (abajo).


export function startApplication(catalog) {
  "use strict";
  var PARTS = catalog.parts;
  var UPGRADES = catalog.upgrades;
var errBox=document.getElementById('errBox');
window.addEventListener('error',function(e){errBox.style.display='block';errBox.textContent='Error: '+(e.message||'fallo de render');});

function partById(id){for(var i=0;i<PARTS.length;i++)if(PARTS[i].id===id)return PARTS[i];return null;}
function upById(id){for(var i=0;i<UPGRADES.length;i++)if(UPGRADES[i].id===id)return UPGRADES[i];return null;}
function mid(r){return Math.round((r[0]+r[1])/2);}
function eur(n){return n.toLocaleString('es-ES')+" €";}
function itvBadge(v,txt){var status=v==="REVISAR"?"REVISAR":v;return '<span class="itv '+escapeHtml(status)+'"><span class="dot"></span>ITV · '+escapeHtml(status)+(txt?' — '+escapeHtml(txt):'')+'</span>';}
function sourcesFor(record,claim){return (record.sources||[]).filter(function(source){return (source.supports||[]).indexOf(claim)>=0;});}
function hasSourcedReference(record){return sourcesFor(record,"reference").length>0;}
function sourceMarkup(record,claim){
  var sources=sourcesFor(record,claim);
  if(!sources.length)return '<span class="small">Sin fuente registrada.</span>';
  return '<ul class="source-list">'+sources.map(function(source){return '<li>'+externalLinkMarkup(source.url,source.label)+' · consulta '+escapeHtml(source.checkedAt)+'</li>';}).join('')+'</ul>';
}
var euroFormat=new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"});
function spanishPriceSources(record){
  return sourcesFor(record,"price").filter(function(source){return source.price&&source.price.market==="ES"&&source.price.currency==="EUR";});
}
function priceEstimateMarkup(record){
  var sources=spanishPriceSources(record);
  if(!sources.length)return '<div class="price-pending"><strong>Precio orientativo en España: pendiente</strong><p>Falta un artículo comparable en una tienda española. Cuando haya muestra, daremos un rango aproximado de ±25% y lo separaremos de la compatibilidad.</p></div>';
  return sources.map(function(source){
    var price=source.price;
    var range=estimatePriceRange(price.amount,0.25);
    var type=price.productType==="genuine-bmw"?"recambio genuino BMW":price.productType==="oe-equivalent"?"equivalente OE":"aftermarket";
    var basis=price.basis==="comparable-product"?"Referencia comparable":"Oferta observada";
    return '<div class="price-estimate"><span class="small">Rango orientativo España · margen ±25% · '+escapeHtml(type)+'</span><strong>'+euroFormat.format(range[0])+' – '+euroFormat.format(range[1])+'</strong><span class="price-base">'+escapeHtml(basis)+': '+euroFormat.format(price.amount)+' · IVA '+(price.vatIncluded?"incluido":"no confirmado")+' · consulta '+escapeHtml(source.checkedAt)+'</span><p class="small">'+externalLinkMarkup(source.url,source.label)+'. El precio, stock y portes pueden cambiar; no confirma que la pieza encaje por VIN.</p></div>';
  }).join('');
}
function auditLabel(record){
  var claims=new Set();(record.sources||[]).forEach(function(source){(source.supports||[]).forEach(function(claim){claims.add(claim);});});
  if(claims.has("reference")&&claims.has("vehicle-fitment"))return "referencia y aplicación con fuentes · confirma VIN";
  if(claims.has("reference"))return "referencia con fuente · aplicación pendiente";
  if(claims.has("vehicle-fitment"))return "aplicación con fuente · referencia pendiente";
  return "pendiente de auditoría";
}
function retailerMarkup(part){
  if(!canOfferPurchaseSearch(part))return '<p class="small">Enlaces de compra ocultos: faltan fuentes de referencia y aplicación para este vehículo.</p>';
  var links=buildRetailerSearchLinks(part.oem,part.nombre);
  if(!links.length)return '<p class="small">La ficha no contiene una referencia que pueda buscarse en tiendas.</p>';
  return '<div class="retailer-links">'+links.map(function(link){return externalLinkMarkup(link.url,'Buscar '+link.reference+' en '+link.retailer,{className:'btn-ghost'});}).join('')+'</div>';
}

/* ============ CATÁLOGO ============ */
var buildStorage=null;try{buildStorage=window.localStorage;}catch{}
function restoreBuild(){
  return loadBuildState(buildStorage,catalog.vehicle.id,PARTS,UPGRADES).map(function(item){
    var record=item.kind==="pieza"?partById(item.id):upById(item.id);
    return {kind:item.kind,id:item.id,nombre:item.kind==="pieza"?record.nombre+" (serie)":record.nombre,status:item.status,repairReadiness:item.repairReadiness,precio:null,manoObra:null,itv:"REVISAR"};
  });
}
var selectedId="vanos", sysFilter="Todos", build=restoreBuild(), activePrepKey="", itvChangeSelect=null;var systems=["Todos"]; PARTS.forEach(function(p){if(systems.indexOf(p.sistema)<0)systems.push(p.sistema);});
var sysChips=document.getElementById('sysChips');
systems.forEach(function(s){
  var b=document.createElement('button');b.textContent=s;b.setAttribute('aria-pressed',s==="Todos"?"true":"false");
  b.addEventListener('click',function(){sysFilter=s;sysChips.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?"true":"false");});renderList();});
  sysChips.appendChild(b);
});
var catalogIndex=buildCatalogIndex(PARTS);
function renderList(){
  var rawQuery=document.getElementById('q').value;
  var outcome=searchCatalog(catalogIndex,rawQuery,{system:sysFilter});
  var box=document.getElementById('partList');box.innerHTML="";
  var shown=0;
  if(outcome.message){var notice=document.createElement('p');notice.className="small";notice.textContent=outcome.message;box.appendChild(notice);}
  outcome.results.forEach(function(result){shown++;
    var p=result.part;
    var b=document.createElement('button');b.className="partbtn";b.setAttribute('aria-current',p.id===selectedId?"true":"false");
    b.innerHTML='<span class="nm">'+escapeHtml(p.n)+'. '+escapeHtml(p.nombre)+'</span><span class="ref mono">'+escapeHtml(result.displayReference)+'</span> · <span class="ref">'+escapeHtml(p.sistema)+' · '+escapeHtml(auditLabel(p))+(rawQuery.trim()?' · '+escapeHtml(result.explanation):'')+'</span>';
    b.addEventListener('click',function(){selectPart(p.id,true);});
    box.appendChild(b);
  });
  document.getElementById('catCount').textContent=shown+" de "+PARTS.length+" piezas"+(sysFilter!=="Todos"?" · sistema "+sysFilter:"")+(rawQuery.trim()?" · con ese criterio":"");
}
document.getElementById('q').addEventListener('input',renderList);

/* ============ FICHA ============ */
function diffDots(d){var level=Math.max(0,Math.min(5,Number(d)||0));var s='<span class="diff" aria-label="Dificultad '+level+' de 5">';for(var i=1;i<=5;i++)s+='<i class="'+(i<=level?'on':'')+'"></i>';return s+'</span>';}
function renderDetail(){
  var p=partById(selectedId); if(!p)return;
  var ups=UPGRADES.filter(function(u){return u.pieza===p.id;});
  var sourcedReference=sourcesFor(p,"reference").length>0;
  var h='<h3 style="font-size:22px">'+escapeHtml(p.n)+'. '+escapeHtml(p.nombre)+'</h3>';
  h+='<p style="margin:5px 0"><span class="mono" style="font-weight:600;font-size:16px">'+escapeHtml(sourcedReference?p.oem:"Referencia pendiente de auditar")+'</span></p>';
  h+=itvBadge("REVISAR","no hay dictamen de homologación registrado para esta combinación");
  h+='<div class="data-warning"><strong>Compatibilidad pendiente de confirmar.</strong> Una referencia o una búsqueda por matrícula no confirma por sí sola el ajuste a este coche. Comprueba los últimos 7 caracteres del VIN en un catálogo BMW y compara la referencia de la pieza antigua.</div>';
  h+='<dl class="kv"><dt>Sistema</dt><dd>'+escapeHtml(p.sistema)+'</dd><dt>Ubicación</dt><dd>'+escapeHtml(p.ubicacion)+' <span class="small">(aproximada; sin plano de reparación verificado)</span></dd><dt>Referencia</dt><dd>'+sourceMarkup(p,"reference")+'</dd><dt>Aplicación</dt><dd>'+sourceMarkup(p,"vehicle-fitment")+'<span class="small">La aplicación del catálogo aún debe confirmarse con el VIN del vehículo.</span></dd></dl>';
  if((p.obd||[]).length)h+='<p class="small"><strong>Códigos OBD de la semilla:</strong> <span class="mono">'+escapeHtml(p.obd.join(' · '))+'</span></p>';
  h+='<p class="small">Síntomas de la semilla: '+escapeHtml((p.sintomas||[]).join(', '))+' · sirven para orientar una búsqueda, no para confirmar un diagnóstico.</p>';
  h+='<h3>Ruta para cambiar esta pieza</h3><ol class="next-steps"><li><strong>Confirma la referencia</strong><span>Compara el número de la pieza antigua con el catálogo y la ficha.</span></li><li><strong>Confirma el ajuste</strong><span>Usa el VIN en un catálogo BMW y comprueba la fecha de fabricación y variante.</span></li><li><strong>Prepara el trabajo</strong><span>Consigue el procedimiento de taller aplicable, herramientas y pares de apriete antes de desmontar.</span></li></ol>';
  h+='<h3>Precio y búsquedas en tienda</h3>'+priceEstimateMarkup(p)+'<p class="small">Las búsquedas de AUTODOC y Amazon pueden devolver recambio aftermarket y no confirman compatibilidad. Verifica el OEM exacto y el VIN antes de comprar.</p>'+retailerMarkup(p);
  h+='<h3>Guía de reparación</h3><p class="data-warning">Todavía no hay instrucciones de desmontaje, pares de apriete, tiempos ni lista de herramientas vinculados a un manual de taller verificable para este perfil. No uses los valores heredados como instrucciones de reparación.</p>';
  h+='<p class="small">Verificación externa: <a href="https://www.realoem.com/bmw/en/select" target="_blank" rel="noopener noreferrer">catálogo BMW por número de bastidor (últimos 7 caracteres)</a> · <a href="https://www.b-parts.com/es/faqs/el-recambio" target="_blank" rel="noopener noreferrer">por qué una búsqueda por matrícula no garantiza la compatibilidad</a>.</p>';
  h+='<div class="detail-actions"><button class="btn" id="addPartBtn">Añadir recambio a mi build</button></div>';
  if(ups.length){
    h+='<h3 style="margin-top:14px">Modificaciones propuestas para esta pieza</h3>';
    ups.forEach(function(u){
      h+='<div class="upcard" style="margin-top:7px"><strong>'+escapeHtml(u.nombre)+'</strong>'+priceEstimateMarkup(u)+'<p class="small">Rendimiento, compatibilidad e ITV se evalúan aparte.</p>'+itvBadge("REVISAR","consulta la documentación del kit y una estación ITV antes de montarlo")+'<div class="detail-actions"><button class="btn-ghost" data-addup="'+escapeHtml(u.id)+'">Añadir a mi build (pendiente de validar)</button></div></div>';
    });
  }
  document.getElementById('detail').innerHTML=h;
  var ab=document.getElementById('addPartBtn');
  if(ab)ab.addEventListener('click',function(){flashBtn(ab,addToBuild({kind:"pieza",id:p.id,nombre:p.nombre+" (serie)",precio:null,manoObra:null,itv:"REVISAR"}));});
  document.querySelectorAll('[data-addup]').forEach(function(b){b.addEventListener('click',function(){var u=upById(b.getAttribute('data-addup'));flashBtn(b,addToBuild({kind:"upgrade",id:u.id,nombre:u.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null}));});});
}

/* ============ BUILD ============ */
function addToBuild(item){
  for(var i=0;i<build.length;i++)if(build[i].id===item.id&&build[i].kind===item.kind){renderBuild();return false;}
  if(!BUILD_STATUSES.includes(item.status))item.status="planned";
  build.push(item);renderBuild();return true;
}
function flashBtn(btn,added){
  if(!btn)return;var old=btn.textContent;btn.textContent=added?"Añadido ✓":"Ya está en tu build";
  setTimeout(function(){btn.textContent=old;},1400);
}
function compatAlerts(){
  return evaluateBuildRules(catalog.compatibilityRules,build,catalog.vehicle.id);
}
function worstItv(){return "REVISAR";}
function renderBuild(){
  var box=document.getElementById('buildBody');
  build.forEach(function(item){if(!BUILD_STATUSES.includes(item.status))item.status="planned";});
  if(!build.length){box.innerHTML='<p class="small">Build vacía. Añade recambios desde la ficha o upgrades desde el simulador, o carga un preset.</p>';}
  else{
    var statusLabels={planned:"Planificada",purchased:"Comprada",installed:"Montada"};
    var h='<table class="build"><tr><th>Elemento</th><th>Estado</th><th class="n">Precio ES</th><th></th></tr>';
    build.forEach(function(b,i){
      var options=BUILD_STATUSES.map(function(status){return '<option value="'+status+'"'+(b.status===status?' selected':'')+'>'+statusLabels[status]+'</option>';}).join('');
      h+='<tr><td>'+escapeHtml(b.nombre)+'<button type="button" class="build-itv-link" data-itv-build="'+i+'" aria-label="Preparar consulta ITV para '+escapeHtml(b.nombre)+'">Preparar consulta ITV</button></td><td><select class="build-status" data-state="'+i+'" aria-label="Estado de '+escapeHtml(b.nombre)+'">'+options+'</select><span class="small build-itv-state">ITV por revisar</span></td><td class="n">'+buildItemPriceMarkup(b)+'</td><td class="n"><button class="btn-ghost" data-rm="'+i+'" aria-label="Quitar '+escapeHtml(b.nombre)+'">✕</button></td></tr>';
    });
    h+='</table>';box.innerHTML=h;
    box.querySelectorAll('[data-rm]').forEach(function(btn){btn.addEventListener('click',function(){build.splice(parseInt(btn.getAttribute('data-rm'),10),1);renderBuild();});});
    box.querySelectorAll('[data-state]').forEach(function(select){select.addEventListener('change',function(){build[parseInt(select.getAttribute('data-state'),10)].status=select.value;renderBuild();});});
    box.querySelectorAll('[data-itv-build]').forEach(function(button){button.addEventListener('click',function(){prepareItvForBuildItem(parseInt(button.getAttribute('data-itv-build'),10));});});
  }
  refreshItvBuildOptions();
  renderRepairPrep();
  var totalEstimate=build.reduce(function(total,item){var range=buildItemPriceRange(item);if(!range)return total;return {low:total.low+range[0],high:total.high+range[1],count:total.count+1};},{low:0,high:0,count:0});
  var missingPrices=build.length-totalEstimate.count;
  var diyText=totalEstimate.count?euroFormat.format(totalEstimate.low)+' – '+euroFormat.format(totalEstimate.high)+' aprox. (±25%)':'Sin estimaciones españolas';
  if(missingPrices&&totalEstimate.count)diyText='Parcial: '+diyText+' · faltan '+missingPrices;
  document.getElementById('totDiy').textContent=build.length?diyText:"Pendiente";
  document.getElementById('totTaller').textContent=build.length?"Pendiente de tarifas de taller en España":"Pendiente";
  document.getElementById('buildItv').innerHTML=build.length?itvBadge("REVISAR","la web no determina si esta configuración es legal"):'<span class="small">Sin elementos todavía.</span>';
  var hl=document.getElementById('homoLine');
  hl.textContent=build.length?"Confirma cada modificación con el Manual de Reformas vigente y una estación ITV. No hay costes de homologación verificados para estos elementos.":"";
  var alerts=compatAlerts();
  var cb=document.getElementById('compatBox');
  cb.innerHTML=alerts.length?alerts.map(function(rule){
    var rec=rule.recommendation;
    var replacement=rec.replacement;
    var targetName=buildItemName(rec.target);
    var replacementName=replacement?buildItemName(replacement):"";
    var action=rec.action==="remove"||rec.action==="replace"?'<button class="btn-ghost" data-rule-action="'+escapeHtml(rule.id)+'">'+(rec.action==="remove"?"Quitar "+escapeHtml(targetName):"Sustituir "+escapeHtml(targetName)+" por "+escapeHtml(replacementName))+'</button>':'';
    var sources=(rule.sources||[]).map(function(source){return '<li>'+externalLinkMarkup(source.url,source.label)+' · consultada '+escapeHtml(source.checkedAt)+'</li>';}).join('');
    var typeLabel={incompatible:"Incompatibilidad",replaces:"Sustitución",requires:"Requisito",alternative:"Alternativa"}[rule.type]||"Regla";
    return '<div class="alert warnb"><strong>'+typeLabel+'</strong><p>'+escapeHtml(rule.explanation)+'</p><p><strong>Recomendación:</strong> '+escapeHtml(rec.text)+(replacementName?' <span>Elemento propuesto: '+escapeHtml(replacementName)+'.</span>':'')+'</p>'+action+'<ul class="source-list">'+sources+'</ul></div>';
  }).join(''):(build.length?'<div class="alert warnb">Compatibilidad sin evaluar: no hay reglas con fuente para esta combinación. Confirma el ajuste por VIN antes de comprar o montar.</div>':'');
  cb.querySelectorAll('[data-rule-action]').forEach(function(btn){btn.addEventListener('click',function(){applyCompatibilityRule(btn.getAttribute('data-rule-action'));});});
  var saveNotice=document.getElementById('buildSaveState');
  var saved=saveBuildState(buildStorage,catalog.vehicle.id,build);
  if(saveNotice)saveNotice.textContent=saved?"Build guardada en este navegador; no se envía al servidor.":"No se pudo guardar en este navegador. Descarga el resumen antes de salir.";
}
function buildItemKey(item){return item.kind+":"+item.id;}
function renderRepairPrep(){
  var panel=document.getElementById("repairPrep");
  if(!panel)return;
  if(!build.length){panel.hidden=true;panel.innerHTML="";activePrepKey="";return;}
  var keys=build.map(buildItemKey);
  if(keys.indexOf(activePrepKey)<0)activePrepKey=keys[0];
  var current=build.find(function(item){return buildItemKey(item)===activePrepKey;});
  if(!current){panel.hidden=true;return;}
  current.repairReadiness=normalizeRepairReadiness(current.repairReadiness);
  var progress=getRepairReadinessProgress(current.repairReadiness);
  var options=build.map(function(item){var key=buildItemKey(item);return '<option value="'+escapeHtml(key)+'"'+(key===activePrepKey?' selected':'')+'>'+escapeHtml(item.nombre)+'</option>';}).join('');
  var checks=REPAIR_READINESS_STEPS.map(function(step){return '<label class="repair-check"><input type="checkbox" data-repair-check="'+step.id+'"'+(current.repairReadiness[step.id]?' checked':'')+'><span>'+escapeHtml(step.label)+'</span></label>';}).join('');
  panel.hidden=false;
  panel.innerHTML='<h3 id="repairPrepTitle">Preparar antes de reparar</h3><p class="small">Lista previa para organizar el trabajo. No contiene instrucciones de desmontaje ni confirma compatibilidad.</p><label for="repairPrepItem">Elemento de la build</label><select id="repairPrepItem">'+options+'</select><fieldset class="repair-checklist"><legend>Comprueba antes de empezar</legend>'+checks+'</fieldset><p class="repair-progress" role="status">Comprobaciones marcadas por ti: '+progress.completed+' de '+progress.total+'.</p><p class="data-warning"><strong>No empieces sin un procedimiento de taller aplicable a esta variante.</strong> Las marcas son una nota personal: WebCocheOEM no verifica el VIN, la pieza, la seguridad ni el procedimiento. Si falta información o equipo, consulta a un profesional.</p>';
  panel.querySelector("#repairPrepItem").addEventListener("change",function(){activePrepKey=this.value;renderRepairPrep();});
  panel.querySelectorAll("[data-repair-check]").forEach(function(input){input.addEventListener("change",function(){
    var item=build.find(function(candidate){return buildItemKey(candidate)===activePrepKey;});
    if(!item)return;
    item.repairReadiness=normalizeRepairReadiness(item.repairReadiness);
    item.repairReadiness[input.getAttribute("data-repair-check")]=input.checked;
    renderBuild();
  });});
}
function buildItemName(reference){
  var source=reference.kind==="pieza"?partById(reference.id):upById(reference.id);
  return source?source.nombre:"elemento no disponible";
}
function buildItemRecord(item){return item.kind==="pieza"?partById(item.id):upById(item.id);}
function buildItemPriceRange(item){
  var record=buildItemRecord(item);
  var ranges=(record?spanishPriceSources(record):[]).map(function(source){return estimatePriceRange(source.price.amount,0.25);});
  if(!ranges.length)return null;
  return ranges.reduce(function(total,range){return [Math.min(total[0],range[0]),Math.max(total[1],range[1])];},ranges[0]);
}
function buildItemPriceMarkup(item){
  var range=buildItemPriceRange(item);
  return range?'<span class="build-price">'+euroFormat.format(range[0])+'–'+euroFormat.format(range[1])+'<small>±25%</small></span>':'<span class="small">pendiente</span>';
}
function buildItemFromReference(reference){
  if(reference.kind==="pieza"){
    var part=partById(reference.id);
    return part?{kind:"pieza",id:part.id,nombre:part.nombre+" (serie)",precio:null,manoObra:null,itv:"REVISAR"}:null;
  }
  var upgrade=upById(reference.id);
  return upgrade?{kind:"upgrade",id:upgrade.id,nombre:upgrade.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null}:null;
}
function applyCompatibilityRule(ruleId){
  var rule=(catalog.compatibilityRules||[]).find(function(candidate){return candidate.id===ruleId;});
  if(!rule)return;
  var target=rule.recommendation.target;
  if(!build.some(function(item){return item.kind===target.kind&&item.id===target.id;}))return;
  build=build.filter(function(item){return !(item.kind===target.kind&&item.id===target.id);});
  if(rule.recommendation.action==="replace"&&rule.recommendation.replacement){
    var replacement=buildItemFromReference(rule.recommendation.replacement);
    if(replacement&&!build.some(function(item){return item.kind===replacement.kind&&item.id===replacement.id;}))build.push(replacement);
  }
  renderBuild();
}
document.getElementById('clearBuild').addEventListener('click',function(){build=[];renderBuild();});
document.getElementById('dlBuild').addEventListener('click',function(){
  if(!build.length){flashBtn(this,false);return;}
  var lines=["WebCocheOEM — Mi build","BMW Serie 1 (E87) 118i · N46B20B · Pre-LCI (UF31/UF32)","Fecha: "+new Date().toLocaleDateString('es-ES'),""];
  var statusLabels={planned:"planificada",purchased:"comprada",installed:"montada"};
  build.forEach(function(b){var range=buildItemPriceRange(b);var readiness=getRepairReadinessProgress(b.repairReadiness);lines.push("- "+b.nombre+" · estado "+(statusLabels[b.status]||"planificada")+" · precio ES "+(range?euroFormat.format(range[0])+"–"+euroFormat.format(range[1])+" aprox. (±25%)":"pendiente")+" · preparación anotada: "+readiness.completed+"/"+readiness.total+" (no validada por la web) · compatibilidad/ITV pendiente");});
  var totals=build.reduce(function(total,item){var range=buildItemPriceRange(item);return range?{low:total.low+range[0],high:total.high+range[1],count:total.count+1}:total;},{low:0,high:0,count:0});
  lines.push("","Total parcial de recambios España: "+(totals.count?euroFormat.format(totals.low)+"–"+euroFormat.format(totals.high)+" aprox. (±25%)":"pendiente")+".","Las estimaciones no incluyen portes ni mano de obra; la compatibilidad y legalidad deben confirmarse para el VIN/configuración exactos.","La build se guarda en el navegador; no contiene VIN ni matrícula.");
  var blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download="build-webcocheoem-e87.txt";document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  flashBtn(this,true);
});
document.querySelectorAll('[data-preset]').forEach(function(b){b.addEventListener('click',function(){
  var k=b.getAttribute('data-preset');build=[];
  if(k==="calle"){["up-panel","up-frenos"].forEach(function(id){var u=upById(id);build.push({kind:"upgrade",id:u.id,nombre:u.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null});});}
  if(k==="mant"){["filtro","tapa","termostato"].forEach(function(id){var p=partById(id);build.push({kind:"pieza",id:p.id,nombre:p.nombre+" (serie)",precio:null,manoObra:null,itv:"REVISAR"});});}
  if(k==="homo"){["up-roscada","up-stage1"].forEach(function(id){var u=upById(id);build.push({kind:"upgrade",id:u.id,nombre:u.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null});});}
  renderBuild();
});});

/* ============ UPGRADES GRID ============ */
var ug=document.getElementById('upGrid');
UPGRADES.forEach(function(u){
  var d=document.createElement('div');d.className="upcard";
  d.innerHTML='<h3>'+escapeHtml(u.nombre)+'</h3><span class="small">Sobre: '+escapeHtml(u.pieza?((partById(u.pieza)||{}).nombre||'sin ficha en la semilla'):(u.piezaTxt||'sin ficha en la semilla'))+'</span>'+priceEstimateMarkup(u)+'<p class="small">Rendimiento, compatibilidad e ITV se evalúan aparte. Un filtro universal no es automáticamente compatible con el E87.</p>'+itvBadge("REVISAR","revisa ficha del componente y homologación aplicable")+'<div class="detail-actions"><button class="btn-ghost">Añadir a la build (pendiente de validar)</button></div>';
  d.querySelector('button').addEventListener('click',function(){var btn=this;flashBtn(btn,addToBuild({kind:"upgrade",id:u.id,nombre:u.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null}));});
  ug.appendChild(d);
});

/* ============ OBD / SÍNTOMAS ============ */
function searchObd(){
  var raw=document.getElementById('obdQ').value;
  var box=document.getElementById('obdResult');
  if(!raw.trim()){box.innerHTML="";return;}
  var outcome=searchObdDetailed(raw,PARTS);
  var warnings=outcome.warnings.map(function(w){return '<div class="alert warnb">'+escapeHtml(w)+'</div>';}).join('');
  if(!outcome.results.length){box.innerHTML=warnings+'<div class="alert warnb">'+escapeHtml(outcome.message)+'</div>';return;}
  box.innerHTML=warnings+outcome.results.map(function(result){var p=result.part;return '<div class="alert warnb">Coincidencia orientativa de la semilla ('+escapeHtml(result.explanation)+'): <button class="btn-ghost" data-goto="'+escapeHtml(p.id)+'">'+escapeHtml(p.nombre)+'</button> <span class="mono">'+escapeHtml(hasSourcedReference(p)?p.oem:"referencia pendiente de auditar")+'</span> — confirma la aplicación con el VIN antes de comprar o reparar.</div>';}).join('');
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
  var res=document.getElementById('idResult');
  res.className="warn";
  res.textContent="Perfil manual activo: BMW E87 118i Pre-LCI N46B20B, UF31/UF32, 5 puertas. La compatibilidad final de piezas debe confirmarse por VIN en el catálogo BMW.";
});

/* ============ PREPARAR CONSULTA ITV ============ */
itvChangeSelect=document.getElementById('itvChange');
function refreshItvBuildOptions(){
  if(!itvChangeSelect)return;
  var selected=itvChangeSelect.value;
  itvChangeSelect.querySelectorAll('[data-build-option]').forEach(function(option){option.remove();});
  getItvBuildOptions(build).forEach(function(entry){
    var option=document.createElement('option');
    option.value=entry.value;option.textContent=entry.label;option.setAttribute('data-build-option','true');
    itvChangeSelect.insertBefore(option,itvChangeSelect.querySelector('option[value="other"]'));
  });
  itvChangeSelect.value=selected;
  if(itvChangeSelect.value!==selected)itvChangeSelect.value="";
}
var itvBuildPrompt="";
function prepareItvForBuildItem(index){
  var item=build[index];if(!item||!itvChangeSelect)return;
  refreshItvBuildOptions();
  itvChangeSelect.value="build:"+buildItemKey(item);
  if(!resolveItvChangeSelection(itvChangeSelect.value,build,UPGRADES))return;
  var description=document.getElementById('itvDescription');
  var prompt="Quiero confirmar si la instalación o sustitución de "+item.nombre+" requiere una consulta ITV para este vehículo.";
  if(!description.value.trim()||description.value===itvBuildPrompt){description.value=prompt;itvBuildPrompt=prompt;}
  itvDraftValue="";document.getElementById('itvDraft').hidden=true;
  var section=document.getElementById('itv');
  var reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'start'});
  itvChangeSelect.focus({preventScroll:true});
}
UPGRADES.forEach(function(upgrade){
  var option=document.createElement('option');
  option.value=upgrade.id;
  option.textContent=upgrade.nombre;
  itvChangeSelect.insertBefore(option,itvChangeSelect.querySelector('option[value="other"]'));
});
refreshItvBuildOptions();
var itvDraftValue="";
document.getElementById('itvQueryForm').addEventListener('submit',function(e){
  e.preventDefault();
  var selected=itvChangeSelect.value;
  var selectedChange=resolveItvChangeSelection(selected,build,UPGRADES);
  var changeName=selectedChange?selectedChange.item.nombre:"Otra modificación";
  var brand=document.getElementById('itvBrand').value.trim();
  var reference=document.getElementById('itvReference').value.trim();
  var description=document.getElementById('itvDescription').value.trim();
  var docs=Array.from(document.querySelectorAll('input[name="itvDocs"]:checked')).map(function(input){return input.value;});
  var lines=[
    "CONSULTA PREVIA SOBRE UNA MODIFICACIÓN — WebCocheOEM",
    "Fecha de preparación: "+new Date().toLocaleDateString('es-ES'),
    "Vehículo indicado: BMW Serie 1 E87 118i Pre-LCI · N46B20B · UF31/UF32 · 5 puertas",
    "Identificación manual: confirmar variante y aplicación por VIN con la estación ITV o el servicio consultado.",
    "",
    "Cambio: "+changeName,
    "Marca: "+(brand||"no indicada"),
    "Referencia/modelo: "+(reference||"no indicado"),
    "Descripción del cambio respecto al vehículo de serie:",
    description,
    "",
    "Documentación disponible: "+(docs.length?docs.join("; "):"no he indicado documentación disponible"),
    "",
    "Preguntas para la estación ITV o el servicio de homologación:",
    "1. ¿Este cambio concreto se considera reforma para esta variante y qué código del Manual de Reformas se aplica?",
    "2. ¿Qué documentación, certificados y agentes intervinientes exige este caso?",
    "3. ¿Se necesita proyecto, informe de conformidad, certificado de taller u otra documentación?",
    "4. ¿Cuándo debe inspeccionarse y qué anotación, si alguna, corresponde en la documentación del vehículo?",
    "",
    "Fuentes oficiales para comprobar la versión vigente:",
    "Manual de Reformas: https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/homologacion-vehiculos.aspx",
    "Procedimiento ITV: https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/inspeccion-tecnica-vehiculos.aspx",
    "",
    "Este resumen organiza una consulta; no es un dictamen de legalidad ni sustituye la confirmación de la variante, el componente y la documentación aplicable."
  ];
  itvDraftValue=lines.join("\n");
  document.getElementById('itvDraftText').textContent=itvDraftValue;
  document.getElementById('itvDraft').hidden=false;
  document.getElementById('itvDraftStatus').textContent="Se generó en este navegador; no se ha enviado ni guardado en un servidor.";
});
document.getElementById('copyItvDraft').addEventListener('click',function(){
  var status=document.getElementById('itvDraftStatus');
  if(!itvDraftValue)return;
  if(!navigator.clipboard||!navigator.clipboard.writeText){status.textContent="No se pudo usar el portapapeles. Puedes seleccionar el texto o descargar el resumen.";return;}
  navigator.clipboard.writeText(itvDraftValue).then(function(){status.textContent="Resumen copiado al portapapeles.";}).catch(function(){status.textContent="No se pudo copiar. Puedes seleccionar el texto o descargar el resumen.";});
});
document.getElementById('downloadItvDraft').addEventListener('click',function(){
  if(!itvDraftValue)return;
  var blob=new Blob([itvDraftValue],{type:"text/plain;charset=utf-8"});
  var url=URL.createObjectURL(blob);
  var link=document.createElement('a');link.href=url;link.download="consulta-itv-webcocheoem-e87.txt";document.body.appendChild(link);link.click();link.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},2000);
  document.getElementById('itvDraftStatus').textContent="Resumen descargado en este dispositivo.";
});

/* ============ SELECCIÓN (sin 3D hasta activar el visor) ============ */
function selectPart(id,focus){selectedId=id;renderList();renderDetail();if(focus&&viewerApi)viewerApi.focusPin(id);if(focus&&window.innerWidth<=720){var dh=document.getElementById('detH');if(dh)dh.scrollIntoView({behavior:'smooth',block:'start'});}}
renderList();renderDetail();renderBuild();

/* ============ VISOR 3D · CARGA DIFERIDA (WCO-409) ============
   Three.js, src/ui/viewer.js y el GLB (2.468.864 B) solo se descargan al
   acercarse a la sección 05 (IntersectionObserver) o al activar el visor.
   Catálogo, OBD, build e ITV ya están renderizados antes de este bloque y
   no dependen de WebGL: si el visor falla, siguen operativos. */
var viewerSection=document.getElementById('visor3d');
var viewerGateEl=document.getElementById('viewerGate');
var viewerActivateBtn=document.getElementById('viewerActivate');
var viewerGateNote=document.getElementById('viewerGateNote');
var viewerLoadBar=document.getElementById('viewerLoadBar');
var viewerProgressEl=document.getElementById('viewerProgress');
var viewerProgressText=document.getElementById('viewerProgressText');
var viewerCancelBtn=document.getElementById('viewerCancel');
var viewerRetryBtn=document.getElementById('viewerRetry');
var viewerStatusEl=document.getElementById('stageStatus');
var gateState=createViewerGateState();
var viewerApi=null;
var viewerAbort=null;
var viewerActivationToken=0;
var pendingViewerIntent=null;
var pendingViewerFile=null;

function renderViewerGate(){
  var loading=gateState.status==="loading-viewer"||gateState.status==="loading-model";
  // La puerta solo tapa el escenario sin escena (idle/error/cancelado/
  // cargando visor); con esquema provisional el canvas queda usable y el
  // reintento vive en la barra inferior.
  if(viewerGateEl)viewerGateEl.style.display=(gateState.status==="idle"||gateState.status==="error"||gateState.status==="cancelled"||gateState.status==="loading-viewer")?"flex":"none";
  if(viewerActivateBtn){
    viewerActivateBtn.disabled=loading;
    viewerActivateBtn.textContent=gateState.status==="idle"?"Activar visor 3D":
      gateState.status==="provisional"?"Reintentar carga del modelo":
      loading?"Cargando…":"Reintentar visor 3D";
  }
  if(viewerLoadBar)viewerLoadBar.style.display=(loading||gateState.status==="provisional")?"flex":"none";
  if(viewerProgressEl)viewerProgressEl.style.display=loading?"":"none";
  if(viewerCancelBtn)viewerCancelBtn.hidden=!canCancelViewer(gateState);
  if(viewerRetryBtn)viewerRetryBtn.hidden=gateState.status!=="provisional";
  if(viewerProgressEl){
    var progress=gateState.progress;
    if(progress&&progress.ratio!==null){viewerProgressEl.value=Math.round(progress.ratio*100);viewerProgressEl.max=100;}
    else{viewerProgressEl.removeAttribute('value');}
  }
  if(viewerProgressText)viewerProgressText.textContent=formatViewerProgress(gateState);
}
function setGate(event){gateState=transitionViewerGate(gateState,event);renderViewerGate();}
function viewerNote(text){if(viewerGateNote)viewerGateNote.textContent=text;}
function onViewerProgress(progress){setGate({type:"PROGRESS",progress:progress});}

function webglAvailable(){
  try{
    var canvas=document.createElement('canvas');
    var context=canvas.getContext('webgl2')||canvas.getContext('webgl');
    if(!context)return false;
    var lose=context.getExtension&&context.getExtension('WEBGL_lose_context');
    if(lose)lose.loseContext();
    return true;
  }catch(e){return false;}
}

function failViewer(errorKind,message){
  setGate({type:"VIEWER_FAILED",errorKind:errorKind});
  viewerNote(message);
  if(viewerStatusEl)viewerStatusEl.textContent=message;
  if(errBox){errBox.style.display='block';errBox.textContent=message;}
}

function trackModelPromise(promise,token){
  return promise.then(function(){
    if(token!==viewerActivationToken)return;
    setGate({type:"MODEL_READY"});
    viewerNote("");
  }).catch(function(error){
    if(token!==viewerActivationToken)return;
    // El visor ya pintó la causa en stageStatus y dejó el esquema
    // provisional con pins; aquí solo se refleja el estado de la puerta.
    setGate({type:"MODEL_FAILED",errorKind:error&&error.kind?error.kind:"unknown"});
    viewerNote("El modelo real no se cargó. Puedes reintentar o seguir con el esquema provisional; el resto de la página sigue operativo.");
  });
}

function activateViewer(){
  if(!canActivateViewer(gateState))return;
  if(viewerApi){
    // Escena viva con esquema provisional: reintentar solo el modelo.
    var retryToken=++viewerActivationToken;
    viewerAbort=new AbortController();
    setGate({type:"ACTIVATE"});
    trackModelPromise(viewerApi.loadBundledModel({signal:viewerAbort.signal,onProgress:onViewerProgress}),retryToken);
    return;
  }
  if(!webglAvailable()){
    setGate({type:"ACTIVATE"});
    failViewer("webgl","Este navegador no pudo crear el contexto WebGL del visor. El catálogo, OBD e ITV siguen operativos sin el 3D.");
    return;
  }
  var token=++viewerActivationToken;
  viewerAbort=new AbortController();
  setGate({type:"ACTIVATE"});
  viewerNote("Descargando el visor 3D…");
  // Import dinámico: Vite separa viewer.js + Three.js en un chunk que el
  // navegador no descarga hasta esta llamada. Cancelar durante el import
  // descarta el resultado (no se crea la escena ni se descarga el GLB);
  // el chunk en sí puede terminar de llegar a la caché del navegador.
  import("./viewer.js").then(function(viewerModule){
    if(token!==viewerActivationToken)return null;
    var api=viewerModule.startViewer({
      parts:PARTS,
      selectedId:selectedId,
      onSelectPart:function(id){selectPart(id,true);},
      signal:viewerAbort.signal,
      onProgress:onViewerProgress,
      pendingFile:pendingViewerFile,
      initialIntent:pendingViewerIntent
    });
    pendingViewerFile=null;
    pendingViewerIntent=null;
    viewerApi=api;
    setGate({type:"VIEWER_READY"});
    viewerNote("");
    return trackModelPromise(api.modelPromise,token);
  }).catch(function(error){
    if(token!==viewerActivationToken)return;
    viewerApi=null;
    var kind=error&&error.kind?error.kind:"chunk";
    failViewer(kind,kind==="webgl"?"Este navegador no pudo crear el contexto WebGL del visor. El catálogo, OBD e ITV siguen operativos sin el 3D.":"No se pudo descargar o arrancar el visor 3D. El catálogo, OBD e ITV siguen operativos; puedes reintentarlo.");
  });
}

function cancelViewerLoad(){
  if(!canCancelViewer(gateState))return;
  viewerActivationToken++;
  if(viewerAbort)viewerAbort.abort();
  setGate({type:"CANCEL"});
  if(gateState.status==="cancelled"){
    viewerNote("Carga del visor cancelada antes de descargar el modelo. El catálogo, OBD e ITV siguen operativos.");
    if(viewerStatusEl)viewerStatusEl.textContent="Visor 3D en pausa. Actívalo cuando quieras ver el coche.";
  }else{
    viewerNote("Carga del modelo cancelada. Esquema provisional con pins activos.");
  }
}

if(viewerActivateBtn)viewerActivateBtn.addEventListener('click',activateViewer);
if(viewerCancelBtn)viewerCancelBtn.addEventListener('click',cancelViewerLoad);
if(viewerRetryBtn)viewerRetryBtn.addEventListener('click',activateViewer);

/* Acercarse a la sección 05 activa el visor; no llegar = no descargar.
   Con ahorro de datos del navegador se exige pulsación expresa. */
var saveData=!!(navigator.connection&&navigator.connection.saveData);
if(viewerSection&&"IntersectionObserver" in window&&!saveData){
  var viewerObserver=new IntersectionObserver(function(entries){
    if(entries.some(function(entry){return entry.isIntersecting;})){
      viewerObserver.disconnect();
      activateViewer();
    }
  },{rootMargin:"600px 0px",threshold:0});
  viewerObserver.observe(viewerSection);
}else if(saveData){
  viewerNote("Ahorro de datos activo: el visor 3D (modelo de 2,47 MB) solo se descargará si pulsas «Activar visor 3D».");
}

/* Controles del visor antes de cargarlo: registran la intención y activan.
   Con la escena viva, viewer.js ya tiene sus propios listeners. */
if(viewerSection){
  viewerSection.addEventListener('click',function(event){
    if(viewerApi)return;
    var button=event.target.closest?event.target.closest('.viewbar button'):null;
    if(button){
      pendingViewerIntent=pendingViewerIntent||{};
      if(button.getAttribute('data-view'))pendingViewerIntent.view=button.getAttribute('data-view');
      if(button.id==="hoodBtn")pendingViewerIntent.hood=true;
      if(button.id==="liftBtn")pendingViewerIntent.lift=true;
      if(button.id==="xrayBtn")pendingViewerIntent.xray=true;
      if(button.id==="rotBtn")pendingViewerIntent.rot=true;
      activateViewer();
      return;
    }
    if(event.target.id==="resetModel"){
      if(gateState.status==="loading-viewer")cancelViewerLoad();
      else if(viewerStatusEl)viewerStatusEl.textContent="Esquema provisional (no real) · el visor aún no se ha descargado";
    }
  });
  var glbFileInput=document.getElementById('glbFile');
  if(glbFileInput)glbFileInput.addEventListener('change',function(){
    if(viewerApi||!this.files||!this.files[0])return;
    pendingViewerFile=this.files[0];
    activateViewer();
  });
  var stageEl=document.getElementById('stage');
  if(stageEl){
    stageEl.addEventListener('dragover',function(event){if(!viewerApi)event.preventDefault();});
    stageEl.addEventListener('drop',function(event){
      if(viewerApi||!event.dataTransfer||!event.dataTransfer.files.length)return;
      event.preventDefault();
      pendingViewerFile=event.dataTransfer.files[0];
      activateViewer();
    });
  }
}
renderViewerGate();
}
