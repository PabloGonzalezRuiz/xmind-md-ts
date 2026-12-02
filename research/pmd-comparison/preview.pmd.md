---
pmd_version: "1.0.0"
title: Laboratorio PMD
---
:::pmd
id: root
structure: {type: tree_table, rows: [{cells: [concept, example]}]}
:::
# Laboratorio PMD

Un **concepto** y un *ejemplo* enlazados en una tabla árbol.

:::pmd
id: concept
labels: [Estudiar]
:::
## Concepto

3. Primer paso.
   - Subapartado.
4. Segundo paso: [ver ejemplo](topic:example).

:::pmd-note
Nota **enriquecida** con [referencia](topic:example).
:::

:::pmd
id: example
:::
## Ejemplo

| Elemento | Valor |
| :--- | ---: |
| A | 1 |
| B | 2 |

> Una cita con **énfasis**.

:::pmd-relationship
id: relation
source: concept
target: example
:::
