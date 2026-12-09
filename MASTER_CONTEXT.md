# MASTER_CONTEXT.md — WebCocheOEM

Director y aprobador final: Andrés Felipe Blanco Gómez.
Repo oficial público: https://github.com/andresfbgo/webcocheoem
Vehículo inicial: BMW Serie 1 E87 118i Pre-LCI, motor N46B20B, UF31/UF32, 5 puertas.

## Dirección de producto

WebCocheOEM será una guía que identifica el vehículo, encuentra piezas, explica compatibilidad, compara compras y acompaña reparaciones con pasos y vistas 3D. La primera versión cubre únicamente el E87 118i Pre-LCI. Cada dato de precio, OEM, compatibilidad, reparación y legalidad debe quedar ligado a una fuente y al alcance de variante que esa fuente respalda.

La app actual es una base modular en Vite/ES Modules. Tiene catálogo semilla de 11 piezas y 6 modificaciones, búsqueda OBD, build y modelo GLB. El modelo es una carrocería LCI de BeamNG y sirve solo para orientación visual; no muestra piezas internas ni puntos seguros de trabajo.

## Reglas de confianza

- No inventar referencias, compatibilidades, precios, pares de apriete, tiempos, potencia o dictámenes ITV.
- VIN y matrícula no se envían ni guardan en la versión actual. La identificación por proveedor requiere licencia, revisión de privacidad y claves solo en servidor.
- Referencias VANOS N46: 11367560462; brida trasera: 11537583666. Rechazar referencias N52/M54: 11367585425 y 11537519710.
- Fuentes actuales y brechas están documentadas en data/e87-n46b20b.json, RADIOGRAFIA.md y ROADMAP.md.

## Equipo y PRs

- Codex es el autor principal del código en esta fase y puede avanzar sin aprobación paso a paso. Agrupa el trabajo en fases y PRs revisables.
- Muse aportó la forma inicial del producto.
- Gemini Pro investiga y contrasta en Drive.
- Jules revisa los PRs como segunda opinión independiente y puede recibir tareas puntuales.
- Andrés aprueba la integración final. No fusionar a main ni desplegar sin esa decisión.

## Estado

PR #1 (feat/v2-architecture) contiene la base modular y la primera fase: búsqueda OBD extraída, reglas de integridad, UI móvil ajustada, búsquedas de tiendas por OEM y tres fichas con fuentes de aplicación. VANOS y termostato muestran el precio observado en BMW UK (GBP). Sigue abierto, sin integrar. La UI aún no consulta VIN/matrícula ni tiene precio en vivo o instrucciones de reparación verificadas.

## Orden de trabajo

Seguir ROADMAP.md: cerrar base y comprobación visual; auditar el catálogo por fuente; resolver identificación con proveedor; construir compatibilidad trazable; añadir reparaciones documentadas y visualización 3D correcta; revisar ITV por reforma concreta.
