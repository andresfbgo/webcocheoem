# README-MUSE — Registro de trabajo de Muse en WebCocheOEM

> Este archivo lo mantiene **Muse** (agente de Andres) como registro
> detallado y fechado de lo que hace en este repositorio y en el proyecto
> WebCocheOEM. No sustituye a `README.md`, `AGENTS.md` ni
> `MASTER_CONTEXT.md`: los complementa. Regla de Andres (2026-12-20):
> Muse sigue haciendo todo lo necesario sin pedir aprobación técnica,
> actualiza este registro con detalle y sube a GitHub; solo para antes de
> publicar fuera, gastar dinero o tocar su cuenta personal.
>
> Reglas técnicas permanentes: nunca inventar referencias OEM, pares de
> apriete, precios ni dictámenes ITV; lo no verificado se marca
> `verified: false` con la fuente exacta a contrastar; la lista negra OEM
> nunca aparece como fitment; solo sube a la web lo verificado por tercera
> vez como real.

## 2026-12-20 — Sprint intensivo pre-reset (cuota hasta el 22 dic)

Orden de Andres: exprimir la cuota en trabajo de alto retorno, cero
truncamiento, JSON completos validados, borradores aislados primero y
después integración con su aprobación. Carpeta de trabajo local:
`webcocheoem/sprints/pre-reset-dic22/`.

### Fase 1 — Datasets motor N46B20B y fluidos

- `fase1-motor-n46b20b.json`: **61 piezas** (Valvetronic, VANOS,
  distribución, estanqueidad, encendido, refrigeración, admisión y
  sensores). Campos por pieza: `part_id`, `category`, `oem_number`,
  `compatible_brands`, `symptoms_when_failing`,
  `replacement_interval_km`, `difficulty_1_to_5`,
  `estimated_price_eur_spain`, `torque_specs_nm`, `verified`.
  - OEM/fitment verificado: 42/61 (69 %). Precio España: 30. Par: 3.
    Intervalo oficial: 0. `verified: true` estricto (todo a la vez): 0/61.
  - 15 huecos con `oem_number: null`: sin VIN no se cierra la referencia.
- `fase1-fluidos-mantenimiento.json`: **7 fluidos** (aceite, caja manual,
  diferencial, frenos, refrigerante, dirección). Solo el aceite cerrado
  con dato de proyecto: BMW LL-01/LL-04, 4,25 L con filtro. El resto,
  `verified: false`: especificación/capacidad a contrastar en ISTA/TIS.
  La caja «manual 5v» no está confirmada por VIN (ETK lista S5D y GS6).

### Fase 2 — Diagnóstico OBD-II / DME MEV9

- `fase2-obd-dme-mev9.json`: **75 códigos** (40 base verificados del
  dataset del proyecto + 35 nuevos `verified: false`), 356 causas raíz
  ordenadas por probabilidad en el N46, 480 pasos de comprobación sin
  herramientas de concesionario, 312 valores de live data esperados,
  severidad (circular / riesgo motor / parar) y coste DIY vs taller en
  España por código.
- Huecos honestos: live data, severidad y costes de los 35 nuevos son
  orientativos; menú oculto del cuadro sin verificar en ISTA/coche;
  9 fichas sin OEM verificado explicadas; kit de cadena en conflicto
  entre fuentes, marcado sin resolver.

### Fase 3 — Reglas ITV España

- `fase3-reglas-itv-espana.json`: **42 reglas, 151 ramas** evaluables por
  el frontend (54 VERDE / 70 AMARILLO / 27 ROJO): admisión, escape,
  suspensión, llantas/neumáticos (equivalencia 3 %, carga/velocidad,
  ancho de vías), iluminación LED, frenos, aerodinámica y electrónica.
  Cada rama: reforma o recambio, código de reforma, documentación exacta
  (proyecto, informe de conformidad, certificado de taller/dirección de
  obra) y lógica condicional.
- 41/42 reglas verificadas contra el dataset 2026 del proyecto; códigos
  solo de ese dataset, ninguno inventado. Piggyback sin ficha
  (`verified: false`). Defecto leve/grave solo en las 9 ramas donde el
  dataset lo afirma; el resto `null`, a contrastar en el Manual de
  Procedimiento ITV v7.9.

### Fase 4 — Auditoría de arquitectura y backlog

- `fase4-auditoria-arquitectura.md`: hallazgos A-01 a E-06. GLB medido por
  parseo: 2.468.864 B, 121 mallas, 126 nodos, 245 primitivas,
  265.545 triángulos, 19 texturas WebP (57 % del archivo). Suelo de
  draw calls 245 + pins, sombras en todas las mallas, visor cargado al
  abrir, bucle sin pausa, Draco sin ruta propia, memoria GPU sin liberar,
  esquema con conteos congelados 11/6, buscadores con fallos de formato
  y negaciones, ITV «REVISAR» para todo.
- `fase4-backlog-tickets.json`: **30 tickets WCO-401..430** (12 P0,
  14 P1, 4 P2; asignación orientativa 23 Codex, 4 Jules, 3 Antigravity),
  cada uno con archivos afectados, criterios de aceptación y tests.
- Hallazgo P0: la semilla del repo aún contenía 31316786005 (amortiguador
  E90) y 34116854997 (disco 292×22 LCI) como fitment; y divergencia
  repo ↔ espacio (59 fichas / 40 DTC / 25 ITV / 12.364 ETK vivían en el
  espacio web, no en el repo).
- Bloque append-only para tablón/MASTER_CONTEXT redactado como
  [Propuesta de Muse] y reproducido al final de este archivo; no se ha
  pegado en Drive (eso lo decide Andres o quien designe).

### Integración en la web (espacio) y enlace público

- Sprint integrado en el espacio `webcocheoem-github`: sección «Sprint
  dic-22» con buscador de las 61 piezas + 7 fluidos, buscador de 75
  códigos OBD/DME y evaluador ITV de 42 reglas/151 ramas; los buscadores
  existentes de catálogo/OBD/ITV también consultan estos datasets.
  Lo no verificado se muestra «sin verificar» con su fuente a contrastar;
  lista negra ausente como OEM/fitment (aserción en build).
- Verificación: auditorías escritorio+móvil sin errores de consola ni
  overflow; búsqueda OEM 11367560462 devuelve 1 de 61 con badge «OEM
  verificado»; evaluador ITV devuelve «VERDE · recambio no reforma» en el
  caso probado.
- Enlace público actualizado con aprobación de Andres:
  https://muse.ai/s/webcocheoem-github-xgxs6xcr9wxpxy0s/_etI15lYv_qAw5d30dBfkCdqtzYMPKt92QCs9MprBnY

### P0 (lo urgente) — hecho, fusionado y subido a main

Tickets P0: 12. Hechos 8 (401, 402, 404, 409, 413, 418, 419, 424);
parciales 4 (403, 406, 421, 428, ver cierres abajo).

- WCO-401: fuera 31316786005 y 34116854997 de los datos. Disco
  34116854996 284×22 con fuente RealOEM UF32, compra permitida.
  Amortiguador `PENDIENTE_VIN_O_FUENTE`, compra bloqueada; muelle por VIN.
- WCO-402: lista negra por `vehicleId` con motivo (en un E90 el
  31316786005 no se bloquearía). 6 confirmadas + 34116771868 bloqueada
  por precaución (ver cierre abajo).
- WCO-404: esquema v3 con `$id`, `$defs/$ref`, sin conteos congelados.
- WCO-418/419/424: buscadores nuevos (formatos BMW con espacios/guiones,
  aviso de referencia parcial, pendiente-de-auditar distinto de
  sin-resultado, `P`/`P0` piden precisión, `P.0011` funciona, negaciones
  conservadas) + escapado HTML y URLs https. Tests 23/23 en su bloque.
- WCO-409/413: visor 3D con carga diferida (inicial sin visor
  2.572.457 → 98.195 B, −96,2 % en medición estática) y Draco en origen
  propio con errores distinguidos. Tests 9/9 en su bloque.
- Fusión: los parches conflictúan en `src/ui/application.js`; fusionado a
  mano (base 3D sin Three + buscadores/escapado encima). Correcciones al
  integrar: esquema v3 no compilaba en Ajv estricto, 3 archivos de test
  usaban `node:test` y Vitest no los recogía, test de evidencia esperaba
  5 piezas comprables y con WCO-401 ya son 6.
- Verificación real en copia aislada: `validate:data` OK, **Vitest
  64/64**, build OK (inicial 57,54 kB; visor diferido 694,82 kB; GLB
  2,47 MB solo al activarlo). Binarios Draco copiados desde la
  dependencia oficial de Three.
- GitHub: rama `sprint/pre-reset-dic22-p0-fusion`, commit
  `1a212b34761c4b6ef97574fb4da9f9fa7e25e67c` (28 archivos UTF-8 por
  snapshot), **PR #5 fusionado a main** con merge
  `e0689f3d50456a3805ec4ba1fc1982509cae74f7` (2026-12-20 19:49 UTC).
  El PR #1 de ChatGPT/Codex (`feat/v2-architecture`, 17 commits la noche
  del 9 al 10 dic: arquitectura v2, precios trazables, asistente ITV,
  lista de reparación) quedó cerrado como fusionado: main = merge → P0 →
  arquitectura v2. Búsqueda de 31316786005 en el repo: 0 resultados.
- Hueco conocido: `public/draco/draco_decoder.wasm` (188 KB binario) no
  cabe en el snapshot UTF-8 del conector y no está en GitHub. Se regenera
  con `npm ci && node scripts/copy-draco-decoder.mjs`; el script y la
  nota sí están subidos. Sin vías inventadas ni tokens.

### P1/P2 — hecho, subido y fusionado a main

- 18 tickets (14 P1 + 4 P2): **14 hechos** (405, 407, 408, 410, 411,
  414, 415, 416, 420, 422, 423, 425, 426, 430) y 4 parciales honestos
  (412 clasificación de nodos sin aprobar, 417 sin draw calls de
  navegador, 427 presupuestos provisionales, 429 sin prueba con lector
  de pantalla). Parche de 31 archivos (+3.021/−582) verificado con
  `git apply --check` sobre clon prístino de la fusión P0.
- Tests **94/94** (13 archivos), `validate:data` y build en verde
  (inicial JS 73,47 kB + CSS 14,61 kB; visor diferido 831,66 kB).
- Destacado: `oem[]` con rol/alcance/verificado; manifiesto GLB con
  sha256 y conteos recalculados en validación; caducidad de precios
  provisional 90 días; RenderGate con pausa y reduced-motion; sombras
  solo en 15 nodos de carrocería (67 primitivas); dispose y
  webglcontextlost/restored; pins por id; 7 DTC únicos derivados de la
  semilla sin inventar descripción/severidad; accesibilidad (foco,
  aria-live, WASD con visor enfocado); `application.js` 603 → 279 líneas.
- GitHub: commit `e5b36379fe7ea262120a66d02f9defcd323ab0c0`,
  **PR #6 fusionado a main** con merge
  `fe371c8987c0fbf5b369e61ec2a247db939a253b` (2026-12-20 19:54 UTC),
  verificado leyendo main. Único archivo fuera: `.github/workflows/ci.yml`
  (la integración devuelve 403 al tocar workflows); cambio de CI
  pendiente de otra vía, anotado en el propio commit.

### Cierres documentados hoy (sin VIN ni datos inventados)

- **WCO-406/421 contrato de entidades**: contrato DTC/ITV/DIY/ETK
  redactado e implementado como `$defs` del esquema v3 + invariantes.
  5 estados ITV: `sin-reforma`, `reforma-documentable`,
  `reforma-con-proyecto`, `no-apto-via-publica`,
  `en-revision-sin-fuente`. Todo estado distinto del último exige versión
  de manuales y fuente con `supports: ["itv"]`. Sin fuente no hay
  dictamen: 0 volumen importado y 0 dictámenes sin fuente. Resumen en
  `docs/CONTRATO_ENTIDADES_WCO-406-421.md`.
- **WCO-428 superficie canónica**: decisión técnica de Muse con la
  autorización de Andres de no pedir aprobación técnica: **GitHub `main`
  es la superficie canónica de código y contrato de datos**; el espacio
  web es la superficie de presentación pública y consume datasets con
  sus marcas `verified`. El volumen del espacio (59/40/25/8/12.364) no
  se importa al repo hasta triple verificación por entidad contra el
  contrato 406; importar sin eso reintroduciría datos sin fuente.
  Detalle en `docs/CONVERGENCIA_WCO-428.md`.
- **Séptima referencia negra 34116771868**: sigue **bloqueada por
  precaución** en el piloto, con motivo técnico sin confirmar (consta en
  el sprint fase 1, no localizada en la memoria del proyecto). No se
  desbloquea ni se inventa motivo; se confirma o se retira cuando haya
  fuente (RealOEM/ETK por VIN).
- **WCO-403 auditoría independiente**: revisión interna hecha (7/7
  inyecciones de lista negra bloqueadas, ninguna ficha ofrece compra de
  referencias negras); sigue parcial hasta auditoría independiente de
  Jules/Codex, que Muse no puede auto-certificar.
- **Clon limpio de prueba**: no ejecutado hoy de punta a punta desde
  GitHub. Procedimiento pendiente: clonar main, `npm ci`,
  `node scripts/copy-draco-decoder.mjs`, `npm run validate:data`,
  `npm test`, `npm run build`. Hasta entonces no se afirma que un clon
  limpio funciona.

### Pendiente y por qué

1. VIN del coche: cierra amortiguador/muelle, 15 OEM hueco, variantes
   ETK y caja 5v/6v. Sin VIN, `verified: false`.
2. Pares de apriete e intervalos oficiales: fuente ISTA/TIS.
3. Fluidos salvo aceite: especificación/capacidad ISTA.
4. 35 códigos OBD nuevos: fuente abierta + live data real.
5. Defecto ITV leve/grave fuera de 9 ramas y piggyback: Manual de
   Procedimiento ITV v7.9 / Manual de Reformas.
6. Clasificación de nodos GLB (412) y licencia del GLB: aprobación.
7. Medición en navegador real: draw calls, FPS, memoria tras
   sustituciones, lector de pantalla, foco con teclado (417/429).
8. Políticas provisionales a ajustar: caducidad precio 90 días,
   presupuestos 427, límite GLB de usuario 15 MB/600k triángulos.
9. Clon limpio verificado (arriba) y `.github/workflows/ci.yml` de
   P1/P2, bloqueado por 403 de la integración al tocar workflows.
10. Bloque append-only en tablón/MASTER_CONTEXT de Drive: propuesta
    abajo, pegado pendiente de Andres.

## Registro anterior (resumen)

- 2026-12-15: auditoría técnica de Gemini aplicada entera en el espacio
  web a orden de Andres («Aplica todo lo verificado»): CMP Pre-LCI
  12147518628, lista negra purgada, VANOS/inyector/ABS confirmados,
  disco 34116854996, ITV 2026. Sprint ETK E87 completo: 1.046/1.046
  diagramas, 26.041 filas, 15.498 referencias únicas, catálogo web de
  12.364 referencias triple-verificadas. La misma auditoría re-subida el
  20 dic a Drive era byte a byte idéntica a la del 15: ya estaba aplicada.
- 2026-12-09/10: ChatGPT/Codex construyó la arquitectura v2 en
  `feat/v2-architecture` (PR #1): modularización, precios españoles
  trazables, asistente ITV, lista de reparación, limpieza de datos sin
  fuente. Esa rama es la base de todo lo anterior.

## [Propuesta de Muse] Bloque append-only para tablón / MASTER_CONTEXT

Pegar tal cual al final del documento destino, sin borrar nada anterior.
Muse no lo ha pegado en Drive: lo pega Andres o quien él designe.

> [Propuesta de Muse] Sprint pre-reset WebCocheOEM · 2026-12-20 ·
> append-only. Datasets fase 1-3 (61 piezas, 7 fluidos, 75 códigos OBD,
> 42 reglas ITV/151 ramas) integrados en el espacio web con marcas
> `verified`; auditoría fase 4 y backlog WCO-401..430. P0 fusionado y en
> GitHub main (PR #5, merge e0689f3) incluyendo la arquitectura v2 de
> ChatGPT (PR #1). P1/P2 hecho, probado (94/94) y en main (PR #6,
> merge fe371c8; fuera solo ci.yml por 403 de la integración). Contrato
> de entidades 406/421 y
> decisión de superficie canónica 428 documentados en el repo
> (`README-MUSE.md`, `docs/`). Séptima referencia negra 34116771868
> bloqueada por precaución sin motivo confirmado. Hueco: draco_decoder.wasm
> fuera de GitHub, regenerable con script. Pendiente de fondo: VIN,
> ISTA/TIS para pares/fluidos, Manual ITV v7.9, medición en navegador,
> auditoría independiente 403 y clon limpio verificado. Reglas intactas:
> nunca inventar OEM/pares/precios/dictámenes; solo sube a la web lo
> verificado por tercera vez.
>
> [Fin de la propuesta de Muse]

## Actualización 2026-12-20 noche — Variante UF31 confirmada y cierre de huecos fase 1

- Variante confirmada internamente por el propietario: **UF31**, E87 118i
  5 puertas N46, ECE, volante a la izquierda (UF32 sería derecha), manual,
  Pre-LCI 2004-07–2007-02. No se registra el identificador completo en
  ningún archivo. Fuentes de tipo: RealOEM
  UF31-EUR-07-2004-E87-BMW-118i y catálogos PartSouq/Leebmann
  (UF31 LHD manual / UF32 RHD).
- Fase 1 (`fase1-motor-n46b20b.json`, 61 piezas): meta actualizada a UF31.
  De los 15 huecos `oem_number: null`: **11 cerrados** con diagrama
  RealOEM UF31 abierto (juego juntas culata 11120391974 + junta
  11127509710/11127509711 por grosor, junta cárter 11137511224, retén
  delantero 11117511395, retén trasero 11117511396, mariposa
  13541439224, sensor presión aceite 12618611273, sensor nivel aceite
  12617501786, manguito superior 17127525023 + inferior 17127525022,
  tapón vaso 17117639020 sin presión en diagrama, lambda pre-cat
  11787530283, colector/catalizador EU4 18407525455);
  **3 candidatos `verified_oem_fitment: false`** (bomba aceite
  11277594471 e intercambiador 11427508967 solo en RealOEM UF32 gemelo
  abierto; colector admisión 11617522938 por Koed/ETK local, DISA no
  consta); **1 bloqueado** (electroventilador: 150W/300W/400W según
  opciones, sin lista de opciones no se elige). OEM/fitment verificado
  pasa de 42/61 a 53/61; `oem_number: null` queda 1/61; `verified`
  estricto sigue 0/61 por precio/par/intervalo. Lista negra nunca como
  fitment (verificado por aserción).
- Amortiguador delantero **bloqueado**: sin lista de opciones de fábrica
  no se puede cerrar S226A/S704A/estándar y la fecha de producción
  exacta es desconocida. Candidatos RealOEM UF31 diag. 31_0736:
  estándar 31316768915/31316768916 hasta 04/2005; deportivo
  S226A=Yes y S704A=No 31316768919/31316768920 hasta 04/2005.
- Caja: manual confirmado por tipo UF31; 5v S5D vs 6v GS6 sigue sin
  cerrar sin opciones/fecha.
