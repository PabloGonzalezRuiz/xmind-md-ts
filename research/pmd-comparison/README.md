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
| Laboratorio PMD | `root` | — | Párrafo con negrita y cursiva; directiva TreeTable conservada en sintaxis |
| Concepto | `concept` | `root` | Lista que empieza en 3, sublista, enlace al ejemplo y nota independiente |
| Ejemplo | `example` | `root` | Tabla con alineación izquierda/derecha y cita enriquecida |

Las dos referencias al nodo `example` corresponden a las líneas 21 (contenido) y 24 (nota). La relación global `relation` se conserva en la sintaxis. El contenido estructurado y las propiedades declarativas todavía son dos capas separadas: no es aún el IR convergente final ni un archivo XMind.

Para reproducir en Node 24, desde la raíz de la rama:

```bash
npm ci
npm run build
node research/pmd-comparison/preview.mjs
node research/pmd-comparison/preview.mjs ruta/a/archivo.pmd.md
node research/pmd-comparison/test-syntax.mjs
```

`preview.mjs` solo lee el fichero y emite JSON por stdout; no modifica el original. Si encuentra contenido no representable, devuelve un diagnóstico y código de salida distinto de cero. No es una API pública publicada.
