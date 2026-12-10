# MASTER_CONTEXT.md — WebCocheOEM

Director y aprobador final: Andrés Felipe Blanco Gómez.
Repo oficial público: https://github.com/andresfbgo/webcocheoem
Vehículo inicial: BMW Serie 1 E87 118i Pre-LCI, motor N46B20B, UF31/UF32, 5 puertas.

## Dirección de producto

WebCocheOEM será una guía que identifica el vehículo, encuentra piezas, explica compatibilidad, compara compras y acompaña reparaciones con pasos y vistas 3D. La primera versión cubre únicamente el E87 118i Pre-LCI. Cada dato de precio, OEM, compatibilidad, reparación y legalidad debe quedar ligado a una fuente y al alcance de variante que esa fuente respalda.

La app actual es una base modular en Vite/ES Modules. Tiene catálogo semilla de 11 piezas y 6 modificaciones, búsqueda OBD, build y modelo GLB. El modelo es una carrocería LCI de BeamNG y sirve solo para orientación visual; no muestra piezas internas ni puntos seguros de trabajo. El flujo ITV puede generar un resumen local para preguntar por una modificación, sin emitir dictamen ni enviar datos a terceros.

La selección de la build se conserva en el navegador local junto al estado de cada elemento y una lista personal previa a reparar: confirmar variante, referencia, procedimiento y medios. Es una nota del usuario, no una verificación técnica ni instrucciones de desmontaje. No guarda VIN ni matrícula ni sincroniza esos datos.

## Reglas de confianza

- No inventar referencias, compatibilidades, precios, pares de apriete, tiempos, potencia o dictámenes ITV.
- Los precios comerciales se refieren a España y EUR. Se permiten rangos orientativos de hasta ±25% basados en ofertas españolas con fuente y fecha, distinguiendo pieza genuina/OE/aftermarket e indicando IVA/portes si se conocen; no son cotizaciones ni validan el ajuste al coche.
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

PR #1 (feat/v2-architecture) contiene la base modular, búsqueda OBD, reglas de integridad y fuentes iniciales. La interfaz ya prioriza rutas de diagnóstico, piezas, build e ITV antes del visor 3D. Muestra ofertas españolas para filtro original, VANOS, brida, termostato, Valvetronic y una referencia BMC comparable como rangos orientativos ±25%, con clase de producto y fecha; el ajuste por VIN y los portes deben confirmarse aparte. Se retiraron dos observaciones de AUTODOC por sus condiciones sobre reproducción de datos. También se eliminaron del catálogo pares, tiempos, mano de obra, rendimiento y juicios ITV heredados sin fuente. La build incluye una lista personal de preparación y permite abrir la consulta ITV desde cada elemento; ninguna de las dos funciones confirma que la pieza, la persona o el procedimiento sean aptos. La búsqueda por VIN/matrícula, el precio en vivo y las instrucciones de reparación verificadas siguen pendientes.

## Orden de trabajo

Seguir ROADMAP.md: priorizar flujos utilizables de diagnóstico, cambio de piezas, build e ITV; auditar referencias y precios españoles; implementar compatibilidad con fuentes y reparaciones documentadas; resolver identificación con proveedor autorizado; ampliar después las capas y el despiece 3D Pre-LCI.
