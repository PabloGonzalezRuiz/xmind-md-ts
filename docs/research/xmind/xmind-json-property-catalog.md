# Catálogo empírico de propiedades JSON de XMind

Fecha: 2026-12-01. XMind Desktop 27.01.05089 y prototipos generados. Complemento de [investigación nativa](xmind-native-research.md). No es un esquema oficial ni exhaustivo.

## Corpus y método
29 archivos únicos por SHA-256, 59 hojas, 2876 tópicos, 343 rutas observadas (incluye contenedores y elementos de arrays, distingue categorías del tema). ZIP íntegros, lectura de content.json. Se normaliza la recursión de children.attached y children.summary bajo topic. Los recuentos son apariciones en el corpus, no cardinalidades obligatorias. Archivos originales no publicados. Los significados no comprobados se identifican como interpretaciones; conservar campos desconocidos.

## Hoja (elemento del array raíz)
| Campo | Tipo observado | Apariciones | Interpretación |
|---|---|---:|---|
| id, revisionId, class, title | string | 59 cada uno | Identidad, revisión, clase, título |
| rootTopic | object | 59 | Raíz del árbol |
| arrangeableLayerOrder | string[] | 59 | Orden de capas; semántica pendiente |
| customMarkerGroups | object[] | 49 | Catálogo de marcadores |
| customMarkerGroups[].id | string | 133 | Identificador de grupo |
| customMarkerGroups[].singleton | boolean | 1 | Indicador; exclusividad no certificada |
| customMarkerGroups[].markers | object[] | 133 | Marcadores del grupo |
| customMarkerGroups[].markers[].id, name, resource | string | 583 cada uno | Identidad, nombre, recurso |
| extensions | object[] | 59 | Extensiones de hoja |
| extensions[].provider | string | 59 | Proveedor |
| extensions[].content | object | 59 | Contenido |
| extensions[].content.centralTopic | string | 59 | Referencia central; validar su interpretación por proveedor |
| floatingTopicAutoColor, relationshipAutoColor, topicOverlapping | string | 20 cada uno | Opciones; comportamiento pendiente |
| relationships | object[] | 4 | Relaciones de hoja |
| relationships[].id, end1Id, end2Id, title | string | 4 cada uno | Identidad, extremos y etiqueta |
| theme | object | 59 | Definición temática |
| zones | array | 59 | Sin esquema de elementos observado |

## Tópico (topic)
| Campo | Tipo observado | Apariciones | Interpretación |
|---|---|---:|---|
| id, title | string | 2876 cada uno | Identidad nativa y texto |
| titleUnedited | boolean | 2869 | Indicador de edición; semántica exacta pendiente |
| class | string | 556 | Clase nativa |
| structureClass | string | 2181 | Estructura/layout |
| children | object | 879 | Colecciones de hijos |
| children.attached | topic[] | 879 | Hijos estructurales ordenados |
| children.summary | topic[] | 4 | Nodos especiales Summary |
| labels | string[] | 377 | Etiquetas; asociación de columna Matrix |
| markers | object[] | 1840 | Marcadores aplicados |
| markers[].markerId | string | 1895 | Referencia al marcador |
| notes, notes.plain | object | 1727 cada uno | Contenedores de nota |
| notes.plain.content | string | 1727 | Texto de nota |
| image | object | 8 | Imagen |
| image.src | string | 8 | Referencia al recurso |
| image.width, image.height | number (decimal) | 5 cada uno | Dimensiones de presentación |
| position | object | 2 | Posición |
| position.x, position.y | number (entero) | 2 cada uno | Coordenadas; unidades pendientes |
| style | object | 56 | Estilo explícito |
| style.id | string | 56 | Identificador de estilo |
| style.properties | object | 56 | Mapa de propiedades |
| summaries | object[] | 4 | Descriptores Summary |
| summaries[].id, range, topicId | string | 4 cada uno | ID, intervalo inclusivo, referencia a nodo resumen |
| boundaries | object[] | 3 | Descriptores Boundary |
| boundaries[].id, range, title | string | 3 cada uno | ID, intervalo inclusivo y texto |
| extensions | object[] | 16 | Extensiones de tópico |
| extensions[].provider | string | 16 | Proveedor |
| extensions[].content | object[] | 16 | Contenido según proveedor |
| extensions[].content[].name | string | 16 | Nombre |
| extensions[].content[].content | object[] | 16 | Contenido anidado |
| extensions[].content[].content[].name, content | string | 45 cada uno | Entrada de definición de columna en las muestras Matrix |

## Diccionario de estilo explícito
Todos los valores siguientes son strings en las muestras, incluidos tamaños, pesos y grosores. Conservar representación literal y unidades. El recuento corresponde a topic.style.properties, no a valores por defecto de theme.

| Propiedad | Apariciones | Interpretación |
|---|---:|---|
| fo:font-family | 7 | Familia tipográfica |
| fo:font-size | 52 | Tamaño |
| fo:font-weight | 53 | Peso |
| fo:font-style | 7 | Estilo tipográfico |
| fo:color | 53 | Color de texto |
| fo:background-color | 7 | Fondo de texto, interpretación provisional |
| fo:text-align | 7 | Alineación |
| fo:text-decoration | 8 | Decoraciones |
| fo:text-transform | 7 | Transformación de texto |
| svg:fill | 52 | Relleno |
| fill-pattern | 53 | Patrón de relleno |
| border-line-color | 52 | Color del borde |
| border-line-pattern | 52 | Patrón del borde |
| border-line-width | 52 | Grosor del borde |
| line-color | 7 | Color de línea |
| line-pattern | 7 | Patrón de línea |
| line-width | 7 | Grosor de línea |
| line-class | 7 | Clase de conexión |
| shape-class | 52 | Clase de forma |
| arrow-end-class | 7 | Clase de extremo de flecha |
| alignment-by-level | 7 | Alineación por nivel; semántica exacta pendiente |

Ejemplos observados: fo:font-size "18", fo:font-weight "700", fo:color "#E32C2DFF", fill-pattern "solid", fo:text-decoration "line-through underline", shape-class "org.xmind.topicShape.roundedRect". No tratar esta lista como enumeración cerrada.

## Tema de hoja
theme.colorThemeId y theme.skeletonThemeId son strings en las 59 hojas. Las categorías siguientes son objetos con id string y properties object, presentes en las 59 hojas. Todas las propiedades temáticas observadas son strings.

Para evitar repetir cientos de rutas, se definen grupos de claves (sin significado normativo):
- T: fo:color, fo:font-family, fo:font-size, fo:font-style, fo:font-weight, fo:text-align, fo:text-decoration, fo:text-transform.
- B: border-line-color, border-line-pattern, border-line-width.
- L: line-color, line-pattern, line-width.
- F: svg:fill, fill-pattern.
- A: alignment-by-level, arrow-end-class, line-class, shape-class.

| Categoría theme | Claves observadas |
|---|---|
| centralTopic, mainTopic, subTopic, floatingTopic, calloutTopic, summaryTopic | T + B + L + F + A |
| level3 | T excepto fo:color; border-line-pattern, border-line-width, line-pattern, line-width, fill-pattern + A |
| boundary | T + L + F + shape-class |
| relationship | T + L + shape-class + arrow-begin-class + arrow-end-class |
| summary | L + shape-class |
| zone | T + B + F |
| importantTopic, minorTopic | border-line-color, border-line-width, fo:font-weight + F |
| expiredTopic | fill-pattern, fo:text-decoration |
| map | color-list, line-tapered, multi-line-colors, svg:fill |

Las categorías son evidencia de almacenamiento, no prueba de una precedencia de estilos completa. Resolver herencia sin materializar valores inexistentes durante importación/exportación.

## Matrix
structureClass = org.xmind.ui.spreadsheet. Extensión de tópico con provider del mismo nombre; content anidado contiene nombres leading-column y column en las entradas de definición. El orden de esas entradas no equivale necesariamente al orden visual: leading-column se muestra primero en la prueba. Cada fila es un tópico attached; sus celdas son hijos attached y labels identifica la columna. Copiar filas sin raíz pierde definición de tabla pero conserva etiquetas. No se verificaron ancho personalizado ni estilo independiente de encabezado.

## Ejemplos mínimos (fragmentos, no documentos completos)
```json
{"image":{"src":"xap:resources/ejemplo.jpg","width":129.0868002609784,"height":90.32120345124639}}
```
```json
{"relationships":[{"id":"r","end1Id":"a","end2Id":"b","title":"REL.TEST"}]}
```
```json
{"summaries":[{"id":"s","range":"(3,4)","topicId":"t"}],"children":{"summary":[{"id":"t","title":"SUMMARY.TEST"}]}}
```
```json
{"boundaries":[{"id":"b","range":"(0,1)","title":"BOUNDARY.TEST"}]}
```
```json
{"title":"false","labels":["Activo"]}
```
IDs y recurso de los ejemplos son ilustrativos; rangos, dimensiones y estructura proceden de las muestras.

## Reproducción del inventario
Script Python estándar (ejecutar sobre un directorio autorizado de muestras):
```python
import collections, glob, hashlib, json, zipfile
seen = set()
paths = collections.defaultdict(collections.Counter)
def walk(value, path):
    paths[path][type(value).__name__] += 1
    if isinstance(value, dict):
        for key, child in value.items():
            walk(child, path + "." + key)
    elif isinstance(value, list):
        for child in value:
            walk(child, "topic" if path.startswith("topic.children.")
                 and path.count(".") == 2 else path + "[]")
for filename in sorted(glob.glob("*.xmind")):
    with open(filename, "rb") as stream:
        digest = hashlib.sha256(stream.read()).hexdigest()
    if digest in seen:
        continue
    seen.add(digest)
    with zipfile.ZipFile(filename) as archive:
        assert archive.testzip() is None
        for sheet in json.loads(archive.read("content.json")):
            for key, value in sheet.items():
                walk(value, "topic" if key == "rootTopic" else "sheet." + key)
for path, counts in sorted(paths.items()):
    print(path, dict(counts))
```

## Limitaciones
Solo content.json, no catálogo exhaustivo de manifest.json, metadata.json, XML legado ni recursos. No se conocen todas las variantes de notas, enlaces, tareas, geometría, extensiones o estilos. No se ha certificado conversión reversible. Los recuentos no son requisitos de obligatoriedad. Mantener campos desconocidos y distinguir ausencia, null, valores explícitos y heredados.
