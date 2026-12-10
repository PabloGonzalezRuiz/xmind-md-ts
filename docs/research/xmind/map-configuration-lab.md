# XM-MAP-01 — Laboratorio diferencial de configuración nativa
Fecha 2026-12-02. Cierre de campaña a petición del usuario. 21 archivos locales (BASE=Mapa de ideas.xmind, MAP-01…19 más 13B), 21 hojas, ZIP testzip correcto en todos. Metadata MAP-15: Vana 27.01.05089, dataStructureVersion 3, layoutEngineVersion 5. Comparación nueva directa de content.json, entradas ZIP por SHA-256 y rutas de valores; los IDs de estilo y revisionId se excluyen del diff funcional, no del contrato de preservación. Secuencia acumulativa, no todos los casos son cambios aislados. Capturas aportadas por usuario para herencia visual. No publicar archivos originales ni atribuir comportamiento universal.

## Inventario diferencial (rutas relativas a hoja)
| Prueba | Cambio confirmado respecto al anterior |
|---|---|
| BASE | skeletonThemeId 8f137afe-a0f3-4f25-b56a-cfd05993ef4b; colorThemeId Dawn-#ffffff-MULTI_LINE_COLORS; rootTopic.structureClass org.xmind.ui.map.clockwise; extensión org.xmind.ui.skeleton.structure.style con centralTopic clockwise y mainTopic org.xmind.ui.logic.right |
| 01 | rootTopic.structureClass pasa a org.xmind.ui.map.unbalanced; extensión de esqueleto permanece clockwise |
| 02 | compactLayoutModeLevel aparece con Second |
| 03 | style.properties.multi-line-colors = none |
| 04 | style.properties.multi-line-colors = #F2D96E #FFBE71 #FA8155 #A61D39 #C53F4D #FFA787 |
| 05 | theme.global.properties.line-width = 8pt; style.properties.line-tapered = none |
| 06 | theme.global.properties.fo:font-family = 72 Black |
| 07 | style.properties.svg:fill = #666666FF |
| 08 | extensions: provider org.xmind.ui.background-texture, content {style:dots} |
| 09 | extensions: provider org.xmind.ui.watermark, content {kind:text,text:Texto marca de agua}; además rootTopic.style.properties.alignment-by-level = inactived (no atribuir causalidad a watermark) |
| 10 | skeletonThemeId 456ab570dafa3902b18f8ab397; estructura tree.right; extensión skeleton añade floatingTopic logic.right; desaparecen overrides globales font-family y line-width y sheet.style.line-tapered; topicNotesDisplay = icon; fondo y paleta explícitos conservados |
| 11 | Code-#2C2D30-MULTI_LINE_COLORS, fondo explícito eliminado, sheet.style.multi-line-colors = none, mismo esqueleto |
| 12 | Personalizado-#260F29FF-MULTI_LINE_COLORS-custom-2d0a0951-4e2c-4ed7-8ce6-cc690e3e2583; theme.map color-list #2B3555FF #A46337FF #9837A4FF #260F29FF #260F29FF #E8CBECFF; multi-line-colors solo los tres primeros; desaparece excepción sheet.style.multi-line-colors |
| 13 | Ninguna diferencia de valores normalizados ni miniatura; no demuestra cambio de variante |
| 13B | Personalizado-#CD56DCFF-TYPE_B-custom-c2600870-0871-45ca-86f5-a4e460e8ab04; color-list #96A0C0FF #D5C1B3FF #534F54FF #CD56DCFF #B7ACB9FF #7B3F83FF; multi-line-colors ausente; cambia relleno de familias, esqueleto intacto |
| 14 | skeletonThemeId a92988ac13baf149b576ca0b54; root timeline.vertical; mainTopic tree.right; alignment-by-level explícito desaparece; colorThemeId intacto |
| 15 | Configuración integral, múltiples cambios intencionados; ver perfil candidato |
| 16 | Se añaden nodos e hijos; principal 2 line-color #7B1FA2FF, principal 3 fo:font-family 72 Black y fo:font-weight 900, principal 5 svg:fill #2CD551FF; hijos sin estilos explícitos |
| 17 | Se añaden tres descendientes; principal 1 line-width 8pt y line-color #1A227EFF |
| 18 | rootTopic.style.properties.line-color = #0CE6CFFF; único cambio funcional |
| 19 | rootTopic.style.properties.fo:color = #7B1FA2FF; único cambio funcional |

## Herencia (observación visual en este perfil)
Color de conexión se propaga por la rama sin materializar estilo de hijos. MAP-18 muestra que overrides azul/morado de antecesores más próximos prevalecen frente al turquesa central. Relleno, familia/peso tipográfico y color de texto no muestran esa propagación en las pruebas. Grosor no uniforme, mecanismo pendiente; forma de conexión y tamaño de letra no aislados. No confundir herencia nativa por propiedad con reglas semánticas recursivas PMD. No generalizar a otros esqueletos ni todos los valores. MAP-20 no realizado por decisión del usuario.

## Perfil candidato MAP-15 (no aprobado definitivo)
- skeletonThemeId 456ab570dafa3902b18f8ab397, colorThemeId GreenTea-#656d4a-TYPE_B. Paleta literal #D6D9C3 #b6ad90 #579360 #656d4a #265834 #1F2B1D. Fondo #656d4a. Conservar mayúsculas/minúsculas originales.
- rootTopic.structureClass org.xmind.ui.tree.branch-aligned.left, distinto de centralTopic org.xmind.ui.tree.right en extensión de esqueleto; mainTopic y floatingTopic org.xmind.ui.logic.right.
- compactLayoutModeLevel Second; root style alignment-by-level actived y line-class org.xmind.branchConnection.elbow (tema define roundedElbow).
- Nunito 36pt/18pt/14pt, pesos 700/600/400 central/main/sub; fondo central fill-pattern none, main solid, sub none. Color de texto inherited; no inventar color efectivo. Conservar las 15 familias nativas, propiedades y referencias. 
- topicNotesDisplay icon; topicOverlapping overlap; floatingTopicAutoColor follow-color-theme; relationshipAutoColor follow-target-topic; sin extensiones watermark/dots ni sheet.style explícito.
- Candidato distinto de perfil de estudio oscuro alto contraste XM-STUDY-01; Code es otro candidato. No certificar contraste ni modificar MAP-15.

## Decisiones del usuario y requisitos
Prioridad: identificar, seleccionar y preservar temas/esqueletos nativos, no reproducir algoritmo cromático. El usuario confirma que el estilo personalizado de la interfaz se aplica a mapa completo, mientras que los nodos admiten excepciones manuales; automatizar estas por tipo semántico (Ley, Artículo, TreeTable, Matrix). Esto no prueba que toda forma de clase interna sea imposible. Mantener tema nativo editable, no fijar estilos de todos los nodos; conservar IDs, familias, extensiones y valores literales, distinguir ausencia de none/inherited. Seleccionar esqueleto y color antes de aplicar overrides; los cambios de tema pueden eliminar excepciones. Preservar por hoja. Catálogo de esqueletos reales pendiente (tres IDs verificados, no exhaustivo). Tema personalizado almacenado en documento; portabilidad a otro equipo, registro en Mi Color y creación externa no probados. No convertir estos resultados en cambios de motor sin fases de conformidad.

## Huellas de evidencia SHA-256 (archivos locales no publicados)
BASE c3446294395522b4632314a0d1d1efe21dce52b6df2824a30eb81260838e6e29
01 26826c5ec66ed3f4c45d5471769dbe2534ea7ccbb9f20c27782c66f69acb7a4d
02 0a410272f4350eb5787cd21c567cf7a850b05c0f5221aeeb8a50f312c6091ad2
03 93b6508d2ec3fa098c24c2096771ca1a831f66d46034e0523ff7290b7dd62622
04 d7da8b202f1f2fcc72f3550e5252bca73747c6611d24a7de218b1b5b90b22359
05 bebf7a78e60b9aada55f4fa5369da473f060c4f5619c21780eb3a4afe54388fc
06 c2495b707682b094d123f55cc19af17deb8f2db64a6dfa8e0ae8151c5ec1c24b
07 274e64045cff4b9fedc15ae4771a9d7b7b712041cc5cc02ee0787002341acc1b
08 de02c64f70414262b787c89ce7c21c8a9295fcae861d6cec7f5fc069651cc931
09 cb1b9b5c26e418e5f858f3dfb133f9ba62081539c089862b6144a9dc0b88a35e
10 148e15258bd308d2ed05b2b7b233e09dec8f67357c107caa87846600c1341fb2
11 8e61413409dac6ce914a592b20e02637a724eff8614106dcab649d30bffc3864
12 c8e6a84e2d62ce41d0c84090ba30b20f19bd8bc34905c132428f13d53cb97039
13 d208f8f72d67fa1cebeb5d242d5b08e3406e5226e96433bf0805f01bf5a1796c
13B 45cbc064e8d5c3b585572c985d005f7f6dff60737a2515ff1cd3a245f7e1f046
14 c5a5e04093ccce958022966ef4fb3280889d6e01775fb24007682bcfeb54014c
15 93859339e0fa50477ebd21ae08ed37264cfae8ebc60cf1d24d3af6b3f91d3bac
16 ef65af76122996008a6b49589b009acf7a9f2ac9ea9aa18d84c25f61b94808ca
17 8358d8bf4377243ad6f4a7c792fccbb5ba55bea90b9c25e18e7405602ca139cb
18 0f48231d47ac5f8ca48bd95c6dbb821dc6fbb24b2f3e42a108040c97b48ec3dc
19 c4133b9347d505defde6e01c1d4ffd2f742f60f190ebb0a5dc3f18bdf34c864f

## Continuidad
Campaña cerrada en alcance observado, no certificación total de XMind. Reanudar 04D.2.5 motores declarativos externos cuando el usuario retome el proyecto. Pendientes: catálogo de esqueletos, resto opciones generales, grosor/forma/tamaño y reset, importación/exportación tema personalizado y perfil estudio, pruebas de códec. No exigir ahora nuevas pruebas al usuario.
