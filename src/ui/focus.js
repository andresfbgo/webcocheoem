// WCO-425 · Conservación de foco al re-renderizar (por id / data-focus-key).
export function captureFocus(doc=document){
  const el=doc.activeElement;
  if(!el || el===doc.body) return null;
  return { id: el.id||null, key: el.getAttribute?.("data-focus-key")||null,
           value: "value" in el ? el.value : null,
           selectionStart: typeof el.selectionStart==="number"?el.selectionStart:null };
}
export function restoreFocus(snapshot, doc=document){
  if(!snapshot) return false;
  const el=(snapshot.id&&doc.getElementById(snapshot.id))||
    (snapshot.key&&doc.querySelector('[data-focus-key="'+snapshot.key+'"]'));
  if(!el) return false;
  el.focus({preventScroll:true});
  if(snapshot.selectionStart!==null && el.setSelectionRange){ try{el.setSelectionRange(snapshot.selectionStart,snapshot.selectionStart);}catch{} }
  return true;
}
export function withPreservedFocus(render, doc=document){
  const snap=captureFocus(doc); const out=render(); restoreFocus(snap,doc); return out;
}
