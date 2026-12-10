# Roadmap de WebCocheOEM

## Objetivo y alcance

Convertir la base actual en una guía de identificación, piezas, compatibilidad, compra y reparación para **un solo coche inicial: BMW E87 118i Pre-LCI N46B20B, UF31/UF32, 5 puertas**.

Se trabaja en fases autónomas y PRs revisables. Codex no espera aprobación paso a paso; Andrés conserva la decisión de integrar cada PR en main y publicar.

## Prioridad de producto tras la base

1. Hacer visibles y fáciles los flujos de avería, búsqueda de recambio, planificación de cambios, build e ITV en España.
2. Auditar datos por afirmación y completar referencias con ofertas españolas; los precios pueden ser rangos orientativos de ±25%, con fecha y clase de producto.
3. Añadir reglas de compatibilidad y guías de reparación solo con evidencia para la variante exacta.
4. Resolver identificación de vehículo con proveedor autorizado y tratamiento de VIN/matrícula claro.
5. Ampliar el 3D avanzado (capó, maletero, ruedas, capas internas y despiece) cuando exista una base Pre-LCI fiable y con derechos de uso.

## Fase 0 — Base de producto y confianza (PR #1)

- [x] Vite + ES Modules y JSON/schema.
- [x] Buscador OBD separado sin rehacer normalización y con casos límite.
- [x] Invariantes de datos y referencias N52/M54.
- [x] Primera adaptación móvil.
- [x] Enlaces de búsqueda de compra por número OEM en AUTODOC y Amazon.
- [x] Guardar en el navegador la build y su estado, sin VIN ni matrícula.
- [x] Añadir una lista personal de preparación por elemento de la build; registra checks del usuario, no valida compatibilidad ni sustituye el procedimiento de taller.
- [x] Mostrar un rango orientativo para la oferta española disponible (±25%).
- [x] Ocultar cifras y afirmaciones no auditadas; explicar el alcance del GLB y del identificador.
- [x] Subir el esquema del catálogo a v2 y retirar los valores técnicos heredados sin fuente que no usa la interfaz.
- [x] Preparar y descargar un resumen de consulta ITV con modificación, documentación disponible y preguntas; no emitir un dictamen.
- [x] Abrir la consulta ITV desde un elemento concreto de Mi build, conservando el texto manual del usuario.
- [x] Verificación visual a 360×800, 720×900 y 1280×800.

## Fase 1 — Auditoría de datos del E87

Recorrer cada ficha, una afirmación por vez:

1. Identificar referencia y supersesiones con catálogo BMW/ETK para el VIN o código de producción concreto.
2. Separar pieza genuina BMW, equivalente OE y aftermarket.
3. Guardar para cada afirmación etiqueta, URL, fecha de consulta, campo respaldado y variante cubierta.
4. Añadir solo precio del mercado español en EUR. Admitir rangos aproximados de hasta ±25% sobre una o más ofertas españolas, fechadas y enlazadas; distinguir genuino BMW, equivalente OE y aftermarket. IVA, portes y disponibilidad se indican cuando la fuente lo confirma.
5. No copiar información de precios/datos de producto de proveedores sin licencia que lo permita.
6. Mantener como pendiente pares, herramientas, tiempos y procedimientos hasta localizar manual de taller BMW aplicable.

La semilla vincula fuentes de aplicación para VANOS 11367560462, termostato 11537510959, brida trasera 11537583666 y servomotor Valvetronic 11377548387. Se retiraron los precios británicos. Las ofertas españolas consultadas el 2026-12-09 incluyen filtro genuino BMW 13717532754 (29,50 €), VANOS Gates (58,68 €), brida BMW genuina (28,34 €) y aftermarket (8,76 €), termostato Meat&Doria (50,90 €) y Valvetronic NTY (102,09 €). Cada oferta se muestra como un rango orientativo de ±25%. BMC queda como una referencia comparable para admisión deportiva; no confirma el motor exacto ni el ajuste por VIN. Se retiraron los precios de Febi y CARMOTION publicados en AUTODOC porque el sitio prohíbe reproducir sus datos. Los portes no están confirmados en todas las ofertas.

## Fase 2 — Identificación del vehículo

- Diseñar un adaptador en servidor, manteniendo el catálogo de vehículo independiente del proveedor.
- TecAlliance Vehicle Identification ofrece consultas VIN y matrícula/VRM, pero la documentación indica acceso por producto/API; requiere cuenta, clave y condiciones comerciales. Un VIN puede devolver varias versiones.
- Mostrar proveedor, propósito y alcance antes de enviar VIN o matrícula. No registrar identificadores en logs; no persistirlos por defecto.
- Exigir resolución explícita cuando el resultado tenga más de una variante. La matrícula por sí sola no acredita compatibilidad de una pieza.
- No habilitar producción hasta que Andrés disponga del proveedor/licencia y se revise privacidad/coste.

## Fase 3 — Compra y precio

- Enlazar búsquedas por OEM exacto y mostrar si el resultado es genuino BMW, equivalente OE o aftermarket.
- El precio de tienda será una consulta dinámica o un dato con fuente/fecha/moneda. Si una tienda cambia el precio, la app no lo seguirá presentando como actual sin refrescarlo.
- Las búsquedas de esta fase no certifican el ajuste al coche. B-Parts advierte que la búsqueda por matrícula no garantiza la versión ni la fase de producción; se debe comparar la referencia y confirmar por VIN.
- Amazon Creators API/PA API requiere alta, credenciales y cumplimiento de sus políticas. La clave privada debe permanecer en servidor. No activar afiliación ni scraping sin aprobación/licencia aplicable.

## Fase 4 — Compatibilidad y configuración

- Mover relaciones a reglas declarativas que nombren piezas/variantes y guarden fuente, fecha y tipo de relación.
- El evaluador y la validación del esquema están preparados; el catálogo no contiene reglas verificadas todavía, así que las builds se muestran como “sin evaluar”.
- Distinguir incompatible, reemplaza, requiere, alternativa y pendiente de confirmar.
- Proponer qué quitar o sustituir, explicar por qué y mostrar el enlace a la evidencia. No eliminar automáticamente elementos elegidos por el usuario.
- Si no hay regla, decir “sin evaluación”; nunca interpretar ausencia de alerta como compatibilidad confirmada.

## Fase 5 — Reparación paso a paso

- Solo importar instrucciones cuando el manual y la variante coincidan.
- Un paso puede incluir herramientas, consumibles, prerequisitos, advertencias, par exacto con secuencia y fuente asociada.
- Marcar cuándo se necesita diagnosis, calibración, elevador, herramienta especial o intervención profesional.
- Las recomendaciones de seguridad deben aparecer antes del primer paso.
- No convertir contenido de talleres genéricos o tutoriales de otros modelos en instrucciones para el N46B20B.

## Fase 6 — Guía visual 3D

- El GLB LCI de 2,47 MB es una carrocería visual y no una base para fingir piezas internas del N46.
- Obtener un modelo/diagrama del Pre-LCI con licencia y mallas identificables para motor, refrigeración, frenos y suspensión.
- Mapear pasos a zonas mediante coordenadas justificadas; etiquetar cualquier pin aproximado.
- Añadir capas, piezas explotadas y trayectoria de herramientas solo cuando modelo y procedimiento estén validados.
- Mantener referencias de partes de carrocería LCI fuera del catálogo Pre-LCI.

## Fase 7 — ITV y modificaciones en España

- Cada modificación debe enlazar el código/ficha aplicable del Manual de Reformas vigente y la documentación del componente.
- Considerar la versión actual del Manual de Reformas (Rev. 7 Corr. 2, aplicable desde febrero de 2026) y el Manual de Procedimiento ITV v7.9 (aplicable desde enero de 2026).
- Comprobación oficial 2026-12-10: las páginas del Ministerio siguen listando esas revisiones; el resumen descargable enlaza las páginas oficiales para confirmar cambios posteriores.
- La interfaz permite preparar un resumen de consulta con marca, referencia, descripción y documentos disponibles; se copia/descarga en el navegador y no se remite a terceros.
- La salida debe ser “documentación encontrada / pendiente de confirmar con ITV”, no una promesa universal de aprobar o rechazar.
- Costes de homologación solo después de disponer de cotizaciones y alcance.

## Fase 8 — Revisiones y release

- Jules hace una auditoría independiente por PR: seguridad de datos, fuentes, regresiones y afirmaciones.
- Codex corrige y deja evidencia en el PR.
- Andrés decide si fusiona. No desplegar hasta esa decisión.
- El MVP E87 se considera completo cuando identifica sin ambigüedad, ofrece referencias y precios trazables, muestra reglas de montaje explicadas, guía reparaciones documentadas, presenta 3D correcto y describe reformas con fuentes vigentes.

## Fuentes de referencia consultadas

- [BMW Group Shop UK: VANOS 11367560462 y aplicaciones UF31/UF32](https://shop.bmw.co.uk/product/genuine-cylinder-head-solenoid-valve-solv-11-36-7-560-462)
- [EMI Auto: filtro 13717532754 y aplicación UF31/N46](https://www.emiauto.eu/en/fuel-system-injection/4521-genuine-bmw-air-filter-element-13717532754.html)
- [eStore Central: catálogo E87 118i N46 5 puertas](https://www.estore-central.com/bmw-parts-catalog/E87-118i-N46/5-doors/Engine/Cylinder-Head-Attached-Parts/)
- [Recambioscoches.es: VANOS 11367560462 y equivalentes Gates](https://www.recambioscoches.es/oen/11367560462)
- [Avtopro España: precios y equivalentes de la brida 11537583666](https://avtopro.es/repuesto-11537583666-BMW-633/)
- [Avtopro España: precios y equivalentes del termostato 11537510959](https://avtopro.es/repuesto-11537510959-BMW-648/)
- [Avtopro España: precios y equivalentes del servomotor 11377548387](https://avtopro.es/repuesto-11377548387-BMW-119/)
- [STR Performance: filtro deportivo BMC 677/08](https://strperformance.com/es/serie-1/14691-bmc-677-08-filtros-de-aire-deportivos-para-bmw-serie-1-e81-e82-e87-e88-116i-118i-120i-8055732590154.html)
- [RealOEM: catálogo BMW, número de bastidor de los últimos 7 dígitos](https://www.realoem.com/bmw/en/select)
- [TecAlliance Vehicle Identification Service](https://vehicle-identification.tecalliance.services/documentation/introduction)
- [TecAlliance: notas sobre VIN y varias versiones coincidentes](https://vehicle-identification.tecalliance.services/documentation/news)
- [Amazon Afiliados España: políticas de API y credenciales](https://afiliados.amazon.es/help/operating/policies)
- [B-Parts: matrícula y compatibilidad por versión](https://www.b-parts.com/es/faqs/el-recambio)
- [Ministerio de Industria: Manual de Reformas de Vehículos](https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/homologacion-vehiculos.aspx)
- [Ministerio de Industria: inspección ITV y versión 7.9](https://industria.gob.es/Calidad-Industrial/vehiculos/Paginas/inspeccion-tecnica-vehiculos.aspx)
