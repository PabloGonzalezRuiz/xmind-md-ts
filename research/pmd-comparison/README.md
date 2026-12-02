# 04C.1 PMD baseline
Python advanced revision 29dd4712948b2db6d0a01bb767f017fcd6ea8cbd, PMD specification blob c95bb2f94b5ecf3fc66d32681b8e97cadfb5a96b. 22 synthetic acceptance cases; full IR/error captured for both engines. TS uses legacy strict API intentionally, no PMD support claimed. Acceptance comparison only; semantic assertions and negative failure classification follow. No Python modifications. CI pending.

## 04C.3 — Vista previa verificable del parser optativo

Esta entrega no requiere modificar AstroXmind ni XMind. Permite inspeccionar el texto de entrada y la proyección estructurada real producida por TypeScript.

- [Entrada PMD de ejemplo](preview.pmd.md).
- [Resultado JSON de referencia generado por el motor](preview.expected.json).
- El laboratorio comprueba automáticamente que la salida coincide con ese resultado y que los 22 casos de aceptación producen el veredicto esperado (incluido P18).
- [Laboratorio remoto verificado](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46918408296) y [CI Ubuntu/Windows](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46918407872), revisión `428200d`.

| Nodo | ID | Padre | Contenido que debe aparecer en la proyección |
|---|---|---|---|
| Laboratorio PMD | `root` | — | Párrafo con negrita y cursiva; TreeTable tipada y rol `legal.document_title` |
| Concepto | `concept` | `root` | Lista desde 3, nota y enlace; etiqueta, marcador, tarea y override de tamaño |
| Ejemplo | `example` | `root` | Tabla alineada, cita enriquecida y referencia visual de catálogo |

Las referencias Markdown al nodo `example` corresponden a las líneas 27 (contenido) y 30 (nota), además del enlace tipado declarado en el tema. La relación global `relation` se conserva en el árbol ensamblado. El nuevo campo `normalized` reúne el árbol, anotaciones, enlaces, recursos, grupos, TreeTable y declaraciones de estilo; el laboratorio valida su hoja y activos contra las definiciones del esquema convergente de contenido. Es un borrador de IR, no una versión estable del contrato ni un archivo XMind.

El campo `effectiveStyles` contiene además los valores visuales calculados por propiedad y su procedencia, con reglas semánticas/estructurales, herencia por primer hijo (por fila en TreeTable), referencias y overrides. Ejemplo real de la salida:

| Nodo | Tamaño | Relleno | Procedencia del tamaño |
|---|---:|---|---|
| `root` | 22 | `#17365D` | Regla semántica document-title |
| `concept` | 16 | `#F6A04D` | Override local |
| `example` | 17 | `#EAF0F6` | Estilo explícito hierarchy |

Se trata de valores neutrales del catálogo PMD, no una reproducción visual certificada de XMind Desktop. Siguen pendientes las pruebas diferenciales ampliadas, las restricciones completas de propiedades y la integración del contrato IR definitivo.

Para reproducir en Node 24, desde la raíz de la rama:

```bash
npm ci
npm run build
node research/pmd-comparison/preview.mjs
node research/pmd-comparison/preview.mjs ruta/a/archivo.pmd.md
node research/pmd-comparison/test-syntax.mjs
```

`preview.mjs` solo lee el fichero y emite JSON por stdout; no modifica el original. Si encuentra contenido no representable, devuelve un diagnóstico y código de salida distinto de cero. No es una API pública publicada.

## 04C.4 — Conformidad diferencial

[Informe y reproducción](04c4.md). El laboratorio cruza 39 casos contra Python fijado, con 1.709 comparaciones iguales, 71 diferencias declaradas y sin discrepancias no clasificadas. Incluye seis mutaciones negativas que demuestran el rechazo de pérdidas de información. Los datos completos se conservan como artefacto `pmd-comparison-evidence` de Actions.

## 04C.5 — Entrada integrada PMD → IR convergente

[Informe de integración](04c5.md) y [contrato/API](../../docs/pmd-convergent.md). El parser integrado devuelve el candidato común y su cobertura. 39/39 veredictos esperados, 19 candidatos revalidados tras serialización JSON, 4.804 correspondencias sin discrepancias; la muestra contiene 822. No sustituye el parser legacy ni publica un IR estable.

```bash
node research/pmd-comparison/preview-convergent.mjs
node research/pmd-comparison/preview-convergent.mjs ruta/a/archivo.pmd.md
```
