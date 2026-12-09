# MASTER_CONTEXT.md — WebCocheOEM

Director: Andrés Felipe Blanco Gómez.  
Repo oficial público: https://github.com/andresfbgo/webcocheoem  
Coche piloto: BMW Serie 1 E87 118i Pre-LCI, N46B20B, UF31/UF32, 5 puertas.

## Producto y datos

Visor 3D con catálogo de piezas, buscador por síntomas y códigos OBD, simulador de mejoras, ITV España y builds. La semilla actual tiene 11 piezas y 6 mejoras; no se amplían datos sin fuentes comprobables. Referencias correctas conocidas: VANOS N46 11367560462 y brida trasera 11537583666. No mezclar N52 ni M54.

El modelo `models/bmw-e87.glb` (2,47 MB, Draco + WebP) procede de un mod LCI 2007–2011. Solo es una carrocería visual y no valida compatibilidad OEM Pre-LCI.

## Coordinación

- ChatGPT coordina la arquitectura y define las tareas de Jules.
- Gemini Pro contrasta e investiga en Drive.
- Muse participa en WebCocheOEM y aporta contexto operativo.
- Jules trabaja solo mediante Issues y pull requests.
- Codex audita los pull requests.
- Andrés decide y aprueba los cambios.

WebCocheOEM tiene prioridad; Joy Eslava sigue en segundo plano. Los cambios de arquitectura v2 están preparados en una rama y esperan la revisión de Andrés antes de integrarse o habilitar el trabajo de Jules.
