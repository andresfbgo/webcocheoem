// WCO-426 · Activación diferida del visor (extraído de application.js, WCO-409).
import { createViewerGateState, transitionViewerGate, canActivateViewer, canCancelViewer, formatViewerProgress } from "./viewer-gate.js";
export function initViewerActivation(deps) {
"use strict";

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
  var errBox=document.getElementById('errBox');if(errBox){errBox.style.display='block';errBox.textContent=message;}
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
      parts:deps.parts,
      selectedId:deps.getSelectedId(),
      shadowCasterNodes:deps.shadowCasterNodes,
      onSelectPart:deps.onSelectPart,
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
return { focusPin:function(id){if(viewerApi)viewerApi.focusPin(id);},
  isReady:function(){return Boolean(viewerApi);},
  getRendererInfo:function(){return viewerApi&&viewerApi.getRendererInfo?viewerApi.getRendererInfo():null;} };
}
