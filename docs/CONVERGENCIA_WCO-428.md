# WCO-428 — Convergencia repo ↔ espacio web

Estado: **decidido por Muse el 2026-12-20** con la autorización de
Andres de seguir sin aprobación técnica. Registro en `README-MUSE.md`.

## Decisión

- **GitHub `main` es la superficie canónica** de código, esquema y
  contrato de datos.
- El espacio web `webcocheoem-github` es la superficie de presentación
  pública: consume datasets con sus marcas `verified` y muestra lo no
  verificado como «sin verificar» con su fuente a contrastar.
- El volumen que vive en el espacio (59 fichas, 40 DTC, 25 reformas ITV,
  8 guías DIY, 12.364 referencias ETK buscables) **no se importa al repo
  en bloque**: cada entidad entra solo tras triple verificación y
  cumpliendo el contrato WCO-406/421 (`docs/CONTRATO_ENTIDADES_WCO-406-421.md`).
  Importar sin eso reintroduciría datos sin fuente, que es justo lo que
  WCO-401/402 purgaron.

## Divergencias conocidas y su resolución

- Disco delantero: semilla 34116854997 (erróneo) → 34116854996 284×22
  con fuente RealOEM UF32. Resuelto en main (PR #5).
- Amortiguador delantero: semilla 31316786005 (E90) → sin OEM comprable,
  `PENDIENTE_VIN_O_FUENTE`, compra bloqueada. Resuelto en main (PR #5);
  cierre definitivo con VIN.
- Esquema: v2 con conteos congelados 11/6 → v3 con `$defs/$ref` y
  contrato de entidades. Resuelto en main (PR #5).
- Lista negra: 2 referencias globales → 7 por vehículo con motivo; la
  séptima (34116771868) bloqueada por precaución, motivo sin confirmar.
- Conteos: repo 11 piezas/6 mejoras semilla frente a volumen del espacio
  (arriba). La diferencia es deliberada hasta la importación verificada
  por entidad; no es un error a «igualar» copiando.

## Orden de importación cuando toque

1. Entidades con fuente completa según contrato 406 (DTC, ITV, DIY, ETK).
2. Fichas con OEM+fitment verificados por tercera vez.
3. Resto solo como borrador `verified: false`, nunca comprable.
