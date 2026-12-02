---
pmd_version: "1.0.0"
title: Laboratorio PMD
catalog: {id: xmind-md.study, version: "1.0.0"}
---
:::pmd
id: root
role: legal.document_title
structure: {type: tree_table, rows: [{cells: [concept, example]}]}
:::
# Laboratorio PMD

Un **concepto** y un *ejemplo* enlazados en una tabla árbol.

:::pmd
id: concept
labels: [Estudiar]
markers: [{id: priority-one, group: priority, value: 1}]
task: {progress: 25, due_date: "2026-12-15"}
links: [{id: link-example, kind: topic, target: example}]
style_overrides: {topic: {text: {font_size: 16}}}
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
style_ref: visual.legal.hierarchy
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
