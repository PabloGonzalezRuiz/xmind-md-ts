# 04D.4 — Laboratorio experimental comparativo

Fecha: 2026-12-02. Base de comparación: `a4f38c6` (04D.3). Solo datos sintéticos y artefacto público AUD-009. No modifica core, Python de referencia ni dependencias de producción. No interpreta el fixture Matrix como documento certificado por Desktop.

## Reproducción

Desde la raíz del repositorio, con Node 24 y Python 3.12 (local: Node 24.22.3):

```sh
npm ci --prefix research/experimental-comparison --ignore-scripts --no-audit --no-fund
git clone https://github.com/tobyqin/xmindparser.git baselines/xmindparser
git -C baselines/xmindparser checkout 86cb671c49b6212ed641b8cb225d659f4ca31bde
node research/experimental-comparison/probe.mjs
python research/experimental-comparison/probe.py baselines/xmindparser
```

El workflow `experimental-comparison.yml` fija la revisión Python, usa lockfile independiente y publica informes JSON y el archivo sintético. No requiere secretos ni acceso a documentos privados. No se distribuye el código de dependencias con el paquete principal.

## L01 — Inventario fijado

| Candidato | Versión/revisión | Licencia declarada e inspeccionada | Uso |
|---|---|---|---|
| JSZip | 3.10.1 | MIT o GPLv3 (se considera MIT) | baseline ZIP, ya transitivo del SDK |
| fflate | 0.8.3 | MIT | ZIP alternativo |
| unist-util-select | 5.1.0 | MIT | selección sobre proyección unist |
| fast-check | 4.11.0 | MIT | generativos, solo laboratorio |
| xmindparser | `86cb671c49b6212ed641b8cb225d659f4ca31bde` | MIT | lectura comparativa, sin instalar ni modificar el proyecto Python propio |

Versiones npm e integridades fijadas en el lockfile aislado. Licencias directas inspeccionadas; no equivale a auditoría de seguridad/licencias transitivas ni aprobación de integración.

## Resultados locales

| Prueba | Resultado | Conclusión |
|---|---|---|
| L02 ZIP, 2 escritores × 2 lectores | 4/4; cinco entradas exactas por pareja | Candidatos funcionalmente compatibles para este corpus |
| L02 AUD-009 público | 4 entradas idénticas entre lectores | Lectura coincidente del artefacto existente |
| L03 xmindparser JSON bruto | Igualdad JSON completa; bytes binarios y extra opaco verificados por zipfile | Útil como oráculo parcial |
| L03 proyección xmindparser | 8/15 conservados, 7/15 omitidos | No sirve como IR reversible completo |
| L04 selección plana | 34/334/3334 resultados coincidentes para 100/1000/10000 nodos | Predicado directo suficiente para consultas simples |
| L04 selección anidada | Un hijo correcto, excluye hermano exterior | Selector declarativo útil como referencia |
| L05 generativos | 100 ZIP cruzados + 100 selección, seed 42004 | Candidato fast-check válido para futuros ensayos de conformidad |
| Regresión existente | 192/192 tests, 19 archivos | Sin cambios funcionales en motor |

Una ejecución observó 1035 bytes (JSZip) y 1039 (fflate); escritura aproximada 7.0 ms frente a 2.7 ms. Lectura depende de escritor y caché. En 10000 nodos, predicado directo ~0.16 ms, selector ~24 ms. Son mediciones puntuales sin calentamiento, repeticiones ni comparación de estructuras profundas: **no constituyen benchmark**.

### Pérdidas observadas en la proyección de xmindparser

Preserva IDs (con configuración explícita), nodos adjuntos y anidados, labels, marcadores, nota plana, estructura raíz y extremos de relaciones. Omite tema, estilo raíz, flotante, estructura Matrix de un subtema, extensión Matrix sintética, nota rica y puntos de control de relaciones. El lector bruto retorna contenido completo; la proyección semántica es distinta. Se probaron campos de forma sintética, no el contrato nativo Matrix completo ni visualización.

## Decisiones y límites

- L02: mantener ambos en evaluación. fflate es candidato al futuro códec; no reemplazar JSZip ni escoger por tiempos puntuales. Pendientes portabilidad real en navegador, validación de entradas y límites del futuro códec.
- L03: usar lectura bruta como oráculo complementario. Conservar envelope nativo y recursos explícitamente; no depender de la proyección simplificada para round-trip.
- L04: preferir predicados tipados propios por defecto; considerar selector como capa opcional. R09 parcial (selección), los demás R01–R10 requieren motor de planes/procedimientos posterior. No declarar cascada ni rollback implementados.
- L05: proponer fast-check como dependencia dev de TS-CORE-07 tras revisión; los ensayos actuales cubren ZIP y selección, no el IR estable ni Desktop.
- L06 XMindMark opcional diferido. Layout, delta, MCP siguen diferidos. No se prueba entrada no confiable ni se certifica seguridad, visualización, Matrix completa, identidad de edición o round-trip Desktop.

Estado: laboratorio prioritario inicial ejecutado localmente; CI remota pendiente. Cierre definitivo condicionado a los ensayos restantes y a la decisión de qué se traslada a 06/07. Sin publicación ni fusión.

## Cierre de la investigación 04D.4 — segundo incremento

La revisión inicial `167d8ad` queda confirmada: [laboratorio](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46980888298), [CI](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46980887931), SDK, distribución y preflight correctos. Además, la revisión 04C.5 `45154ca` tiene [CI](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46948320571) y [laboratorio PMD](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46948320387) correctos, junto a otros seis workflows. Esto resuelve el bloqueo de verificación de 04C.5.

Reproducción adicional tras `npm ci` y `npm run build` en la raíz:

```sh
node research/experimental-comparison/probe-ir.mjs
node research/experimental-comparison/probe-rules.mjs
node research/experimental-comparison/browser-vm.mjs
```

| Ensayo | Resultado local |
|---|---|
| L02 UMD sin require ni Node Buffer, VM con entorno de navegador simulado | Dos cruces ZIP, ambas entradas idénticas |
| L04 reglas PMD vigentes | Seis comprobaciones semánticas correctas |
| L05 identidad del IR candidato | 100 árboles generados, reordenados y revalidados tras JSON, semilla 42005 |

La prueba UMD no sustituye al navegador real. El ejecutable Chromium local está incompleto; el paso Chrome headless en Actions sí completó correctamente los dos cruces ZIP y verificó las dos entradas de cada cruce.

**Hallazgo R01:** el resolvedor vigente combina propiedades independientes de reglas de igual prioridad y rechaza empates incompatibles; si tienen distinta prioridad dentro de la misma familia, se omite incluso una propiedad disjunta de la regla inferior. La regla deseada de precedencia por propiedad no es equivalente a este comportamiento. No alterar silenciosamente el perfil PMD ya validado; diseñar un perfil versionado y explícito en 06. El reset sin default mantiene ausencia y procedencia, pero no prueba el reset del tema XMind. Los predicados no reconocidos se rechazan.

### Disposición definitiva de los experimentos

| ID | Estado de investigación | Traslado obligatorio |
|---|---|---|
| L01 | Versiones, licencias directas, lockfile e inventario fijados | 09: seguridad/licencias transitivas antes de distribución |
| L02 | Cruces Node, UMD y Chrome real correctos | 06: elegir ZIP por portabilidad, preservación y controles de entrada; verificar límites, integridad, nombres y duplicación antes de aceptar archivos no confiables |
| L03 | Lector bruto útil, proyección parcial insuficiente | 06: envelope opaco, Matrix, recursos, preservación sin pérdida; 07: validación Desktop |
| L04 / R01–R10 | R01, R02, R03 y R08 comprobados parcialmente sobre perfil PMD; R07 cubierto para reordenación/JSON; R09 cubierto para selección. R04 solo herencia PMD existente. R05/R06/R10 requieren planificador nuevo; no implementarlo dentro de investigación | 06 evolución: perfil declarativo, alcance, precedencia por propiedad, consumo de marcadores tras éxito, precondiciones y transacciones; 07 conformidad |
| L05 | 300 pruebas generativas acumuladas, incluyendo IR real | 07: ampliar por recursos, grupos, identidad, pérdidas y edición |
| L06 | Opcional descartado como bloqueante; XMindMark no sustituye PMD | Backlog de intercambio posterior |

**Criterio de cierre satisfecho:** la investigación ha producido resultados reproducibles, decisiones y pendientes asignados. Revisión `5ff6d94`: [laboratorio final](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46983924280) con Chrome real, [CI Ubuntu/Windows](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46983924245), [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46983924180), [SDK](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46983924185) y [preflight](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46983925935) correctos. `npm run verify` local correcto, 192/192 tests y paquete limpio. No se certifica un códec, navegador completo, seguridad de entradas no confiables, procedimiento de transformación, ni fidelidad Desktop. **04D.4 cerrada, siguiente TS-CORE-05**; los ensayos de componentes aún inexistentes se ejecutarán en sus fases. No se modifica la aplicación, ni se fusiona ni publica el paquete.
