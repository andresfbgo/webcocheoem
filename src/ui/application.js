import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import bundledModelUrl from "../../models/bmw-e87.glb?url";
import { createModelLoader } from "../core3d/model-loader.js";
import { searchObdCatalog } from "../search/obd-search.js";
import { normalizeObdText } from "../search/normalize.js";
import { buildRetailerSearchLinks } from "../commerce/retailer-search.js";
import { evaluateBuildRules } from "../configuration/evaluate-rules.js";
import { canOfferPurchaseSearch } from "../data/evidence.js";
import { estimatePriceRange } from "../pricing/estimate.js";
import { BUILD_STATUSES, loadBuildState, saveBuildState } from "../configuration/build-storage.js";
import { normalizeLaborQuote, summarizeBuildBudget } from "../configuration/build-budget.js";
import { REPAIR_READINESS_STEPS, getRepairReadinessProgress, normalizeRepairReadiness } from "../repairs/readiness.js";
import { getItvBuildOptions, resolveItvChangeSelection } from "../itv/build-selection.js";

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
function itvBadge(v,txt){var status=v==="REVISAR"?"REVISAR":v;return '<span class="itv '+status+'"><span class="dot"></span>ITV · '+status+(txt?' — '+txt:'')+'</span>';}
function sourcesFor(record,claim){return (record.sources||[]).filter(function(source){return source.supports.indexOf(claim)>=0;});}
function hasSourcedReference(record){return sourcesFor(record,"reference").length>0;}
function sourceMarkup(record,claim){
  var sources=sourcesFor(record,claim);
  if(!sources.length)return '<span class="small">Sin fuente registrada.</span>';
  return '<ul class="source-list">'+sources.map(function(source){return '<li><a href="'+source.url+'" target="_blank" rel="noopener noreferrer">'+source.label+'</a> · consulta '+source.checkedAt+'</li>';}).join('')+'</ul>';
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
    return '<div class="price-estimate"><span class="small">Rango orientativo España · margen ±25% · '+type+'</span><strong>'+euroFormat.format(range[0])+' – '+euroFormat.format(range[1])+'</strong><span class="price-base">'+basis+': '+euroFormat.format(price.amount)+' · IVA '+(price.vatIncluded?"incluido":"no confirmado")+' · consulta '+source.checkedAt+'</span><p class="small"><a href="'+source.url+'" target="_blank" rel="noopener noreferrer">'+source.label+'</a>. El precio, stock y portes pueden cambiar; no confirma que la pieza encaje por VIN.</p></div>';
  }).join('');
}
function auditLabel(record){
  var claims=new Set();(record.sources||[]).forEach(function(source){source.supports.forEach(function(claim){claims.add(claim);});});
  if(claims.has("reference")&&claims.has("vehicle-fitment"))return "referencia y aplicación con fuentes · confirma VIN";
  if(claims.has("reference"))return "referencia con fuente · aplicación pendiente";
  if(claims.has("vehicle-fitment"))return "aplicación con fuente · referencia pendiente";
  return "pendiente de auditoría";
}
function retailerMarkup(part){
  if(!canOfferPurchaseSearch(part))return '<p class="small">Enlaces de compra ocultos: faltan fuentes de referencia y aplicación para este vehículo.</p>';
  var links=buildRetailerSearchLinks(part.oem,part.nombre);
  if(!links.length)return '<p class="small">La ficha no contiene una referencia que pueda buscarse en tiendas.</p>';
  return '<div class="retailer-links">'+links.map(function(link){return '<a class="btn-ghost" href="'+link.url+'" target="_blank" rel="noopener noreferrer">Buscar '+link.reference+' en '+link.retailer+'</a>';}).join('')+'</div>';
}

/* ============ CATÁLOGO ============ */
var buildStorage=null;try{buildStorage=window.localStorage;}catch{}
function restoreBuild(){
  return loadBuildState(buildStorage,catalog.vehicle.id,PARTS,UPGRADES).map(function(item){
    var record=item.kind==="pieza"?partById(item.id):upById(item.id);
    return {kind:item.kind,id:item.id,nombre:item.kind==="pieza"?record.nombre+" (serie)":record.nombre,status:item.status,repairReadiness:item.repairReadiness,laborQuote:item.laborQuote,precio:null,manoObra:null,itv:"REVISAR"};
  });
}
var selectedId="vanos", sysFilter="Todos", build=restoreBuild(), activePrepKey="", itvChangeSelect=null;var systems=["Todos"]; PARTS.forEach(function(p){if(systems.indexOf(p.sistema)<0)systems.push(p.sistema);});
var sysChips=document.getElementById('sysChips');
systems.forEach(function(s){
  var b=document.createElement('button');b.textContent=s;b.setAttribute('aria-pressed',s==="Todos"?"true":"false");
  b.addEventListener('click',function(){sysFilter=s;sysChips.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?"true":"false");});renderList();});
  sysChips.appendChild(b);
});
function renderList(){
  var q=normalizeObdText(document.getElementById('q').value.trim());
  var toks=q.split(/\s+/).filter(function(t){return t.length>=2;});
  var box=document.getElementById('partList');box.innerHTML="";
  var shown=0;
  PARTS.filter(function(p){
    if(sysFilter!=="Todos"&&p.sistema!==sysFilter)return false;
    if(!toks.length)return true;
    var hasReference=hasSourcedReference(p);
    var hay=normalizeObdText(p.nombre+" "+(hasReference?p.oem:"")+" "+p.sistema+" "+p.ubicacion+" "+p.obd.join(" ")+" "+p.sintomas.join(" "));
    return toks.every(function(t){return hay.indexOf(t)>=0;});
  }).forEach(function(p){shown++;
    var b=document.createElement('button');b.className="partbtn";b.setAttribute('aria-current',p.id===selectedId?"true":"false");
    b.innerHTML='<span class="nm">'+p.n+'. '+p.nombre+'</span><span class="ref mono">'+(hasSourcedReference(p)?p.oem:"referencia pendiente de auditar")+'</span> · <span class="ref">'+p.sistema+' · '+auditLabel(p)+'</span>';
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
  var sourcedReference=sourcesFor(p,"reference").length>0;
  var h='<h3 style="font-size:22px">'+p.n+'. '+p.nombre+'</h3>';
  h+='<p style="margin:5px 0"><span class="mono" style="font-weight:600;font-size:16px">'+(sourcedReference?p.oem:"Referencia pendiente de auditar")+'</span></p>';
  h+=itvBadge("REVISAR","no hay dictamen de homologación registrado para esta combinación");
  h+='<div class="data-warning"><strong>Compatibilidad pendiente de confirmar.</strong> Una referencia o una búsqueda por matrícula no confirma por sí sola el ajuste a este coche. Comprueba los últimos 7 caracteres del VIN en un catálogo BMW y compara la referencia de la pieza antigua.</div>';
  h+='<dl class="kv"><dt>Sistema</dt><dd>'+p.sistema+'</dd><dt>Ubicación</dt><dd>'+p.ubicacion+' <span class="small">(aproximada; sin plano de reparación verificado)</span></dd><dt>Referencia</dt><dd>'+sourceMarkup(p,"reference")+'</dd><dt>Aplicación</dt><dd>'+sourceMarkup(p,"vehicle-fitment")+'<span class="small">La aplicación del catálogo aún debe confirmarse con el VIN del vehículo.</span></dd></dl>';
  if(p.obd.length)h+='<p class="small"><strong>Códigos OBD de la semilla:</strong> <span class="mono">'+p.obd.join(' · ')+'</span></p>';
  h+='<p class="small">Síntomas de la semilla: '+p.sintomas.join(', ')+' · sirven para orientar una búsqueda, no para confirmar un diagnóstico.</p>';
  h+='<h3>Ruta para cambiar esta pieza</h3><ol class="next-steps"><li><strong>Confirma la referencia</strong><span>Compara el número de la pieza antigua con el catálogo y la ficha.</span></li><li><strong>Confirma el ajuste</strong><span>Usa el VIN en un catálogo BMW y comprueba la fecha de fabricación y variante.</span></li><li><strong>Prepara el trabajo</strong><span>Consigue el procedimiento de taller aplicable, herramientas y pares de apriete antes de desmontar.</span></li></ol>';
  h+='<h3>Precio y búsquedas en tienda</h3>'+priceEstimateMarkup(p)+'<p class="small">Las búsquedas de AUTODOC y Amazon pueden devolver recambio aftermarket y no confirman compatibilidad. Verifica el OEM exacto y el VIN antes de comprar.</p>'+retailerMarkup(p);
  h+='<h3>Guía de reparación</h3><p class="data-warning">Todavía no hay instrucciones de desmontaje, pares de apriete, tiempos ni lista de herramientas vinculados a un manual de taller verificable para este perfil. No uses los valores heredados como instrucciones de reparación.</p>';
  h+='<p class="small">Verificación externa: <a href="https://www.realoem.com/bmw/en/select" target="_blank" rel="noopener noreferrer">catálogo BMW por número de bastidor (últimos 7 caracteres)</a> · <a href="https://www.b-parts.com/es/faqs/el-recambio" target="_blank" rel="noopener noreferrer">por qué una búsqueda por matrícula no garantiza la compatibilidad</a>.</p>';
  h+='<div class="detail-actions"><button class="btn" id="addPartBtn">Añadir recambio a mi build</button></div>';
  if(ups.length){
    h+='<h3 style="margin-top:14px">Modificaciones propuestas para esta pieza</h3>';
    ups.forEach(function(u){
      h+='<div class="upcard" style="margin-top:7px"><strong>'+u.nombre+'</strong>'+priceEstimateMarkup(u)+'<p class="small">Rendimiento, compatibilidad e ITV se evalúan aparte.</p>'+itvBadge("REVISAR","consulta la documentación del kit y una estación ITV antes de montarlo")+'<div class="detail-actions"><button class="btn-ghost" data-addup="'+u.id+'">Añadir a mi build (pendiente de validar)</button></div></div>';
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
    var h='<table class="build"><thead><tr><th>Elemento</th><th>Estado</th><th class="n">Precio de piezas ES · mano de obra anotada</th><th></th></tr></thead><tbody>';
    build.forEach(function(b,i){
      var options=BUILD_STATUSES.map(function(status){return '<option value="'+status+'"'+(b.status===status?' selected':'')+'>'+statusLabels[status]+'</option>';}).join('');
      var laborQuote=normalizeLaborQuote(b.laborQuote);
      h+='<tr><td>'+escapeHtml(b.nombre)+'<button type="button" class="build-itv-link" data-itv-build="'+i+'" aria-label="Preparar consulta ITV para '+escapeHtml(b.nombre)+'">Preparar consulta ITV</button></td><td><select class="build-status" data-state="'+i+'" aria-label="Estado de '+escapeHtml(b.nombre)+'">'+options+'</select><span class="small build-itv-state">ITV por revisar</span></td><td class="n"><span class="build-price-label">Pieza</span>'+buildItemPriceMarkup(b)+'<label class="labor-quote-label" for="laborQuote'+i+'">Mano de obra · presupuesto de taller (€)</label><input class="labor-quote-input" id="laborQuote'+i+'" data-labor-quote="'+i+'" type="number" min="0" step="0.01" inputmode="decimal" aria-label="Presupuesto de mano de obra para '+escapeHtml(b.nombre)+' en euros" aria-describedby="laborQuoteHelp" placeholder="Pendiente" value="'+(laborQuote===null?'':laborQuote)+'"></td><td class="n"><button class="btn-ghost" data-rm="'+i+'" aria-label="Quitar '+escapeHtml(b.nombre)+'">✕</button></td></tr>';
    });
    h+='</tbody></table>';box.innerHTML=h;
    box.querySelectorAll('[data-rm]').forEach(function(btn){btn.addEventListener('click',function(){build.splice(parseInt(btn.getAttribute('data-rm'),10),1);renderBuild();});});
    box.querySelectorAll('[data-state]').forEach(function(select){select.addEventListener('change',function(){build[parseInt(select.getAttribute('data-state'),10)].status=select.value;renderBuild();});});
    box.querySelectorAll('[data-itv-build]').forEach(function(button){button.addEventListener('click',function(){prepareItvForBuildItem(parseInt(button.getAttribute('data-itv-build'),10));});});
    box.querySelectorAll('[data-labor-quote]').forEach(function(input){input.addEventListener('change',function(){
      var item=build[parseInt(input.getAttribute('data-labor-quote'),10)];
      if(!item)return;
      if(input.value.trim()==="")item.laborQuote=null;
      else{
        var amount=normalizeLaborQuote(input.valueAsNumber);
        if(amount===null){input.setCustomValidity("Introduce un importe válido igual o mayor que cero.");input.reportValidity();return;}
        input.setCustomValidity("");item.laborQuote=amount;
      }
      renderBuild();
    });});
  }
  refreshItvBuildOptions();
  renderRepairPrep();
  var totalEstimate=summarizeBuildBudget(build,buildItemPriceRange);
  var diyText=totalEstimate.partsWithEstimate?euroFormat.format(totalEstimate.partsLow)+' – '+euroFormat.format(totalEstimate.partsHigh)+' aprox. (±25%)':'Sin estimaciones españolas';
  if(totalEstimate.partsMissingEstimate&&totalEstimate.partsWithEstimate)diyText='Parcial: '+diyText+' · faltan '+totalEstimate.partsMissingEstimate;
  document.getElementById('totDiy').textContent=build.length?diyText:"Pendiente";
  document.getElementById('totTaller').textContent=buildWorkshopBudgetText(totalEstimate);
  document.getElementById('totTallerDetail').textContent=buildWorkshopBudgetDetail(totalEstimate);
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
    var sources=rule.sources.map(function(source){return '<li><a href="'+escapeHtml(source.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(source.label)+'</a> · consultada '+escapeHtml(source.checkedAt)+'</li>';}).join('');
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
function escapeHtml(value){return String(value).replace(/[&<>"']/g,function(char){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char];});}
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
function buildWorkshopBudgetText(summary){
  if(!summary.itemCount)return "Pendiente";
  var text;
  if(summary.partsWithEstimate){
    var low=summary.partsLow+summary.laborQuoteTotal;
    var high=summary.partsHigh+summary.laborQuoteTotal;
    text=euroFormat.format(low)+' – '+euroFormat.format(high)+' aprox.';
  }else if(summary.laborQuoteCount){
    text=euroFormat.format(summary.laborQuoteTotal)+' en mano de obra anotada · piezas pendientes';
  }else{
    text="Faltan precios españoles de piezas y mano de obra";
  }
  if(summary.partsMissingEstimate)text='Parcial: '+text+' · faltan '+summary.partsMissingEstimate+' precios de pieza';
  if(summary.laborQuoteMissingCount)text+=' · falta mano de obra de '+summary.laborQuoteMissingCount;
  return text;
}
function buildWorkshopBudgetDetail(summary){
  if(!summary.itemCount)return "Anota el presupuesto de mano de obra que te dé el taller para calcular un total parcial.";
  return 'Mano de obra: '+summary.laborQuoteCount+'/'+summary.itemCount+' importes anotados por ti; '+summary.laborQuoteMissingCount+' pendientes. La web no aporta tarifas de taller. Confirma con el taller el alcance y el IVA. Si un presupuesto cubre varias piezas, anótalo una sola vez.';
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
  build.forEach(function(b){var range=buildItemPriceRange(b);var readiness=getRepairReadinessProgress(b.repairReadiness);var laborQuote=normalizeLaborQuote(b.laborQuote);lines.push("- "+b.nombre+" · estado "+(statusLabels[b.status]||"planificada")+" · precio ES "+(range?euroFormat.format(range[0])+"–"+euroFormat.format(range[1])+" aprox. (±25%)":"pendiente")+" · mano de obra "+(laborQuote===null?"pendiente":euroFormat.format(laborQuote)+" (presupuesto anotado por ti)")+" · preparación anotada: "+readiness.completed+"/"+readiness.total+" (no validada por la web) · compatibilidad/ITV pendiente");});
  var totals=summarizeBuildBudget(build,buildItemPriceRange);
  lines.push("","Total con mano de obra anotada: "+buildWorkshopBudgetText(totals)+".","Los rangos de piezas son orientativos (±25%). La mano de obra solo incluye presupuestos que anotaste tú; no es una tarifa de WebCocheOEM. Confirma IVA y alcance con el taller. La compatibilidad y legalidad deben confirmarse para la variante exacta.","La build se guarda en el navegador; no contiene VIN ni matrícula.");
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
  d.innerHTML='<h3>'+u.nombre+'</h3><span class="small">Sobre: '+(u.pieza?partById(u.pieza).nombre:(u.piezaTxt||'sin ficha en la semilla'))+'</span>'+priceEstimateMarkup(u)+'<p class="small">Rendimiento, compatibilidad e ITV se evalúan aparte. Un filtro universal no es automáticamente compatible con el E87.</p>'+itvBadge("REVISAR","revisa ficha del componente y homologación aplicable")+'<div class="detail-actions"><button class="btn-ghost">Añadir a la build (pendiente de validar)</button></div>';
  d.querySelector('button').addEventListener('click',function(){var btn=this;flashBtn(btn,addToBuild({kind:"upgrade",id:u.id,nombre:u.nombre,precio:null,manoObra:null,itv:"REVISAR",homo:null}));});
  ug.appendChild(d);
});

/* ============ OBD / SÍNTOMAS ============ */
function searchObd(){
  var raw=document.getElementById('obdQ').value;
  var box=document.getElementById('obdResult');
  if(!raw.trim()){box.innerHTML="";return;}
  var hits=searchObdCatalog(raw,PARTS);
  if(!hits.length){box.innerHTML='<div class="alert warnb">Sin coincidencia en la semilla actual. Revisa el código (formato P0xxx) o prueba con los accesos rápidos de abajo.</div>';return;}
  box.innerHTML=hits.map(function(p){return '<div class="alert warnb">Coincidencia orientativa de la semilla: <button class="btn-ghost" data-goto="'+p.id+'">'+p.nombre+'</button> <span class="mono">'+(hasSourcedReference(p)?p.oem:"referencia pendiente de auditar")+'</span> — confirma la aplicación con el VIN antes de comprar o reparar.</div>';}).join('');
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
  statusEl.textContent="Carrocería visual cargada: "+label+" · escala 4,42 m · pins aproximados"+(hoodNode?" · capó se87_hood separable con el botón":(glbHoodNodes.length?" · capó separable detectado":" · capó no separable por nombre: usa Rayos X"));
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
  statusEl.textContent="Cargando carrocería visual LCI (bmw-e87.glb)…";
  loadWithDraco(bundledModelUrl,function(gltf){
    installGLTF(gltf,"bmw-e87.glb");
  },function(err){
    realModel=false;
    layoutPins();
    statusEl.textContent="No se pudo cargar la carrocería visual · esquema provisional · pins activos";
    errBox.style.display="block";
    errBox.textContent="Error al cargar el modelo visual: "+(err&&err.message?err.message:"archivo no válido")+". Se muestra el esquema provisional.";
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
