# Auditorías WCO-417 / 423 / 429 (borrador P1/P2, 2026-12-20)

## WCO-417 Rendimiento 3D — mediciones reproducibles
Comandos: `npm run build`, `node scripts/glb-manifest.mjs`, `npm run validate:data`.
- Inicial sin visor (build): index JS 73.476 B + CSS 14.611 B + HTML ~15,9 kB.
  GLB (2.468.864 B), chunk viewer y Draco quedan diferidos (WCO-409).
- GLB real parseado: 126 nodos, 121 mallas, 245 primitivas, 265.594 triángulos,
  19 texturas WebP, VRAM estimada 63.717.500 B (RGBA8+mipmaps, estimación).
- Sombras: 245 primitivas proyectaban; ahora solo 67 de los 15 nodos de
  carrocería declarados en `model3d.manifest.shadowCasterNodes` (WCO-411).
- Huecos NO rellenados con estimaciones: draw calls reales por frame y memoria
  GPU necesitan navegador con WebGL; `getRendererInfo()` los expone en runtime.
  Sin esa medición no se afirma FPS ni draw calls exactos.
- Pausa fuera de pantalla/oculta y reduced-motion: `src/ui/render-loop.js` + tests.

## WCO-423 Adversarios buscadores/ITV
Casos en `tests/p1p2.test.js` (describe WCO-423): referencia parcial 10 dígitos
avisa incompleta; referencia prohibida 31316786005 nunca se muestra como
displayReference; entrada null no rompe; `P` pide precisión; `P.0011` encuentra
VANOS; negación «no fuga…» genera aviso. ITV: descripción de otro ítem,
longitudes y borrador obsoleto en WCO-422. Ningún caso inventa datos.

## WCO-429 Accesibilidad/UX
Corregido en este borrador: foco conservado por `data-focus-key` (lista, build,
preparación), `aria-live` en ficha y resultados OBD, `#stage` enfocable con
etiqueta y WASD solo con visor enfocado, canvas con rol/etiqueta, pins
seleccionables desde lista equivalente, `:focus-visible`, reduced-motion en
CSS/visor, objetivos táctiles principales 44 px, favicon `./favicon.svg`.
Contraste calculado (WCAG): muted #5b6771 sobre fondo #eceff1 = 5,02:1;
sobre blanco 5,80:1; acento #1c69d4/blanco 5,22:1; amarillo ITV 4,14:1
(bajo AA para texto normal: vigilar/corregir); rojo ITV 5,35:1; oscuro muted 7,81:1.
Pendiente de prueba manual con lector de pantalla y teclado real (sin navegador
en este borrador): anunciar cambio de ficha/OBD y recorrer los 4 checks sin
perder foco. Severidad: media hasta esa prueba; no se afirma conformidad.
