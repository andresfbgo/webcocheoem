// WCO-426/408 · Markup de ficha/precio/compra (extraído de application.js).
import { escapeHtml, externalLinkMarkup } from "./html-safety.js";
import { buildRetailerSearchLinks } from "../commerce/retailer-search.js";
import { canOfferPurchaseSearch, currentPriceSources, expiredPriceSources, sourceExpiry } from "../data/evidence.js";
import { estimatePriceRange } from "../pricing/estimate.js";
import { primaryOem } from "../data/oem.js";
export function itvBadge(v,txt){return '<span class="itv '+escapeHtml(v)+'"><span class="dot"></span>ITV · '+escapeHtml(v)+(txt?' — '+escapeHtml(txt):'')+'</span>';}
export function sourcesFor(record,claim){return (record.sources||[]).filter((s)=>(s.supports||[]).includes(claim));}
export function hasSourcedReference(record){return sourcesFor(record,"reference").length>0;}
export function sourceMarkup(record,claim){
  const sources=sourcesFor(record,claim);
  if(!sources.length)return '<span class="small">Sin fuente registrada.</span>';
  return '<ul class="source-list">'+sources.map((s)=>'<li>'+externalLinkMarkup(s.url,s.label)+' · consulta '+escapeHtml(s.checkedAt)+'</li>').join('')+'</ul>';
}
export const euroFormat=new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR"});
export function spanishPriceSources(record,now=new Date()){
  return currentPriceSources(record,now).filter((s)=>s.price.market==="ES"&&s.price.currency==="EUR");
}
export function priceEstimateMarkup(record,now=new Date()){
  const sources=spanishPriceSources(record,now);
  const expired=expiredPriceSources(record,now);
  if(!sources.length){
    const note=expired.length?' La última muestra ('+escapeHtml(expired[0].checkedAt)+') caducó el '+escapeHtml(sourceExpiry(expired[0]))+' y ya no se muestra como vigente.':'';
    return '<div class="price-pending"><strong>Precio orientativo en España: pendiente</strong><p>Falta una muestra vigente en una tienda española.'+note+'</p></div>';
  }
  return sources.map((source)=>{
    const price=source.price, range=estimatePriceRange(price.amount,0.25);
    const type=price.productType==="genuine-bmw"?"recambio genuino BMW":price.productType==="oe-equivalent"?"equivalente OE":"aftermarket";
    const basis=price.basis==="comparable-product"?"Referencia comparable":"Oferta observada";
    const shipping=price.shippingIncluded===true?"portes incluidos":price.shippingIncluded===false?"portes no incluidos":"portes sin confirmar";
    return '<div class="price-estimate"><span class="small">Rango orientativo España · margen ±25% · '+escapeHtml(type)+'</span><strong>'+euroFormat.format(range[0])+' – '+euroFormat.format(range[1])+'</strong><span class="price-base">'+escapeHtml(basis)+': '+euroFormat.format(price.amount)+' · IVA '+(price.vatIncluded?"incluido":"no confirmado")+' · '+escapeHtml(shipping)+' · consulta '+escapeHtml(source.checkedAt)+' · vigente hasta '+escapeHtml(sourceExpiry(source))+'</span><p class="small">'+externalLinkMarkup(source.url,source.label)+'. El precio, stock y portes pueden cambiar; no confirma que la pieza encaje por VIN.</p></div>';
  }).join('');
}
export function auditLabel(record){
  const claims=new Set((record.sources||[]).flatMap((s)=>s.supports||[]));
  if(claims.has("reference")&&claims.has("vehicle-fitment"))return "referencia y aplicación con fuentes · confirma VIN";
  if(claims.has("reference"))return "referencia con fuente · aplicación pendiente";
  if(claims.has("vehicle-fitment"))return "aplicación con fuente · referencia pendiente";
  return "pendiente de auditoría";
}
export function retailerMarkup(part,vehicleId=null){
  if(!canOfferPurchaseSearch(part,vehicleId))return '<p class="small">Enlaces de compra ocultos: faltan fuentes de referencia y aplicación para esta variante.</p>';
  const links=buildRetailerSearchLinks([ {reference:primaryOem(part)} ],part.nombre);
  if(!links.length)return '<p class="small">La ficha no contiene una referencia que pueda buscarse en tiendas.</p>';
  return '<div class="retailer-links">'+links.map((l)=>externalLinkMarkup(l.url,'Buscar '+l.reference+' en '+l.retailer,{className:'btn-ghost'})).join('')+'</div>';
}
