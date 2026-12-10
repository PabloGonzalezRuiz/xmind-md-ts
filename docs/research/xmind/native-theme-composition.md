# 04D.2.4 — Composición de temas, paletas y estilos nativos
Fecha: 2026-12-02. Investigación estática y documental, no certificación visual. Corpus previo: 29 archivos únicos, 59 hojas, 2876 tópicos, Desktop 27.01.05089; originales privados no consultados nuevamente. Evidencia: [catálogo empírico](xmind-json-property-catalog.md), [laboratorio](xmind-native-research.md), [contrato identidad](xmind-copy-identity-contract.md), [SDK/CLI](official-sdk-cli-audit.md), [constantes](public-model-constants.md). Contrato propio: [PMD convergente](../../pmd-convergent.md).

## Evidencia moderna y oficial
- Las 59 hojas registran theme.colorThemeId y theme.skeletonThemeId (strings), y categorías con id/properties. map contiene color-list, multi-line-colors, line-tapered, svg:fill. No se conocen aún semántica exacta, catálogo de IDs ni reglas de precedencia.
- Copia de rama: 55/55 contenidos conservados, cambio de rojo a azul al adaptar tema destino. Copiar estilo: 21 propiedades explícitas en raíz; 54 descendientes sin cambio JSON, aunque heredaron visualmente el color. Evidencia previa, no repetida.
- Propiedades modernas adicionales observadas: fill-pattern, border-line-pattern, alignment-by-level; zone como familia temática; floatingTopicAutoColor y relationshipAutoColor en hoja (20 apariciones cada una, semántica pendiente). No convertir ausencia en default ni normalizar strings/unidades a ciegas.
- [Color Theme](https://xmind.com/user-guide/color-theme-new): paleta personalizada de seis colores. [Sheet](https://xmind.com/user-guide/sheet-new): selección independiente de esqueleto y color. [Update Style](https://xmind.com/es/user-guide/update-style-new): propagación a niveles/subtemas. [Copy/Paste Style](https://xmind.com/user-guide/copy-paste-style-new): copia y reset. [Smart Color Theme](https://xmind.com/blog/smart-color-theme): coordinación cromática, no algoritmo publicado en fuentes inspeccionadas. [Background](https://xmind.com/es/user-guide/background-color-new): ajuste de texto según fondo. Documentación funcional no equivale a esquema ni implementación.

## Comparación estática SDK histórico
Revisión d35e820a2d09995c69bbb452d4edc42b09a13946. Se han leído los tres JSON completos.
| Tema | Blob | Familias | Fondo mapa | Relleno central | Tamaño central/main/sub |
|---|---|---:|---|---|---|
| Robust | 53b08236104ea173822529cc33552ef790cf88ca | 13 | #302934 | #D1F786 | 30pt/24pt/ausente |
| Snowbrush | 1dc6204b0712c2d9333dfa7b3513ec00a8db9b35 | 14 | #F5F5FA | #FFFFFF | 24pt/16pt/14pt |
| Business | abe6725be09e9eccb79fe8b4b017773623fe8837 | 13 | #F5FAFF | #5A729A | 20pt/14pt/11pt |
Fuentes: https://github.com/xmindltd/xmind-sdk-js/tree/d35e820a2d09995c69bbb452d4edc42b09a13946/src/common/themes
Snowbrush declara map.multi-line-colors = #F04137 #F8932E #FEC938 #A0C347 #06ABD0 #832A96, y level3 con tamaño 14pt, borde 2pt, línea 1pt, familia Avenir Next. No prueba asignación automática por profundidad. Robust central tiene uppercase; main/sub texto blanco. Business central no declara color de texto; no inferirlo. Los tres usan line-tapered=tapered. importantTopic/minorTopic/expiredTopic se declaran como familias parciales; preservar distinción entre ausencia, none y valor explícito. No sustituir tema moderno por estos históricos.

## Propuesta de arquitectura (no implementada)
1. NativeThemeEnvelope: JSON original por hoja, referencias skeleton/color, familias y claves opacas; conservar literales, IDs, recursos y ausencia.
2. ThemeProfile: definición declarativa versionada independiente de formato. Skeleton, palette, asignación cromática (depth, branch, sibling, row), scope, overflow (cycle/clamp), reset, contraste, reglas semánticas y excepciones. No asignar versión de IR ni imponer precedencia XMind hasta pruebas.
3. Resolver: usar styleRecords y operaciones set/reset del motor PMD existente; extensión por adaptador, no sustituir la cascada. Separar tema nativo, estilo explícito, valores calculados y procedencia por propiedad. Resolver prioridad por perfil; reset elimina excepción, no escribe color fijo. Preservar campos no interpretados.
4. Exportación híbrida: preferir plantilla nativa autorizada o theme coherente, remapear IDs y recursos conocidos; materializar solo excepciones necesarias, conservar tema editable. Alternativa explícita de apariencia fija solo bajo petición, con informe de pérdidas. No sustituir rootTopic a ciegas ni reconstruir archivo desconocido.
5. Vista previa web: color por profundidad (paleta indexada), rama (ancestro principal), hermano o fila (índice local), opcional interpolación HSL/OKLCH como algoritmo propio. Contraste medible según WCAG para texto, sin atribuir equivalencia a Smart Color Theme. Colores de ejemplo no constituyen paletas XMind.
6. Matrix: filas según orden lógico, no índice DFS global; encabezado/leading-column y celdas con ámbitos diferenciados. No afirmar soporte de ancho o estilo independiente de encabezado sin prueba. Identidad de columna estable en IR, labels en nativo.

## Protocolo experimental XM-THEME-01 (pendiente)
Generar fixture sintético con raíz, 7+ ramas, 5+ niveles, hermanos repetidos, rama flotante, relaciones, summary/boundary, Matrix con 4 filas. Versionar hashes y Desktop exacto. Guardar original y copia para cada operación independiente. Comparar content.json, metadata, manifest, entradas ZIP, IDs, style.properties, class, theme y captura visual. Registrar valores efectivos y cambios de almacenamiento por separado.
| ID | Operación | Pregunta a resolver |
|---|---|---|
| TH01 | Cambiar solo color theme | Qué claves y IDs cambian; estructura y contenido intactos |
| TH02 | Cambiar solo skeleton | Qué cambia en forma, conexión, layout y tema cromático |
| TH03 | Aplicar color local y cambiar tema | Precedencia por propiedad, supervivencia override |
| TH04 | Reset Style tras override | Qué campos se eliminan, herencia efectiva |
| TH05 | Añadir hijos a varios niveles | Cómo se asignan classes y paleta a nodos nuevos |
| TH06 | Reordenar ramas y mover nodo | Paleta por índice, rama o identidad |
| TH07 | Copiar/pegar estilo y Update Style | Mutación del tema o materialización por nodo, alcance |
| TH08 | 7+ ramas y 5+ niveles | Ciclo, clamp, interpolación y reinicios; no asumir |
| TH09 | Fondo claro/oscuro | Ajuste texto y contraste |
| TH10 | Floating/relationship auto color | Semántica de opciones y overrides |
| TH11 | Matrix filas, columnas y encabezado | Alternancia, orden y ámbitos |
| TH12 | Tema generado externamente, guardar y reabrir | Preservación de IDs, clases, propiedades, recursos, capacidad de cambiar tema |
| TH13 | Clases personalizadas y marcador semántico | Conservación y aplicación real, consumo solo según regla |
| TH14 | Dos hojas con temas diferentes | Aislamiento, no mutación compartida |
Cada caso requiere evidencia before/after, diff, versión y observación visual. Comparar con CLI solo si autorización y coste permitidos; no usar cuenta ni datos reales en CI. Criterio de aceptación: distinguir declaración, almacenamiento y apariencia; equivalencia estructural y visual acotadas; ningún cambio de identidad o pérdida no declarada. No declarar pruebas ejecutadas.

## Decisión provisional
Priorizar estrategia híbrida y perfil propio determinista. Investigación en 04D, diseño opcional XM-THEME-01 en 06, conformidad 07, integración 08. Mantener parser, motor, Python y catálogo intactos. Bloqueo: sin nuevo corpus controlado de cambio de tema ni acceso a Desktop en esta sesión; código propietario no inspeccionado. No certificar fórmula nativa ni orden completo de capas.
