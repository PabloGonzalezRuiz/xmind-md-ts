# Enumeración original · TT-03.7

El recurso canónico de 100×100 píxeles (O blanca, círculo gris oscuro) identifica **Enumeración original** mediante SHA-256 `a2a6b5d10310c22dd90368b3e290a330e1a46846a5d2c0578093368e20536431`; nunca por nombre, color o UUID global. El marcador es local al nodo. Se incorpora al grupo Procesamiento del XRB v0.4 sin borrar las 43 definiciones preexistentes.

`projectNativeEnumerationTreeTable` proyecta identidades, títulos originales íntegros, marcador, extensiones de numeración y una lista Markdown compatible con Astro (`numberingOrigin=original`, `numbering=none`, `role=descriptor` para recursos descriptivos conocidos). La representación Markdown normaliza espacios y escapa delimitadores de lista; la envolvente mantiene el literal exacto. Los prefijos ambiguos y las combinaciones con contador original generan diagnóstico. Los formatos automáticos no reconocidos se conservan opacamente y se diagnostican, no se sustituyen por arábigos.

`applyNativeOriginalEnumeration` solo permite modificar la asignación del marcador de los IDs explícitamente seleccionados, en una copia ligada a la huella y proyección del archivo. Conserva títulos, orden, IDs, extensiones, estilos y otros marcadores. Añade recurso y manifiesto, verifica relectura y rechaza selección ajena a la tabla o combinación nueva con contador automático. No equivale a escritor general de PMD ni a importación en catálogo wiki.

Prueba experimental privada sobre artículo 159: cinco prefijos de apartado marcados, 51 IDs/títulos/rutas preservados, CRC correcto, cero diagnósticos; falta abrir/guardar en Desktop y cotejar el PNG importado. Mantener el original privado. Probar formatos automáticos nativos alfabéticos, romanos, viñetas y delimitadores con muestras reales antes de fijar sus mapeos; `numeral-arabic` es el único patrón automático confirmado en esta entrega. No certificar TT-05 ni TT-06.

## TT-05 · Numeración nativa con marcador gris

El marcador v0.5 y el legado se reconocen por SHA-256 del PNG. Se acepta marcador original junto con contador arábigo nativo: la proyección añade el número visible sin alterar el título nativo; la restauración conserva la extensión. Los contadores mixtos comparten ordinal entre hermanos. La edición de títulos proyectados requiere adaptar el puente Astro; no certificar todavía ese flujo. Patrones alternativos y combinaciones jerárquicas no verificadas en Desktop permanecen pendientes.
