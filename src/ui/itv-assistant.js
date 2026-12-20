// WCO-426/422 · Asistente ITV (extraído de application.js) con coherencia build.
import { getItvBuildOptions, resolveItvChangeSelection, validateItvConsultation,
  isItvDraftStale, itvSelectionKey } from "../itv/build-selection.js";
export function initItvAssistant(deps){
  "use strict";
  var select=document.getElementById('itvChange');
  var draftValue="", draftKey=null, buildPrompt="";
  function refresh(){
    if(!select)return;
    var selected=select.value;
    select.querySelectorAll('[data-build-option]').forEach(function(o){o.remove();});
    getItvBuildOptions(deps.getBuild()).forEach(function(entry){
      var option=document.createElement('option');
      option.value=entry.value;option.textContent=entry.label;option.setAttribute('data-build-option','true');
      select.insertBefore(option,select.querySelector('option[value="other"]'));
    });
    select.value=selected;
    if(select.value!==selected)select.value="";
    invalidateIfStale();
  }
  function invalidateIfStale(){
    if(draftValue&&isItvDraftStale(draftKey,deps.getBuild(),deps.upgrades)){
      draftValue="";draftKey=null;
      var draft=document.getElementById('itvDraft'); if(draft)draft.hidden=true;
      var status=document.getElementById('itvDraftStatus');
      if(status)status.textContent="Borrador invalidado: el ítem consultado salió de tu build.";
      return true;
    }
    return false;
  }
  function prepare(index){
    var item=deps.getBuild()[index]; if(!item||!select)return;
    refresh();
    select.value="build:"+deps.buildItemKey(item);
    if(!resolveItvChangeSelection(select.value,deps.getBuild(),deps.upgrades))return;
    var description=document.getElementById('itvDescription');
    var prompt="Quiero confirmar si la instalación o sustitución de "+item.nombre+" requiere una consulta ITV para este vehículo.";
    if(!description.value.trim()||description.value===buildPrompt){description.value=prompt;buildPrompt=prompt;}
    draftValue="";draftKey=null;document.getElementById('itvDraft').hidden=true;
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('itv').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    select.focus({preventScroll:true});
  }
  deps.upgrades.forEach(function(upgrade){
    var option=document.createElement('option');
    option.value=upgrade.id;option.textContent=upgrade.nombre;
    select.insertBefore(option,select.querySelector('option[value="other"]'));
  });
  refresh();
  document.getElementById('itvQueryForm').addEventListener('submit',function(e){
    e.preventDefault();
    var brand=document.getElementById('itvBrand').value.trim();
    var reference=document.getElementById('itvReference').value.trim();
    var description=document.getElementById('itvDescription').value.trim();
    var check=validateItvConsultation({selected:select.value,build:deps.getBuild(),upgrades:deps.upgrades,brand,reference,description});
    var status=document.getElementById('itvDraftStatus');
    if(!check.ok){draftValue="";document.getElementById('itvDraft').hidden=true;status.textContent=check.errors.join(" ");return;}
    if(check.warnings.length){status.textContent="Aviso: "+check.warnings.join(" ")+" Corrige la descripción o el ítem antes de generar.";return;}
    var changeName=check.resolved?check.resolved.item.nombre:"Otra modificación";
    var docs=Array.from(document.querySelectorAll('input[name="itvDocs"]:checked')).map(function(i){return i.value;});
    var lines=["CONSULTA PREVIA SOBRE UNA MODIFICACIÓN — WebCocheOEM",
      "Fecha de preparación: "+new Date().toLocaleDateString('es-ES'),
      "Vehículo indicado: BMW Serie 1 E87 118i Pre-LCI · N46B20B · UF31/UF32 · 5 puertas",
      "Identificación manual: confirmar variante y aplicación por VIN con la estación ITV o el servicio consultado.","","Cambio: "+changeName,
      "Marca: "+(brand||"no indicada"),"Referencia/modelo: "+(reference||"no indicado"),
      "Descripción del cambio respecto al vehículo de serie:",description,"",
      "Documentación disponible: "+(docs.length?docs.join("; "):"no he indicado documentación disponible"),"",
      "Preguntas para la estación ITV o el servicio de homologación:",
      "1. ¿Este cambio concreto se considera reforma para esta variante y qué código del Manual de Reformas se aplica?",
      "2. ¿Qué documentación, certificados y agentes intervinientes exige este caso?",
      "3. ¿Se necesita proyecto, informe de conformidad, certificado de taller u otra documentación?",
      "4. ¿Cuándo debe inspeccionarse y qué anotación, si alguna, corresponde en la documentación del vehículo?","",
      "Fuentes oficiales para comprobar la versión vigente:",
      "Manual de Reformas: https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/homologacion-vehiculos.aspx",
      "Procedimiento ITV: https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/inspeccion-tecnica-vehiculos.aspx","",
      "Este resumen organiza una consulta; no es un dictamen de legalidad ni sustituye la confirmación de la variante, el componente y la documentación aplicable."];
    draftValue=lines.join("\n"); draftKey=itvSelectionKey(select.value);
    document.getElementById('itvDraftText').textContent=draftValue;
    document.getElementById('itvDraft').hidden=false;
    status.textContent="Se generó en este navegador; no se ha enviado ni guardado en un servidor.";
  });
  document.getElementById('copyItvDraft').addEventListener('click',function(){
    var status=document.getElementById('itvDraftStatus'); if(!draftValue)return;
    if(!navigator.clipboard||!navigator.clipboard.writeText){status.textContent="No se pudo usar el portapapeles. Puedes seleccionar el texto o descargar el resumen.";return;}
    navigator.clipboard.writeText(draftValue).then(function(){status.textContent="Resumen copiado al portapapeles.";})
      .catch(function(){status.textContent="No se pudo copiar. Puedes seleccionar el texto o descargar el resumen.";});
  });
  document.getElementById('downloadItvDraft').addEventListener('click',function(){
    if(!draftValue)return;
    var blob=new Blob([draftValue],{type:"text/plain;charset=utf-8"});var url=URL.createObjectURL(blob);
    var link=document.createElement('a');link.href=url;link.download="consulta-itv-webcocheoem-e87.txt";
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},2000);
    document.getElementById('itvDraftStatus').textContent="Resumen descargado en este dispositivo.";
  });
  return {refresh:refresh,prepare:prepare,invalidateIfStale:invalidateIfStale};
}
