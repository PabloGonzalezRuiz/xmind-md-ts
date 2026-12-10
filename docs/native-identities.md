# TS-CORE-06.3 · Identidades y referencias nativas XMind

03-12-2026. Perfil experimental `xmind-native-identities-draft-1`. Capa derivada de lectura, sin editar el envelope, reescribir ZIP, remapear ni generar IDs. No se asignan identidades editoriales del catálogo AstroXmind.

```ts
import { readNativeEnvelope, indexNativeIdentities, compareNativeTopicIdentities } from 'xmind-md-ts';

const before = readNativeEnvelope(bytes);
const index = indexNativeIdentities(before);
const topics = index.find('topic', 'sheet:0', 'native-id');
const changes = compareNativeTopicIdentities(before, after);
```

## Ámbito de cada identidad

| Entidades | Ámbito |
|---|---|
| Hoja | Documento |
| Topic, relación, Summary, Boundary, grupo de marcadores y marcador personalizado | Hoja y tipo, nunca mezclar tipos |
| Estilo explícito | Propietario (hoja/topic); no asumir unicidad global |
| Estilo de tema | Hoja y categoría temática |
| Recursos | Nombre exacto en el ZIP y SHA-256; inventario incluye archivos de metadatos |

`revisionId` no es una entidad. No interpretar indiscriminadamente campos `id` en extensiones ni labels. La `key` identifica una posición en la instantánea, no es una identidad persistente; `path` conserva segmentos nativos y el ID literal acompaña el registro. Duplicados y ausencia de ID se diagnostican sin reparar. `find` devuelve todos los candidatos, no el primero.

## Referencias y agrupaciones

- Relaciones: `end1Id`/`end2Id`, topics en la misma hoja, con ruta al campo original y todos los candidatos si hay ambigüedad.
- Summary: `topicId`, además se comprueba que el destino pertenece a `children.summary` del propietario. Boundary: no se inventa topicId.
- Range observado `(inicio,fin)` base cero e inclusivo: proyectar miembros por posiciones exactas de `children.attached`. Fuera del rango, huecos o sintaxis no comprobada se diagnostican sin ampliar ni corregir.
- Marcadores: `markerId` resuelve definiciones personalizadas de la hoja; ID sin definición conocida queda `unclassified` (puede ser nativo incorporado), no se elimina ni se inventa catálogo. Recursos de marcadores, `image.src` y `href`: resolución literal de rutas observadas `xap:resources/`, `xap:attachments/` y equivalentes relativas. Otro URI queda no clasificado; no se abre ni remapea. No se interpreta arbitrariamente enlaces internos ni referencias dentro de extensiones opacas.
- Recursos compartidos: conservar todos los nombres y hashes; no borrar ni deduplicar automáticamente.

## Comparación de instantáneas

`compareNativeTopicIdentities` compara IDs de hoja y topic no vacíos, identifica coincidencia, nuevo, ausente, ambiguo y cambio de ruta/título. No supone que cambiar ruta sea necesariamente movimiento (puede ser reordenación de hojas). No se emparejan por título; no se infiere identidad entre hojas, ni se toma ausencia como autorización de eliminación. Los IDs ausentes se diagnostican en el índice, no se inventan correspondencias en la comparación. No se evalúa pertenencia semántica REUSE/FORK ni concurrencia: el contrato de reconciliación y planes de copia será posterior. Las membresías proyectadas permiten detectar cambios de intervalo en esa fase.

## Evidencia y límites

Seis ensayos: ámbitos y colisiones entre tipos, referencias y recursos, rangos, duplicados/ausencias, reordenación/renombrado y mapa AUD-009. Paridad de índices en Node y navegador mediante bundle. No se declara todavía remapeo de copias, edición reversible ni round-trip Desktop. El índice no ejecuta datos ni modifica el original.

**Cierre experimental (03-12-2026):** `1bd83e7` verificada, 214/214 pruebas locales y ocho workflows correctos: [CI Ubuntu/Windows y Chrome real](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46992900222), [PMD diferencial](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46992899909), [laboratorio](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46992899862), [distribución](https://github.com/PabloGonzalezRuiz/xmind-md-ts/actions/runs/46992899938), SDK, licencias, artefacto Desktop y preflight. El mapa AUD-009 de la revisión probada tiene 16 identidades registradas (una hoja, siete topics y ocho estilos), sin incidencias del índice; las relaciones y grupos se prueban en el fixture sintético específico. `b98832b` solo renueva artefacto. Siguiente 06.4 Matrix. Sin escritura, publicación ni fusión.
