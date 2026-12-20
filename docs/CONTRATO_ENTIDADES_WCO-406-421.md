# Contrato de entidades DTC / ITV / DIY / ETK (WCO-406 + WCO-421)

Estado: **adoptado por Muse el 2026-12-20** con la autorización de Andres
de seguir sin aprobación técnica. Implementado como `$defs` en
`schemas/e87-n46b20b.schema.json` v3 y como invariantes en
`scripts/catalog-invariants.mjs`. No se ha importado volumen (0 DTC,
0 reformas, 0 guías, 0 referencias ETK nuevas en los datos del repo) ni
ningún dictamen ITV, par u OEM sin fuente. Registro completo en
`README-MUSE.md`.

## Principio común (3 capas)

Cada entidad declara qué afirma cada fuente vía `supports`
(`reference`, `vehicle-fitment`, `price`, `repair`, `legal`,
`performance`, `compatibility`, `dtc`, `itv`, `diy`, `etk`, `torque`).
Una afirmación sin fuente que la respalde no se muestra como verificada:
queda en estado borrador/pendiente/revisión.
`additionalProperties: false` en toda entidad.

## DTC (`dtc[]`)

- Campos: `id`, `code` (`^[PCBU][0-9]{4}$`), `vehicleId`, `titulo`,
  `estado` (`borrador` | `pendiente-fuente` | `verificado`), `triage`
  (`severidad`, `circulacion`, `ordenComprobacion` opcional),
  `relatedPartIds[]`, `sources[]`.
- Regla: `estado: verificado` exige ≥1 fuente con `supports: ["dtc"]`.
  Sin fuente solo cabe borrador/pendiente.

## Reforma ITV (`itvReforms[]`) — 5 estados

1. `sin-reforma`
2. `reforma-documentable`
3. `reforma-con-proyecto`
4. `no-apto-via-publica`
5. `en-revision-sin-fuente`

- Campos: `id`, `nombre`, `vehicleId`, `upgradeId` (nullable), `estado`,
  `manual` (`reformasVersion`, `procedimientoVersion`, `checkedAt`),
  `sources[]`.
- Regla: todo estado distinto de `en-revision-sin-fuente` exige `manual`
  con ambas versiones y ≥1 fuente con `supports: ["itv"]`. Sin fuente ni
  versión de manual, el único estado posible es
  `en-revision-sin-fuente`.
- Pendiente WCO-421: importar la matriz de reformas tras triple
  verificación contra Manual de Reformas y Procedimiento ITV v7.9,
  asignar estado por reforma y que `worstItv` deje de ser constante.
  Hasta entonces, ningún dictamen nuevo.

## Guía DIY (`diyGuides[]`)

- Campos: `id`, `titulo`, `vehicleId`, `partIds[]`, `safetyLevel`,
  `torqueSpecs[]`, `sources[]`.
- `torqueSpecs[]`: `label`, `valueNm` (número > 0 o `null` pendiente),
  `sources[]`. Par numérico exige fuente con `supports: ["torque"]`;
  sin fuente, `valueNm: null`. Nunca se inventa un par.

## Referencia ETK (`etkReferences[]`)

- Campos: `id`, `reference` (11 dígitos), `vehicleId`, `diagramId`,
  `partId` (nullable), `variantStatus` (`variante-sin-confirmar` |
  `confirmada-vin` | `no-aplica`), `quantityPerCar` (entero o `null`: la
  fuente ETK registrada no publica cantidad por coche), `sources[]`.
- Regla: ≥1 fuente con `supports: ["etk"]`. La lista negra por vehículo
  también se aplica a referencias ETK del piloto. Aplicabilidad exacta al
  118i Pre-LCI: `variante-sin-confirmar` hasta VIN/ETK oficial.

## Decisiones cerradas y abiertas

- Cerrado: contrato y nombres de los 5 estados ITV adoptados (arriba).
- Abierto: caducidad de precios (provisional 90 días en P1/P2),
  presupuestos de peso 427, séptima referencia negra 34116771868
  bloqueada por precaución, VIN, superficie canónica (ver
  `docs/CONVERGENCIA_WCO-428.md`).
