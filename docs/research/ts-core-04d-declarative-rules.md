# 04D.2.5 — Selectores, reglas declarativas y procedimientos
Fecha: 2026-12-02. Investigación documental, no implementación. Prioridad revisada por el usuario: preservar el tema nativo, automatizar excepciones semánticas y procedimientos. Véase [laboratorio MAP](xmind/map-configuration-lab.md) y [contrato PMD](../pmd-convergent.md).

## Referencias comparadas
- [Freeplane conditional styles](https://docs.freeplane.org/user-documentation/Conditional_node_styles.html), [API](https://docs.freeplane.org/api/org/freeplane/api/ConditionalStyles.html): estilos condicionales y combinación de propiedades, filtros y scripts. Referencia funcional GPL-2.0 según inventario, sin copiar código ni adoptar Groovy ejecutable.
- [XMindMark specification](https://github.com/xmindltd/xmindmark/blob/main/docs/specification.md), blob inspeccionado 2eb9db791100b84bac9f7ab431e4adbe88d6df69: raíz primera línea, listas indentadas, relaciones por referencias numéricas, boundary y summary por marcadores, escapes; floating topic no soportado según especificación. No se documenta un equivalente de catálogo semántico PMD. Adaptador de intercambio opcional, no reemplazo.
- [unist-util-select](https://unifiedjs.com/explore/package/unist-util-select/) y [unist-util-visit](https://unifiedjs.com/explore/package/unist-util-visit/): selectores CSS sobre AST y recorrido. Evaluar proyección del IR a árbol sin duplicar identidad, recorrido único con índices para lotes. No asumir que IR es unist ni soporte de todos los selectores CSS.
- [JsonLogic](https://jsonlogic.com/): representación JSON de predicados. Inspiración para condiciones tipadas, no aceptar operadores arbitrarios ni importar dependencia sin auditoría.

## Diseño candidato
Separar cuatro etapas: detectar/select (snapshot inmutable), interpretar (asignar tipo semántico), planificar transformación (operaciones tipadas y precondiciones), proyectar estilo (reutilizar set/reset y procedencia PMD). El plan no escribe; validar identidad, referencias, ámbitos y pérdidas, y aplicar transaccionalmente sobre copia. No cambiar tema nativo salvo orden explícita. Diferenciar herencia nativa por propiedad (line-color observada) y alcance declarativo propio (local/descendants). Marcadores de configuración solo consumidos tras éxito de operación aprobada; conservar estructurales. Repetir sobre misma entrada y perfil produce mismo plan; IDs nuevos reservados por operationId, no aleatorios en dry-run. No reescribir candidato PMD conservando snapshot obsoleto: regenerar mediante transformación autorizada y validar contrato correspondiente. No asignar versión IR ni sintaxis definitiva.

## Perfil ilustrativo (no sintaxis implementada)
```yaml
profile: AX.ley
version: 1
rules:
  - id: classify-law
    match:
      markerId: AX.LEY
    action:
      classify: Ley
  - id: law-format
    match:
      semanticType: Ley
    scope: local
    priority: 100
    style:
      set:
        fo:font-weight: "700"
  - id: article-table
    match:
      semanticType: Ley
      markerId: AX.TABLE
    action:
      procedure: law-to-treetable
    consumeOnSuccess: [AX.TABLE]
```
IDs ilustrativos, no catálogo real. Ley-to-TreeTable requiere adaptador tipado y pruebas, no inferir Matrix. Procedimientos no son scripts de usuario, sino funciones registradas y auditadas. Reglas de precedencia por propiedad y empate conflictivo diagnosticado; no resolver silenciosamente. Evitar eval, funciones arbitrarias, regex no acotadas, acceso a archivos/red, modificación de prototipos; límites profundidad, operaciones, memoria. El perfil debe ser independiente del dominio; oposición es un fixture.

## Pruebas a incorporar al laboratorio 04D.4
R01 dos reglas independientes componen propiedades; R02 empate incompatible diagnosticado; R03 reset conserva tema y ausencia; R04 alcance local/descendants y line-color nativo separado; R05 marcadores estructurales permanecen, de formato consumidos solo tras éxito; R06 procedimiento repetible, dry-run no escribe; R07 referencias e identidad preservadas; R08 selector desconocido y payload malicioso rechazados; R09 medir 100/1000/10000 nodos; R10 transformación Ley a tabla con casos ambiguos y rollback. Ninguna ejecutada. 
## Decisión provisional
Reutilizar motor PMD existente (styleRecords, set/reset, procedencia) y añadir adaptador de selección/planificación tras núcleo portable. No incorporar un segundo motor de estilos. No dependencia nueva ni cambios funcionales. Pendiente inspección de código/licencias de candidatos y laboratorio reproducible. Siguiente 04D.3 matriz comparativa, después 04D.4 pruebas prioritarias.
