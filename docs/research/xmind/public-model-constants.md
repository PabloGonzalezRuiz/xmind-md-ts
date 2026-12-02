# 04D.2.2 — Diccionario histórico de constantes nativas XMind
Fecha: 2026-12-02. Extracción estática de literales activos en xmind-model 1.1.12, MIT, revisión c448b0fcfc8bee51f68124aae87a57e3947c6b44. No representa exhaustivamente XMind moderno. Los nombres de acciones y figuras son constantes de runtime, no campos serializados ni API pública ejecutable. No se incluyen declaraciones comentadas, expresiones calculadas, símbolos ni arrays en estas tablas. No instalar el modelo antiguo.

## Hallazgos y contrato provisional
- STYLE_KEYS: 46 claves (recuento automático); conservar valores nativos y unidades, no coercionar tipos a ciegas. Clasificar scope y validar con fixtures modernos. CLASS_TYPE y STYLED_TOPIC_TYPE no agotan familias de tema.
- STYLE_LAYER y STYLE_PARENT_GROUP nombran capas, pero no prueban precedencia; no sustituir la cascada PMD. Distinguir gradient/multi-line-colors, fill-gradient y border-gradient; no inferir algoritmo ni colores por profundidad.
- Matrix tiene evidencia histórica explícita: cuatro estructuras spreadsheet, forma matrixMain, proveedor spreadsheet, figuras matrix/matrixlabel/matrixcell/matrixplus. No se ha localizado esquema dedicado de columnas/celdas ni probado round-trip. Continuar con fixtures modernos y catálogo empírico.
- NUMBERFORMAT y NUMBERSEPARATOR: separar representación visual de identificadores permanentes; no inferir start ni tiered del nombre. MASTER_RANGE=master; comprobar rangos contra IDs estables.
- Marcadores: fixture histórico correct.data.json contiene smiley-smile y smiley-cry; no constituye un catálogo completo. Preservar markerId y orden; investigar recursos personalizados y exclusividad de grupos en Desktop.
- EXTENSION_PROVIDER: conservar proveedor, payload y resourceRefs sin ejecutar. ATTACHMENT_PREFIX=xap:resources/; tipos image, attachment, x-sticker. Acciones copyStyle/pasteStyle, updateClassIntoTheme, removeMarkerGroup y setStyleObject son pistas de operaciones, no prueba de comportamiento de Desktop ni acceso a dichas funciones.
- Límites históricos: TITLE_MAX_WIDTH=300, TOPIC_TITLE_MAX_WIDTH=300, TOPIC_MAX_CUSTOM_WIDTH=762; no imponer a versiones actuales. DEFAULT_STRUCTURE=org.xmind.ui.map; TOPIC_DEFAULT_STRUCTURE=org.xmind.ui.logic.right son constantes distintas. EXPOSED_STRUCTURE contiene 16 estructuras; el enum incluye variantes internas y dos alias logic-chart obsoletos.

## styles.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/styles.ts) · blob 1281b1b5c552d95de7756246a824d56691f0278e

### CLASS_TYPE (10)

| Constante | Valor literal |
|---|---|
| CENTRAL_TOPIC | `centralTopic` |
| MAIN_TOPIC | `mainTopic` |
| SUB_TOPIC | `subTopic` |
| SUMMARY_TOPIC | `summaryTopic` |
| CALLOUT_TOPIC | `calloutTopic` |
| FLOATING_TOPIC | `floatingTopic` |
| BOUNDARY | `boundary` |
| SUMMARY | `summary` |
| RELATIONSHIP | `relationship` |
| MAP | `map` |

### STYLED_TOPIC_TYPE (6)

| Constante | Valor literal |
|---|---|
| CENTRAL | `centralTopic` |
| SUMMARY | `summaryTopic` |
| FLOATING | `floatingTopic` |
| CALLOUT | `calloutTopic` |
| MAIN | `mainTopic` |
| SUB | `subTopic` |

### STYLE_KEYS (46)

| Constante | Valor literal |
|---|---|
| FONT_FAMILY | `fo:font-family` |
| FONT_STYLE | `fo:font-style` |
| FONT_WEIGHT | `fo:font-weight` |
| FONT_SIZE | `fo:font-size` |
| TEXT_COLOR | `fo:color` |
| TEXT_ALIGN | `fo:text-align` |
| TEXT_BULLET | `fo:text-bullet` |
| TEXT_TRANSFORM | `fo:text-transform` |
| TEXT_DECORATION | `fo:text-decoration` |
| TEXT_BACKGROUND_COLOR | `fo:background-color` |
| MARGIN_LEFT | `fo:margin-left` |
| MARGIN_RIGHT | `fo:margin-right` |
| MARGIN_TOP | `fo:margin-top` |
| MARGIN_BOTTOM | `fo:margin-bottom` |
| SPACING_MAJOR | `spacing-major` |
| SPACING_MINOR | `spacing-minor` |
| SHAPE_CLASS | `shape-class` |
| SHAPE_CORNER | `shape-corner` |
| LINE_CORNER | `line-corner` |
| LINE_COLOR | `line-color` |
| LINE_CLASS | `line-class` |
| LINE_WIDTH | `line-width` |
| LINE_PATTERN | `line-pattern` |
| LINE_TAPERED | `line-tapered` |
| BORDER_LINE_COLOR | `border-line-color` |
| BORDER_LINE_WIDTH | `border-line-width` |
| CALLOUT_FILL_COLOR | `callout-fill-color` |
| CALLOUT_LINE_CLASS | `callout-line-class` |
| CALLOUT_LINE_CORNER | `callout-line-corner` |
| CALLOUT_LINE_PATTERN | `callout-line-pattern` |
| CALLOUT_LINE_WIDTH | `callout-line-width` |
| CALLOUT_SHAPE_CLASS | `callout-shape-class` |
| CALLOUT_LINE_COLOR | `callout-line-color` |
| OPACITY | `svg:opacity` |
| FILL_COLOR | `svg:fill` |
| BACKGROUND | `background` |
| ARROW_END_CLASS | `arrow-end-class` |
| ARROW_BEGIN_CLASS | `arrow-begin-class` |
| ALLOW_OVERLAP | `allow-overlap` |
| ALLOW_FREE_POSITION | `allow-free-position` |
| GRADIENT_COLOR | `color-gradient` |
| MULTI_LINE_COLORS | `multi-line-colors` |
| CJK_FONT_FAMILY | `cjk-font-family` |
| STRUCTURE_CLASS | `structure-class` |
| FILL_GRADIENT | `fill-gradient` |
| BORDER_GRADIENT | `border-gradient` |

### STYLE_VALUES (1)

| Constante | Valor literal |
|---|---|
| SYSTEM_FONT | `$system$` |

### STYLE_PARENT_GROUP (3)

| Constante | Valor literal |
|---|---|
| BEFORE_CLASS_GROUP | `beforeClassGroup` |
| BEFORE_THEME_GROUP | `beforeThemeGroup` |
| BEFORE_DEFAULT_GROUP | `beforeDefaultGroup` |

### STYLE_LAYER (5)

| Constante | Valor literal |
|---|---|
| BEFORE_USER | `beforeUser` |
| BEFORE_CLASS | `beforeClass` |
| BEFORE_THEME | `beforeTheme` |
| BEFORE_DEFAULT | `beforeDefault` |
| BEFORE_PARENT | `beforeParent` |

### TOPICSHAPE (32)

| Constante | Valor literal |
|---|---|
| ROUNDEDRECT | `org.xmind.topicShape.roundedRect` |
| RECT | `org.xmind.topicShape.rect` |
| ELLIPSE | `org.xmind.topicShape.ellipse` |
| DIAMOND | `org.xmind.topicShape.diamond` |
| UNDERLINE | `org.xmind.topicShape.underline` |
| NOBORDER | `org.xmind.topicShape.noBorder` |
| CIRCLE | `org.xmind.topicShape.circle` |
| PARALLELOGRAM | `org.xmind.topicShape.parallelogram` |
| CLOUD | `org.xmind.topicShape.cloud` |
| ELLIPSERECT | `org.xmind.topicShape.ellipserect` |
| _ELLIPSE | `org.xmind.topicShape.callout.ellipse` |
| _ROUNDEDRECT | `org.xmind.topicShape.callout.roundedRect` |
| _RECT | `org.xmind.topicShape.callout.rect` |
| HEXAGON | `org.xmind.topicShape.hexagon` |
| ROUNDEDHEXAGON | `org.xmind.topicShape.roundedhexagon` |
| ELLIPTICRECTANGLE | `org.xmind.topicShape.ellipticrectangle` |
| SINGLEBREAKANGLE | `org.xmind.topicShape.singlebreakangle` |
| SINGLEBREAKANGLEWITHLINE | `org.xmind.topicShape.singlebreakanglewithline` |
| DOUBLEROUNDEDANGLE | `org.xmind.topicShape.doubleroundedangle` |
| DOUBLEUNDERLINE | `org.xmind.topicShape.doubleunderline` |
| LEAF | `org.xmind.topicShape.leaf` |
| NEWCLOUD | `org.xmind.topicShape.newcloud` |
| STACK | `org.xmind.topicShape.stack` |
| MATRIXMAIN | `org.xmind.topicShape.matrixMain` |
| FISHHEADTORIGHT | `org.xmind.topicShape.fishHeadToRight` |
| FISHHEADTOLEFT | `org.xmind.topicShape.fishHeadToLeft` |
| FISHBONEROATEDNW | `org.xmind.topicShape.fishbone.NW.rotated` |
| FISHBONEROATEDNE | `org.xmind.topicShape.fishbone.NE.rotated` |
| FISHBONEROATEDSW | `org.xmind.topicShape.fishbone.SW.rotated` |
| FISHBONE_NE_UNDERLINE | `fishbone_ne_underline` |
| FISHBONE_NW_UNDERLINE | `fishbone_nw_underline` |
| FISHBONEROATEDSE | `org.xmind.topicShape.fishbone.SE.rotated` |

### CALLOUTSHAPE (3)

| Constante | Valor literal |
|---|---|
| ELLIPSE | `org.xmind.calloutTopicShape.balloon.ellipse` |
| ROUNDEDRECT | `org.xmind.calloutTopicShape.balloon.roundedRect` |
| RECT | `org.xmind.calloutTopicShape.balloon.rectangle` |

### BOUNDARYSHAPE (12)

| Constante | Valor literal |
|---|---|
| RECT | `org.xmind.boundaryShape.rect` |
| ROUNDEDRECT | `org.xmind.boundaryShape.roundedRect` |
| SCALLOPS | `org.xmind.boundaryShape.scallops` |
| WAVES | `org.xmind.boundaryShape.waves` |
| TENSION | `org.xmind.boundaryShape.tension` |
| POLYGON | `org.xmind.boundaryShape.polygon` |
| ROUNDEDPOLYGON | `org.xmind.boundaryShape.roundedPolygon` |
| NEWBOUNDARY1 | `org.xmind.boundaryShape.newboundary1` |
| NEWBOUNDARY2 | `org.xmind.boundaryShape.newboundary2` |
| NEWBOUNDARY3 | `org.xmind.boundaryShape.newboundary3` |
| FOCUS | `org.xmind.boundaryShape.focus` |
| CROSS | `org.xmind.boundaryShape.cross` |

### ARROWSHAPE (15)

| Constante | Valor literal |
|---|---|
| NORMAL | `org.xmind.arrowShape.normal` |
| SPEARHEAD | `org.xmind.arrowShape.spearhead` |
| DOT | `org.xmind.arrowShape.dot` |
| TRIANGLE | `org.xmind.arrowShape.triangle` |
| SQUARE | `org.xmind.arrowShape.square` |
| DIAMOND | `org.xmind.arrowShape.diamond` |
| HERRINGBONE | `org.xmind.arrowShape.herringbone` |
| NONE | `org.xmind.arrowShape.none` |
| RING | `org.xmind.arrowShape.ring` |
| EYE | `org.xmind.arrowShape.eye` |
| DOUBLEARROW | `org.xmind.arrowShape.doublearrow` |
| SQUARERING | `org.xmind.arrowShape.squarering` |
| ANTITRIANGLE | `org.xmind.arrowShape.antiTriangle` |
| ATTACHED | `org.xmind.arrowShape.attached` |
| HOOK | `org.xmind.arrowShape.hook` |

### RELATIONSHIPSHAPE (4)

| Constante | Valor literal |
|---|---|
| CURVED | `org.xmind.relationshipShape.curved` |
| ANGLED | `org.xmind.relationshipShape.angled` |
| STRAIGHT | `org.xmind.relationshipShape.straight` |
| ZIGZAG | `org.xmind.relationshipShape.zigzag` |

### SUMMARYCONNECTION (8)

| Constante | Valor literal |
|---|---|
| CURLY | `org.xmind.summaryShape.curly` |
| ANGLE | `org.xmind.summaryShape.angle` |
| SQUARE | `org.xmind.summaryShape.square` |
| ROUND | `org.xmind.summaryShape.round` |
| BRACKET | `org.xmind.summaryShape.bracket` |
| SHARP | `org.xmind.summaryShape.sharp` |
| FOLD | `org.xmind.summaryShape.fold` |
| STRAIGHT | `org.xmind.summaryShape.straight` |

### BRANCHCONNECTION (12)

| Constante | Valor literal |
|---|---|
| ROUNDEDELBOW | `org.xmind.branchConnection.roundedElbow` |
| STRAIGHT | `org.xmind.branchConnection.straight` |
| CURVE | `org.xmind.branchConnection.curve` |
| ARROWEDCURVE | `org.xmind.branchConnection.arrowedCurve` |
| FOLD | `org.xmind.branchConnection.fold` |
| FOLD2 | `org.xmind.branchConnection.fold2` |
| ROUNDEDFOLD | `org.xmind.branchConnection.roundedfold` |
| BIGHT | `org.xmind.branchConnection.bight` |
| ELBOW | `org.xmind.branchConnection.elbow` |
| HORIZONTAL | `org.xmind.branchConnection.timeline.horizontal` |
| NONE | `org.xmind.branchConnection.none` |
| CALLOUTLINE | `calloutLine` |

### ARROWLINEPATTERN (6)

| Constante | Valor literal |
|---|---|
| DASH | `dash` |
| DASHDOT | `dash-dot` |
| DASHDOTDOT | `dash-dot-dot` |
| DOT | `dot` |
| SOLID | `solid` |
| ROUNDDOT | `round-dot` |

### TEXTTRANSFORM (4)

| Constante | Valor literal |
|---|---|
| MANUAL | `manual` |
| CAPITALIZE | `capitalize` |
| UPPERCASE | `uppercase` |
| LOWERCASE | `lowercase` |

## structures.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/structures.ts) · blob 02ff44b830986501454b92ed82359ec19b1e0cb0

### STRUCTURECLASS (29)

| Constante | Valor literal |
|---|---|
| LOGICRIGHT | `org.xmind.ui.logic.right` |
| LOGICLEFT | `org.xmind.ui.logic.left` |
| TREERIGHT | `org.xmind.ui.tree.right` |
| TREELEFT | `org.xmind.ui.tree.left` |
| ORGCHARTDOWN | `org.xmind.ui.org-chart.down` |
| ORGCHARTUP | `org.xmind.ui.org-chart.up` |
| MAPCLOCKWISE | `org.xmind.ui.map.clockwise` |
| MAPANTICLOCKWISE | `org.xmind.ui.map.anticlockwise` |
| MAP | `org.xmind.ui.map` |
| MAPUNBALANCED | `org.xmind.ui.map.unbalanced` |
| MAPFLOATING | `org.xmind.ui.map.floating` |
| MAPFLOATINGCLOCKWISE | `org.xmind.ui.map.floating.clockwise` |
| MAPFLOATINGANTICLOCKWISE | `org.xmind.ui.map.floating.anticlockwise` |
| TIMELINEHORIZONTAL | `org.xmind.ui.timeline.horizontal` |
| TIMELINEHORIZONTALUP | `org.xmind.ui.timeline.horizontal.up` |
| TIMELINEHORIZONTALDOWN | `org.xmind.ui.timeline.horizontal.down` |
| TIMELINEVERTICAL | `org.xmind.ui.timeline.vertical` |
| FISHBONELEFTHEADED | `org.xmind.ui.fishbone.leftHeaded` |
| LEFTHEADEDNENORMAL | `org.xmind.ui.fishbone.structure.NE.normal` |
| LEFTHEADEDSENORMAL | `org.xmind.ui.fishbone.structure.SE.normal` |
| FISHBONERIGHTHEADED | `org.xmind.ui.fishbone.rightHeaded` |
| RIGHTHEADEDNWNORMAL | `org.xmind.ui.fishbone.structure.NW.normal` |
| RIGHTHEADEDSWNORMAL | `org.xmind.ui.fishbone.structure.SW.normal` |
| SPREADSHEET | `org.xmind.ui.spreadsheet` |
| SPREADSHEETROW | `org.xmind.ui.structure.spreadsheet.row` |
| COLUMNSPREADSHEET | `org.xmind.ui.spreadsheet.column` |
| SPREADSHEETCOLUMN | `org.xmind.ui.structure.column.spreadsheet` |
| LOGICCHARTRIGHT | `org.xmind.ui.logic-chart.right` |
| LOGICCHARTLEFT | `org.xmind.ui.logic-chart.left` |

## models.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/models.ts) · blob 1c8b70b1ba091317fe90c9c450ad928da1687d28

### MODEL_TYPE (18)

| Constante | Valor literal |
|---|---|
| BASE_COMPONENT | `BaseComponent` |
| STYLE_COMPONENT | `StyleComponent` |
| STYLE | `Style` |
| BOUNDARY | `Boundary` |
| SUMMARY | `Summary` |
| HREF | `Href` |
| LABEL | `Label` |
| LEGEND | `Legend` |
| MARKER | `Marker` |
| NOTE | `Note` |
| NUMBERING | `Numbering` |
| RELATIONSHIP | `Relationship` |
| SHEET | `Sheet` |
| THEME | `Theme` |
| TOPIC | `Topic` |
| EXTENSION | `Extension` |
| IMAGE | `Image` |
| WORKBOOK | `workbook` |

### TOPIC_TYPE (5)

| Constante | Valor literal |
|---|---|
| ATTACHED | `attached` |
| DETACHED | `detached` |
| SUMMARY | `summary` |
| CALLOUT | `callout` |
| ROOT | `root` |

### NUMBERFORMAT (5)

| Constante | Valor literal |
|---|---|
| NONE | `org.xmind.numbering.none` |
| ARABIC | `org.xmind.numbering.arabic` |
| ROMAN | `org.xmind.numbering.roman` |
| LOWERCASE | `org.xmind.numbering.lowercase` |
| UPPERCASE | `org.xmind.numbering.uppercase` |

### NUMBERSEPARATOR (5)

| Constante | Valor literal |
|---|---|
| COMMA | `org.xmind.numbering.separator.comma` |
| DOT | `org.xmind.numbering.separator.dot` |
| HYPHEN | `org.xmind.numbering.separator.hyphen` |
| DASH | `org.xmind.numbering.separator.dash` |
| OBLIQUE | `org.xmind.numbering.separator.oblique` |

### INFO_ITEM_DISPLAY_MODE (2)

| Constante | Valor literal |
|---|---|
| CARD | `card` |
| ICON | `icon` |

### INFOITEM_TYPE_FULL (6)

| Constante | Valor literal |
|---|---|
| LABEL | `org.xmind.ui.infoItem.label` |
| HREF | `org.xmind.ui.infoItem.hyperlink` |
| NOTE | `org.xmind.ui.infoItem.notes` |
| TASK | `org.xmind.ui.infoItem.taskInfo` |
| AUDIO | `org.xmind.ui.infoItem.AudioNotes` |
| COMMENT | `org.xmind.ui.infoItem.comments` |

### INFOITEM_TYPE_SHORT (6)

| Constante | Valor literal |
|---|---|
| LABEL | `label` |
| HREF | `href` |
| NOTE | `note` |
| TASK | `task` |
| AUDIO | `audio` |
| COMMENT | `comments` |

### INFO_ITEM_STYLE_TYPE (3)

| Constante | Valor literal |
|---|---|
| CLASSIC | `classic` |
| FASHION | `fashion` |
| ACC_TO_JSON | `accToJSON` |

### DIRECTION (5)

| Constante | Valor literal |
|---|---|
| UP | `up` |
| DOWN | `down` |
| LEFT | `left` |
| RIGHT | `right` |
| NONE | `none` |

### MANIFEST (2)

| Constante | Valor literal |
|---|---|
| FILE_ENTRIES | `file-entries` |
| FILE_ENTRY | `file-entry` |

## extensions.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/extensions.ts) · blob d27b4c11c74e9a8e556ede3be24ff85f7255e7e6

### EXTENSION_ELEMENT (1)

| Constante | Valor literal |
|---|---|
| CONTENT | `content` |

### EXTENSION_PROVIDER (4)

| Constante | Valor literal |
|---|---|
| TASK_INFO | `org.xmind.ui.taskInfo` |
| AUDIO_NOTES | `org.xmind.ui.audionotes` |
| UNBALANCED_MAP | `org.xmind.ui.map.unbalanced` |
| SPREAD_SHEET | `org.xmind.ui.spreadsheet` |

### EXTENSION_EVENT (2)

| Constante | Valor literal |
|---|---|
| ADD_RESOURCE_REF | `addResourceRef` |
| REMOVE_RESOURCE_REF | `removeResourceRef` |

## figures.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/figures.ts) · blob c9f29451b3661f1cd455262e17c32a83f57444f5

### FIGURE_TYPE (26)

| Constante | Valor literal |
|---|---|
| SHEET | `sheet` |
| BRANCH | `branch` |
| TOPIC | `topic` |
| BOUNDARY | `boundary` |
| RELATIONSHIP | `relationship` |
| SUMMARY | `summary` |
| CONNECTION | `connection` |
| COLLAPSE_EXTEND | `collapseextend` |
| TOPIC_TITLE | `topictitle` |
| RELATIONSHIP_TITLE | `relationshiptitle` |
| NUMBERING | `numbering` |
| IMAGE | `image` |
| LABELS | `labels` |
| LABEL | `label` |
| MARKERS | `markers` |
| MARKER | `marker` |
| INFORMATION | `information` |
| SELECT_BOX | `selectbox` |
| RESIZE_BOX | `resizebox` |
| TOPIC_SELECT_BOX | `topic_selectbox` |
| PLACE_HOLDER_TOPIC | `placehodertopic` |
| MATRIX | `matrix` |
| MATRIX_LABEL | `matrixlabel` |
| MATRIX_CELL | `matrixcell` |
| MATRIX_PLUS | `matrixplus` |
| BOUNDARY_TITLE | `boundarytitle` |

## actions.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/actions.ts) · blob 6ebf40835a010bb6303202996a28c5ee4c3e308e

### ACTION_NAMES (126)

| Constante | Valor literal |
|---|---|
| ADD_NEW_SHEET | `addNewSheet` |
| CHANGE_SHEET_TITLE | `changeSheetTitle` |
| CLOSE_UNDO_KEEP_MODE | `closeUndoKeepMode` |
| OPEN_UNDO_KEEP_MODE | `openUndoKeepMode` |
| REDO | `redo` |
| REFRESH_MIND_MAP | `refreshMindMap` |
| REMOVE_SHEET | `removeSheet` |
| SET_EXT_COL_ICON_DISPLAY | `setExtColIconDisplay` |
| UNDO | `undo` |
| WORKBOOK_SAVED | `workbookSaved` |
| ADD_BOUNDARY | `addBoundary` |
| ADD_CALLOUT_TOPIC | `addCalloutTopic` |
| ADD_CLASS | `addClass` |
| ADD_FLOATING_TOPIC | `addFloatingTopic` |
| ADD_IMAGE | `addImage` |
| ADD_PARENT_TOPIC | `addParentTopic` |
| ADD_RELATIONSHIP | `addRelationship` |
| ADD_SUB_TOPIC | `addSubTopic` |
| ADD_SUMMARY | `addSummary` |
| ADD_TOPIC_AFTER | `addTopicAfter` |
| ADD_TOPIC_BEFORE | `addTopicBefore` |
| ALIGN | `align` |
| CANCEL_ADD_RELATIONSHIP | `cancelAddRelationship` |
| CHANGE_BORDER_COLOR | `changeBorderColor` |
| CHANGE_BORDER_GRADIENT | `changeBorderGradient` |
| CHANGE_BORDER_WIDTH | `changeBorderWidth` |
| CHANGE_BOUNDARY_BACKGROUND_COLOR | `changeBoundaryBackgroundColor` |
| CHANGE_BOUNDARY_LINE_COLOR | `changeBoundaryLineColor` |
| CHANGE_BOUNDARY_LINE_PATTERN | `changeBoundaryLinePattern` |
| CHANGE_BOUNDARY_OPACITY | `changeBoundaryOpacity` |
| CHANGE_BOUNDARY_PRE_INSTALL_STYLE | `changeBoundaryPreInstallStyle` |
| CHANGE_BRANCH_LINE_STYLE | `changeBranchLineStyle` |
| CHANGE_CJK_FONT_FAMILY | `changeCJKFontFamily` |
| CHANGE_COLOR_GRADIENT | `changeColorGradient` |
| CHANGE_COLOR | `changeColor` |
| CHANGE_COMMENTS_INFO | `changeCommentsInfo` |
| CHANGE_COMPONENT_PRE_INSTALL_STYLE | `changeComponentPreInstallStyle` |
| CHANGE_END_ARROW_TYPE | `changeEndArrowType` |
| CHANGE_FILL_GRADIENT | `changeFillGradient` |
| CHANGE_FONT_FAMILY | `changeFontFamily` |
| CHANGE_FONT_SIZE | `changeFontSize` |
| CHANGE_FONT_STYLE | `changeFontStyle` |
| CHANGE_FONT_WEIGHT | `changeFontWeight` |
| CHANGE_HYPER_LINK | `changeHyperLink` |
| CHANGE_INFO_ITEM_DISPLAY | `changeInfoItemDisplay` |
| CHANGE_LABEL | `changeLabel` |
| CHANGE_LEGEND_DISPLAY | `changeLegendDisplay` |
| CHANGE_LINE_COLOR | `changeLineColor` |
| CHANGE_LINE_PATTERN | `changeLinePattern` |
| CHANGE_LINE_TAPERED | `changeLineTapered` |
| CHANGE_LINE_WIDTH | `changeLineWidth` |
| CHANGE_MAP_OPACITY | `changeMapOpacity` |
| CHANGE_MARKER | `changeMarker` |
| CHANGE_MULTI_LINE_COLORS | `changeMultiLineColors` |
| CHANGE_NOTE | `changeNote` |
| CHANGE_RELATIONSHIP_LINE_COLOR | `changeRelationshipLineColor` |
| CHANGE_RELATIONSHIP_PRE_INSTALL_STYLE | `changeRelationshipPreInstallStyle` |
| CHANGE_SHAPE_CLASS | `changeShapeClass` |
| CHANGE_SHAPE_COLOR | `changeShapeColor` |
| CHANGE_SHEET_BACKGROUND | `changeSheetBackground` |
| CHANGE_START_ARROW_TYPE | `changeStartArrowType` |
| CHANGE_STICKER | `changeSticker` |
| CHANGE_STRUCTURE | `changeStructure` |
| CHANGE_SUMMARY_LINE_COLOR | `changeSummaryLineColor` |
| CHANGE_SUMMARY_LINE_STYLE | `changeSummaryLineStyle` |
| CHANGE_SUMMARY_LINE_WIDTH | `changeSummaryLineWidth` |
| CHANGE_TEXT_ALIGN | `changeTextAlign` |
| CHANGE_TEXT_COLOR | `changeTextColor` |
| CHANGE_TEXT_DECORATION | `changeTextDecoration` |
| CHANGE_TEXT_TRANSFORM | `changeTextTransform` |
| CHANGE_THEME | `changeTheme` |
| CHANGE_TITLE | `changeTitle` |
| CHANGE_TOPIC_CUSTOM_WIDTH | `changeTopicCustomWidth` |
| CHANGE_TOPIC_OVERLAP | `changeTopicOverlap` |
| CHANGE_TOPIC_POSITIONING | `changeTopicPositioning` |
| CHANGE_TOPIC_PRE_INSTALL_STYLE | `changeTopicPreInstallStyle` |
| COLLAPSE_BRANCHES | `collapseBranches` |
| COPY_STYLE | `copyStyle` |
| COPY | `copy` |
| CUT | `cut` |
| DELETE_ITEM | `deleteItem` |
| DIVIDE | `divide` |
| DUPLICATE_TOPIC | `duplicateTopic` |
| EXCHANGE_SIBLING_TOPIC | `exchangeSiblingTopic` |
| EXTEND_BRANCHES | `extendBranches` |
| FIT_MAP | `fitMap` |
| FOCUS_CENTER | `focusCenter` |
| FOCUS_INPUT | `focusInput` |
| HIDE_EDIT_BOX | `hideEditBox` |
| HIDE_TITLE | `hideTitle` |
| INSERT_AUDIO_NOTES_ON_NEW_TOPIC | `insertAudioNotesOnNewTopic` |
| INSERT_AUDIO_NOTES | `insertAudioNotes` |
| INSERT_HREF_ON_NEW_TOPIC | `insertHrefOnNewTopic` |
| MOVE_VIEWPORT | `moveViewport` |
| PASTE_STYLE | `pasteStyle` |
| PASTE | `paste` |
| PRE_ADD_FLOATING_TOPIC | `preAddFloatingTopic` |
| REMOVE_ALL_SELECTION | `removeAllSelection` |
| REMOVE_AUDIO_NOTES | `removeAudioNotes` |
| REMOVE_CLASS | `removeClass` |
| REMOVE_MARKER | `removeMarker` |
| REMOVE_MARKER_GROUP | `removeMarkerGroup` |
| REMOVE_SELECTION | `removeSelection` |
| REMOVE_TASK_INFO | `removeTaskInfo` |
| REPAIR_EDIT_RECEIVER_POSITION | `repairEditReceiverPosition` |
| RESET_IMAGE | `resetImage` |
| RESIZE_IMAGE | `resizeImage` |
| RESET_POSITION | `resetPosition` |
| RESIZE_EDITOR | `resizeEditor` |
| SELECT_ALL | `selectAll` |
| SELECT | `select` |
| SELECTION_NAVIGATE | `selectionNavigate` |
| SELECT_TOPIC_BY_ID | `selectTopicById` |
| SET_DEVICE_SCALE | `setDeviceScale` |
| SET_MINI_MAP_DISPLAY | `setMiniMapDisplay` |
| SET_STYLE_OBJECT | `setStyleObject` |
| SET_SUMMARY_STYLE_OBJECT | `setSummaryStyleObject` |
| SET_TRANSFORM | `setTransform` |
| SHEET_SAVED | `sheetSaved` |
| SHOW_EDIT_BOX | `showEditBox` |
| SHOW_TITLE | `showTitle` |
| SHOW_VIEW_IN_VIEWPORT | `showViewInViewport` |
| TOGGLE_SELECT | `toggleSelect` |
| UPDATE_CLASS_INTO_THEME | `updateClassIntoTheme` |
| ZOOM | `zoom` |
| SHOW_BRANCH_ONLY | `showBranchOnly` |

## xaptypes.ts
[Fuente fijada](https://github.com/xmindltd/xmind-model/blob/c448b0fcfc8bee51f68124aae87a57e3947c6b44/src/common/constants/xaptypes.ts) · blob 7c27cb454dce8f075252f28c9d03fa395e816f35

### XAP_TYPE (3)

| Constante | Valor literal |
|---|---|
| IMAGE | `image` |
| ATTACHMENT | `attachment` |
| X_STICKER | `x-sticker` |

## Pruebas propuestas
C01: correspondencia propiedad/unidad/objetivo, edición individual y guardado Desktop; C02: formas, ramas y patrones; C03: cambios tema/esqueleto, override/reset y herencia; C04: Matrix por filas/columnas, etiquetas, IDs y extensión; C05: numeración y separadores con cambio de nivel y orden; C06: marcadores y recursos personalizados; C07: copia/pega de estilo vs copia nodo y remapeo; C08: preservación opaca de claves modernas desconocidas. No ejecutadas. Sin cambios de motor, catálogo, Python ni dependencias. Próximo: contrastar SDK/CLI oficiales actuales y fixtures Desktop.
