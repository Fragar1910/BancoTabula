# Audit Report: Banco Tabula · Crédito 24/7 con fondo monetario tokenizado

> **Fecha:** 2026-12-13
> **Auditor:** `sdd:spec-auditor` (Mode Audit, completo)
> **Versión specs auditada:** commit `49255bb` (tras `reconcile`)
> **Documentos analizados:** 16: `spec/domain.md`, `spec/use-cases.md`, `spec/workflows.md`, `spec/contracts.md`, `spec/nfr.md`, `spec/adr/ADR-001…009` + `README.md`, y `requirements/REQUIREMENTS.md` como fuente de trazas
> **Contexto cruzado (no auditado):** `test/TEST-PLAN.md`, `test/TEST-MATRIX-*.md`, `reverse-engineering/ANALYSIS.md`, `task/TASK-DEFECTS.md`
> **Principio:** se audita la especificación como contrato. No se proponen implementaciones; cada hallazgo termina en una pregunta.

---

## 3C Spec Verification

| Dimension | Pass | Fail | Verdict |
|---|---|---|---|
| Completeness | 3/5 | SC01 (14 REQ sin traza a spec), SC05 (eslabón BDD incompleto) | **FAIL** |
| Correctness | 2/5 | SR01 (UC-008 contradice INV-004), SR02 (4 contradicciones), SR04 (estados no canónicos) | **FAIL** |
| Coherence | 1/5 | SH01 (sin glosario), SH02 («tesorería»), SH04 (grifo «por día» frente a 24 h), SH05 (UC-012…015 sin plantilla) | **FAIL** (aviso) |

**Gate: FAIL.** Resolver los hallazgos de Completeness y Correctness antes de `plan-architect`.

Checks que pasan: SC02 (todo UC/WF traza a algún REQ), SC03 (existen domain, use-cases, workflows, contracts, nfr y adr; estructura de fichero único por tipo), SC04 (sin TBD/TODO/NEEDS CLARIFICATION), SR03 (los 10 INV referenciados existen), SR05 (roles de UC-011/UC-015 alineados con la matriz de `contracts.md` §7), SH03 (155/155 referencias resuelven).

---

## Resumen Ejecutivo

| Categoría | Hallazgos | Críticos | Altos | Medios | Bajos |
|---|---|---|---|---|---|
| Ambigüedades | 5 | 0 | 1 | 3 | 1 |
| Reglas implícitas | 2 | 0 | 1 | 0 | 1 |
| Silencios peligrosos | 4 | 0 | 2 | 2 | 0 |
| Ambigüedades semánticas | 2 | 0 | 0 | 2 | 0 |
| Contradicciones | 4 | 0 | 3 | 1 | 0 |
| Specs incompletas | 3 | 0 | 0 | 3 | 0 |
| Invariantes débiles | 3 | 0 | 0 | 3 | 0 |
| Riesgos evolución | 1 | 0 | 0 | 1 | 0 |
| Decisiones sin ADR | 1 | 0 | 0 | 0 | 1 |
| **TOTAL** | **25** | **0** | **7** | **15** | **3** |

## Baseline Delta

> Compared against: N/A (primera auditoría). **No se ha encontrado `audits/AUDIT-BASELINE.md`: todos los hallazgos son nuevos.**

| Métrica | Cantidad |
|---|---|
| Hallazgos nuevos (new) | 25 |
| Persistentes / regresión | 0 / 0 |
| Resueltos desde el último audit | — |
| Excluidos por baseline | 0 |

> Nota: AMB-001, CON-002 y CON-003 los **introdujo o dejó a medias el propio `reconcile`**: reformuló REQ-LIQ-005, INV-004 y REQ-ORACLE-005 sin propagar el cambio a UC-008, `nfr.md`, `contracts.md` ni WF-003. Es exactamente lo que este paso del pipeline tiene que detectar.

## Quality Scorecard

| Metric | Value | Target | Status |
|---|---|---|---|
| Spec Defect Density | 0 críticos / 16 docs = 0 | < 2 | PASS |
| Traceability Coverage | 88/102 REQ (sin roadmap) = 86 % | 100 % | **FAIL** |
| Orphan Rate | 0/15 UC = 0 % | 0 % | PASS |
| Clarification Density | 0 / doc | 0 | PASS |
| Audit Pass Rate | 10/16 docs sin Alto ni Crítico = 62,5 % | > 90 % | **FAIL** |
| Cross-Reference Validity | 155/155 = 100 % | 100 % | PASS |
| **Overall Quality Gate** | | ALL PASS | **FAIL** |

---

## Hallazgos por Categoría

### CAT-01: Ambigüedades

#### AMB-001: «Caída moderada del NAV» sin cuantificar en un invariante
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Estado** | new (introducido por `reconcile` DIV-002) |
| **Ubicación** | `requirements/REQUIREMENTS.md` REQ-LIQ-005 («AND the NAV drop … is moderate»); `spec/domain.md` §3 INV-004 («con una caída moderada del NAV») |
| **Problema** | La condición que delimita cuándo se cumple INV-004 no tiene valor. Un invariante sin umbral no es verificable: TG-05 y L5/L6 de TEST-MATRIX-CREDIT no pueden tener oráculo de test. |
| **Pregunta** | ¿Cuál es la caída máxima del NAV (en % desde el último punto con LTV ≤ 80 %) para la que una liquidación del 50 % debe restaurar HF ≥ 1? ¿Se deriva de LTV, umbral y bonus (y entonces debe escribirse la fórmula) o es un parámetro de negocio? |
| **Docs relacionados** | `task/TASK-DEFECTS.md` CR-001; ADR-004; `test/TEST-PLAN.md` TG-05 |

#### AMB-002: «En minutos» sin valor
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `requirements/REQUIREMENTS.md` §0 y REQ-NFR-AVL-001 («complete within minutes»); `spec/nfr.md` REQ-NFR-AVL-001 |
| **Problema** | El atributo de calidad central de la propuesta de valor (crédito en minutos) no tiene métrica ni condición de medida (bloques, confirmaciones, latencia del RPC). |
| **Pregunta** | ¿Cuál es el tiempo máximo (p. ej. p95, en minutos) desde la firma de `borrow` hasta los EUR en la billetera, y con cuántas confirmaciones en Polygon? |
| **Docs relacionados** | `spec/workflows.md` WF-001; ADR-007 (RPC público sin SLA) |

#### AMB-003: «Guardia 24/7» sin tiempo de respuesta del guardián
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `requirements/REQUIREMENTS.md` REQ-NFR-CMP-002; `spec/use-cases.md` UC-010; ADR-002 («con el oráculo suspendido no se puede liquidar») |
| **Problema** | Mientras el oráculo está suspendido no se presta, no se retira ni se **liquida**. La spec no acota cuánto puede durar la revisión humana, así que el riesgo de mercado durante la suspensión queda indefinido. |
| **Pregunta** | ¿Cuál es el tiempo máximo de reacción del guardián tras `CircuitBreakerTripped` (DORA)? ¿Qué ocurre si se supera: escalado, liquidación con el último NAV válido…? |
| **Docs relacionados** | `spec/workflows.md` WF-003; REQ-LIQ-006 |

#### AMB-004: Grifo «por día» frente a «24 h desde la última llamada»
| Campo | Valor |
|---|---|
| **Severidad** | Bajo |
| **Ubicación** | REQ-DEMO-001 («up to 1 000 EURd per day»); REQ-DEMO-005 («within 24 h of the caller's previous call»); `spec/contracts.md` §5 |
| **Problema** | «Por día» admite la lectura de día natural; los otros dos documentos describen una ventana deslizante. |
| **Pregunta** | ¿Se unifica REQ-DEMO-001 con la ventana deslizante de 24 h? |
| **Docs relacionados** | `test/TEST-MATRIX-TOKEN-KYC.md` F1 |

#### AMB-005: Comparativa de estrés con supuestos sin fuente
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | REQ-WEB-007 («orientative Aave-like parameters», «sensitivity 1/50», «drop presets»); `spec/use-cases.md` UC-014 |
| **Problema** | Lo primero que ve el público en `/demo` (pestaña por defecto) se basa en parámetros «orientativos» y en una sensibilidad supuesta del monetario frente a bitcoin sin referencia. Uno de los presets afirma un hecho de mercado («Dic. 2026: −28 % en 7 días») que la spec no respalda. |
| **Pregunta** | ¿Cuáles son las fuentes de los parámetros de bitcoin, del factor 1/50 y del preset de diciembre de 2026? ¿Deben citarse en la UI o marcarse como hipótesis? |
| **Docs relacionados** | `findings/FINDINGS-REPORT.md` F-23 |

### CAT-02: Reglas Implícitas

#### IMP-001: Un cambio de tarifas se aplica retroactivamente al periodo no devengado
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | `spec/contracts.md` §4.1 `setFeeParams` («sin devengar las posiciones existentes»); REQ-FEE-001 / REQ-FEE-005 (el devengo solo ocurre al tocar la posición); REQ-RISK-001 |
| **Problema** | Si `RISK_ROLE` cambia `referenceRateBps` o `custodyFeeBps`, el nuevo tipo se aplica a todo el tiempo transcurrido desde la última interacción de cada posición, incluido el anterior al cambio. Ningún requisito dice si eso es lo deseado; para un banco es una cuestión de transparencia de precios. |
| **Pregunta** | ¿Un cambio de tarifas debe aplicarse solo desde su fecha efectiva? ¿Debe existir preaviso al cliente o un timelock (REQ-NFR-SEC-005)? |
| **Docs relacionados** | ADR-003; REQ-NFR-SEC-005 |

#### IMP-002: El liquidador paga también las comisiones y el bonus se calcula sobre ellas
| Campo | Valor |
|---|---|
| **Severidad** | Bajo |
| **Ubicación** | REQ-LIQ-009; REQ-CREDIT-007 (comisiones primero); `spec/contracts.md` §4.1 `liquidate` |
| **Problema** | Como el banco es a la vez liquidador y destinatario de las comisiones (treasury), en una liquidación se paga a sí mismo y además cobra un bonus del 2 % sobre esa parte. Está descrito, pero la intención de negocio no figura. |
| **Pregunta** | ¿El bonus debe aplicarse sobre el total pagado o solo sobre la deuda? |
| **Docs relacionados** | ADR-004, ADR-005 |

### CAT-03: Silencios Peligrosos

#### SIL-001: Sin política para el colateral de un cliente con KYC caducado
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | REQ-CREDIT-019 («the collateral stays locked»); `spec/use-cases.md` UC-007 A4; `spec/workflows.md` WF-002 (estado «Bloqueada» sin transición de salida salvo renovar el KYC); REQ-DEMO-003 (KYC de visitantes de 30 días) |
| **Problema** | La spec describe que el colateral queda bloqueado, pero no dice qué debe ocurrir: ni la vía de devolución de activos del cliente (¿`forcedTransfer` del agente?), ni plazos, ni quién decide. Afecta a activos de clientes y, en la demo, a todos los visitantes a los 30 días. |
| **Pregunta** | ¿Cuál es el procedimiento para devolver el colateral a un cliente sin KYC vigente y sin deuda? ¿Y con deuda? |
| **Docs relacionados** | REQ-TOKEN-004 (forcedTransfer); `findings/FINDINGS-REPORT.md` F-03 |

#### SIL-002: Sin procedimiento de renovación de las identidades de infraestructura
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | REQ-KYC-005 (pool, admin y tesorería con 365 días); REQ-KYC-002 (verificación vigente); `spec/contracts.md` §2 (el token exige `to`/`from` verificados) |
| **Problema** | Al caducar la identidad del pool se bloquean aportaciones, retiradas y liquidaciones de **todos** los clientes. Ningún documento define quién la renueva, cuándo ni con qué alerta. |
| **Pregunta** | ¿Las identidades de infraestructura deben caducar? Si sí, ¿qué proceso y qué alerta garantizan su renovación antes del vencimiento? |
| **Docs relacionados** | `findings/FINDINGS-REPORT.md` F-02; ADR-001 |

#### SIL-003: Deuda incobrable sin tratamiento
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | REQ-LIQ-007 («SHALL keep the remaining debt on the position»); `spec/workflows.md` WF-002 (estado «Deuda incobrable» sin salida); ADR-004 |
| **Problema** | No se especifica cómo se reconoce la pérdida, si la deuda sigue devengando interés y custodia, ni si el cliente sigue obligado fuera de cadena. |
| **Pregunta** | ¿La deuda incobrable deja de devengar? ¿Hay operación de cancelación (write-off) y quién la ejecuta? |
| **Docs relacionados** | REQ-FEE-001/002 |

#### SIL-004: Cambio de parámetros de riesgo con posiciones abiertas
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | REQ-RISK-001/002 (`RISK_ROLE` cambia LTV y umbral en cualquier momento); REQ-NFR-SEC-005 (timelock solo en estado `planned`); REQ-LIQ-002 |
| **Problema** | Bajar el umbral de liquidación puede convertir en liquidables al instante posiciones sanas. La spec no prevé periodo de gracia ni preaviso en la demo ni en el piloto. |
| **Pregunta** | ¿Los cambios de `RiskParams` deben afectar a posiciones existentes de inmediato, tras un plazo, o solo a nuevas disposiciones? |
| **Docs relacionados** | IMP-001 |

### CAT-04: Ambigüedades Semánticas

#### SEM-001: «Tesorería» designa dos actores distintos
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `requirements/REQUIREMENTS.md` §0 actores («Tesorería de empresa (prestatario)», «Tesorería del banco»); REQ-FEE-004 (`treasury`); `spec/use-cases.md` UC-003…007 («Tesorería de empresa»); `spec/workflows.md` WF-001 («Tesorería → Pool», «comisiones a tesorería»). 15 apariciones. |
| **Problema** | El mismo término nombra al cliente prestatario, a la tesorería del banco (`LENDER_ROLE`/`LIQUIDATOR_ROLE`) y a la dirección `treasury` que cobra comisiones. En WF-001 «Tesorería → Pool: repay» y «comisiones a tesorería» aparecen en la misma fila con sentidos distintos. |
| **Pregunta** | ¿Se adoptan términos canónicos distintos (p. ej. «Prestatario», «Tesorería del banco», «dirección de cobro de comisiones») en todos los documentos? |
| **Docs relacionados** | INC-001 (no hay glosario) |

#### SEM-002: El conjunto de estados de la posición no es canónico
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/workflows.md` WF-002 (8 estados en la tabla principal más «Bloqueada», «Liquidable (aparente)» y «Deuda incobrable» en la tabla adicional; «EnRiesgo» declarado informativo); `spec/domain.md` ENT-005 («Estados: ver WF-002»); `specs/diagramas/estados-posicion.mmd` (8 estados) |
| **Problema** | No hay una lista única de estados con su condición formal; tres fuentes dan conjuntos distintos, y dos «estados» (EnRiesgo, Liquidable aparente) no lo son on-chain. |
| **Pregunta** | ¿Cuál es la lista canónica de estados de la posición y la condición (sobre `isVerified`, `creditLimit`, `collateral`, obligaciones y HF) que define cada uno? |
| **Docs relacionados** | `task/TASK-DEFECTS.md` TASK-DEF-005 |

### CAT-05: Contradicciones Entre Documentos

#### CON-001: Retirada de colateral con NAV caducado: ¿prohibida siempre o solo con deuda?
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | Dicen «siempre»: `spec/domain.md` INV-003 («No se presta **ni se retira colateral** con un NAV caducado»), REQ-CREDIT-006 («SHALL reject `borrow` and `withdrawCollateral`»), `spec/use-cases.md` UC-007 A1. Dicen «solo si hay obligaciones»: `spec/contracts.md` §4.2 (`withdrawCollateral`: «si hay obligaciones, comprueba el LTV … con `getNAV`»), REQ-CREDIT-011, `test/TEST-MATRIX-CREDIT.md` W3 («no consulta el NAV»). |
| **Problema** | Dos grupos de documentos afirman reglas incompatibles para el mismo caso: retirada sin deuda con el oráculo suspendido. `reconcile` no lo detectó porque cada documento es coherente con su origen (SPEC frente a código). |
| **Pregunta** | ¿Debe permitirse la retirada de colateral sin obligaciones cuando el NAV está caducado o suspendido? Según la respuesta, ¿se corrige INV-003 o se abre un defecto de código? |
| **Docs relacionados** | WF-003 («`borrow`, `withdraw` y `liquidate` revierten»), DIV-003 |

#### CON-002: `resume()` especificado de dos formas
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | REQ-ORACLE-005 (reconciliado: «without altering the NAV timestamp») frente a `spec/contracts.md:40` («`suspended = false` y `updatedAt = now`») y `spec/workflows.md:63` WF-003 («Válido (y `updatedAt = now`, IR-06)») |
| **Problema** | El requisito fija un comportamiento, y el contrato de interfaz y el workflow describen el contrario como especificación, sin marcarlo como defecto (REQ-ORACLE-010 sí está marcado DEFECT). Quien implemente TASK-DEF-001 leyendo `contracts.md` reproducirá el defecto. |
| **Pregunta** | ¿Se actualizan `contracts.md` §3 y WF-003 para reflejar REQ-ORACLE-005 y anotar el comportamiento actual como defecto (TASK-DEF-001)? |
| **Docs relacionados** | `task/TASK-DEFECTS.md` TASK-DEF-001; `reconciliation/RECONCILIATION-REPORT.md` DIV-004 |

#### CON-003: El resultado de la liquidación se describe de forma incompatible
| Campo | Valor |
|---|---|
| **Severidad** | Alto |
| **Ubicación** | `spec/use-cases.md:62` UC-008 «Postcondición: HF ≥ 1 (INV-004)» y `spec/nfr.md:16` REQ-NFR-LIQ-001 «la posición vuelve a estar sana», frente a `spec/domain.md` INV-004 y REQ-LIQ-005 reconciliados (solo con caída moderada) y UC-008 A3 (deuda incobrable) |
| **Problema** | UC-008 se contradice a sí mismo: su postcondición absoluta es incompatible con su propio flujo A3. Además, dos documentos mantienen la redacción anterior a la reconciliación. |
| **Pregunta** | ¿Se alinean la postcondición de UC-008 y el escenario de REQ-NFR-LIQ-001 con INV-004 (tras resolver AMB-001)? |
| **Docs relacionados** | AMB-001, CR-001 |

#### CON-004: REQ-NFR-SEC-002 afirma una cobertura de invariantes que el plan de pruebas desmiente
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/nfr.md` REQ-NFR-SEC-002 (estado `active`: «28 tests … cover INV-001…006»), frente a `test/TEST-PLAN.md` §2 (INV-003 e INV-006 parciales, INV-004 solo con caída moderada) y TEST-ANALYSIS TG-01/02/05 |
| **Problema** | Un NFR declarado como cumplido no lo está según el plan de pruebas del mismo repositorio. |
| **Pregunta** | ¿REQ-NFR-SEC-002 pasa a «parcial» hasta que se implementen TG-01, TG-02 y TG-05? ¿O se redefine el criterio de verificación? |
| **Docs relacionados** | `test/TEST-MATRIX-CREDIT.md` W4, W5, L5 |

### CAT-06: Especificaciones Incompletas

#### INC-001: No existe glosario
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/` (no hay glosario); términos con varias formas: «participaciones/BTMF/tMMF/EUTBL», «obligaciones/deuda + comisiones», «línea/límite/creditLimit», «Riesgos/guardián/GUARDIAN_ROLE» |
| **Problema** | CHECK-SH01 no se puede evaluar. Origen directo de SEM-001. |
| **Pregunta** | ¿Se crea un glosario (p. ej. una sección en `spec/domain.md`) con el término canónico, sus sinónimos prohibidos y el símbolo de código? |
| **Docs relacionados** | SEM-001, SEM-002 |

#### INC-002: 14 requisitos sin traza a ningún documento de `spec/`
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `requirements/REQUIREMENTS.md`: REQ-CREDIT-014, REQ-FEE-005, REQ-FEE-006, REQ-KYC-005, REQ-KYC-006, REQ-OPS-002\*, REQ-OPS-005\*, REQ-ORACLE-006, REQ-ORACLE-012, REQ-WEB-006, REQ-WEB-008, REQ-WEB-009, REQ-WEB-010, REQ-WEB-011 (\* solo mediante el comodín «REQ-OPS-\*» en `nfr.md`) |
| **Problema** | CHECK-SC01 falla. La mayoría se añadió en el reverse-engineer y no se enlazó con ningún UC, WF ni contrato. |
| **Pregunta** | ¿A qué UC, WF o sección de `contracts.md` corresponde cada uno? ¿Se eliminan los comodines «REQ-X-\*» en favor de identificadores explícitos? |
| **Docs relacionados** | REQUIREMENTS §14 (traza a código, no a spec) |

#### INC-003: UC-012…UC-015 no siguen la plantilla de caso de uso
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/use-cases.md` UC-012, UC-013, UC-014, UC-015 (sin precondiciones, flujos alternativos ni postcondiciones); UC-005 (sin alternativos) |
| **Problema** | UC-012 (demo on-chain) no cubre: red equivocada (REQ-WEB-010), contratos no desplegados (REQ-WEB-010), firma rechazada, falta de POL para gas, grifo en cooldown, ni la línea que nace con HF = 0 (REQ-FEE-007). UC-015 agrupa cinco actores sin flujo. |
| **Pregunta** | ¿Se completan los flujos alternativos y las postcondiciones de UC-012…015? ¿UC-015 se divide en un caso de uso por actor? |
| **Docs relacionados** | REQ-WEB-008…011 (INC-002) |

### CAT-07: Invariantes Débiles o Ausentes

#### INV-W01: INV-005 depende de precondiciones no escritas
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/domain.md` INV-005 («45 000 € exactos»); REQ-FEE-001 reconciliado (capitalización por interacción); REQ-FEE-002 (custodia sobre el valor del colateral) |
| **Problema** | El resultado exacto solo se cumple con un único periodo de devengo (sin interacciones intermedias), NAV constante en 1,00 y parámetros del piloto. Con interacciones mensuales o un NAV que sube, el importe difiere. Sin esas condiciones, el invariante es falso. |
| **Pregunta** | ¿Se reescribe INV-005 con sus precondiciones (un periodo, NAV = 1,00, parámetros de REQ-RISK-004) o como cota (≥ 45 000 €)? |
| **Docs relacionados** | `test/TEST-PLAN.md` TG-07 |

#### INV-W02: No hay invariante de contabilidad del pool
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/domain.md` §5 (INV-007 cubre `totalCollateral`; no hay equivalente para `totalDebt`); REQ-CREDIT-017 (`utilizationBps` usa `totalDebt`); ENT-008 |
| **Problema** | `totalDebt` incluye intereses y se reduce en devoluciones y liquidaciones, pero ningún invariante dice que deba igualar Σ `debt` de las posiciones. `utilizationBps` depende de ello. |
| **Pregunta** | ¿Se añade el invariante `totalDebt = Σ position.debt`, y se aclara si incluye o no la deuda incobrable? |
| **Docs relacionados** | SIL-003 |

#### INV-W03: La regla de LTV solo es invariante tras `borrow`
| Campo | Valor |
|---|---|
| **Severidad** | Medio |
| **Ubicación** | `spec/domain.md` INV-002 («Tras cualquier `borrow`…»); REQ-CREDIT-011 (la retirada mantiene el LTV, solo como requisito) |
| **Problema** | La propiedad de seguridad real es «después de cualquier operación iniciada por el cliente, obligaciones ≤ valor × LTV». Está repartida entre un INV y un REQ, y no cubre el devengo (que puede superar el LTV sin acción del cliente, como es esperable). |
| **Pregunta** | ¿Se generaliza INV-002 a `borrow` y `withdrawCollateral`, y se explicita que el devengo puede superar el LTV (hasta el umbral de liquidación)? |
| **Docs relacionados** | `test/TEST-PLAN.md` §1 (invariantes stateful inexistentes) |

### CAT-08: Riesgos de Evolución Futura

#### EVO-001: Parámetros del piloto copiados en cuatro sitios
| Campo | Valor |
|---|---|
| **Severidad** | Medio (máximo de la categoría) |
| **Ubicación** | REQ-RISK-004 (valores del piloto); `spec/contracts.md` §4.4 (límites); ADR-006 (solo cubre la duplicación del simulador); `reverse-engineering/ANALYSIS.md` §6 (los valores están también en `Deploy.s.sol`, `config/contracts.ts`, la landing y `StressCompare`) |
| **Problema** | Cambiar un parámetro de riesgo (algo previsto: REQ-RISK-001) obliga a tocar cuatro lugares sin que ninguna spec indique cuál es la fuente de verdad para la web. |
| **Pregunta** | ¿Cuál es la fuente autoritativa de los parámetros que muestra la web: la cadena (`risk()`, `fees()`, `heartbeat()`) o una configuración? ¿Se documenta en un ADR? |
| **Docs relacionados** | TASK-DEF-003 |

### CAT-09: Decisiones Implícitas Sin ADR

#### ADR-G01: Pausa del token por el agente de transferencias, no por el guardián
| Campo | Valor |
|---|---|
| **Severidad** | Bajo |
| **Ubicación** | REQ-NFR-CMP-002 y REQ-OPS-004 (reconciliados, DIV-006); `spec/adr/` (ningún ADR lo recoge); SPEC §8 original («pausa de emergencia en token y pool» bajo Riesgos) |
| **Problema** | La reconciliación aceptó separar quién pausa el pool y quién pausa el token. Es una decisión de gobierno operativo (DORA) que no tiene ADR con alternativas (p. ej. dar `GUARDIAN_ROLE` al token). |
| **Pregunta** | ¿Se documenta en un ADR por qué el token lo pausa el agente de la gestora y no la guardia 24/7 del banco? |
| **Docs relacionados** | ADR-001, ADR-009 |

---

## Hallazgos Excluidos por Baseline

> 0 hallazgos excluidos (no hay baseline).
> No se reportan por la regla 2 (decisión documentada en un ADR): el oráculo de una fuente (ADR-002), la capitalización por interacción (ADR-003), el banco como liquidador único (ADR-004), la escala ×1 000 del simulador (ADR-006) y el KYC autoservicio en testnet (ADR-008).

## Documentos No Analizados

- `specs/SPEC.md` y `specs/diagramas/*`: documentación fuente original; ya se ha importado y reconciliado.
- `test/`, `plan/`, `task/`: fuera del alcance de spec-auditor (solo como contexto cruzado). `plan/` y `task/` están `stale`.

## Recomendaciones de Priorización

1. **Críticos:** ninguno.
2. **Altos (resolver antes de `plan-architect`):** CON-001 (retirada con NAV caducado), CON-002 (`resume`), CON-003 (postcondición de la liquidación), AMB-001 (umbral de INV-004), IMP-001 (tarifas retroactivas), SIL-001 (colateral bloqueado por KYC), SIL-002 (renovación de las identidades de infraestructura).
3. **Medios:** INC-002, INC-001 y SEM-001 (en ese orden: glosario y luego términos), SEM-002, CON-004, INV-W01…W03, AMB-002, AMB-003, AMB-005, SIL-003, SIL-004, INC-003, EVO-001.
4. **Bajos:** AMB-004, IMP-002, ADR-G01.

> **Siguiente paso:** responder las preguntas y ejecutar `/sdd:spec-auditor --fix`. Los hallazgos que cambien el significado de requisitos (AMB-001, IMP-001, SIL-001, SIL-002, CON-001) generarán impacto hacia arriba y pasarán a `/sdd:req-change`.
