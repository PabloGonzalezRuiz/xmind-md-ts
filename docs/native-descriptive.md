# TreeTable descriptivo: puente XMind ↔ Markdown

Primera implementación acotada al cambio del rol descriptivo de nodos existentes de una tabla árbol nativa. El lector identifica el icono canónico del catálogo AstroXmind por SHA-256 de los recursos reales; el escritor inserta la definición nativa, el recurso PNG, la referencia y el estilo. La marca no se deduce del color.

La proyección devuelve una lista Markdown compatible con TreeTable, con anotaciones `[numbering=none; descriptive=true]` (o numeración arábiga y gradual). La función escritora valida la huella del archivo, la lista de IDs y el texto literal previo; solo admite cambios en la propiedad descriptiva. Para volver a aplicar debe conservarse el XMind de partida y el objeto de proyección. No equivale todavía a un códec general de edición de TreeTable.

El estilo se normaliza al perfil V3; una palabra por línea en el título descriptivo. Los otros nodos y recursos no se transforman. Quitar el marcador retira la semántica, no recupera un estilo previo arbitrario. La validación Desktop sigue pendiente.

Revisión visual: Pablo confirma que el icono V1 aparece en Desktop pero resulta demasiado tenue sobre gris. V2 ensaya una D negra con círculo negro y fondo blanco; V3 adopta una D blanca sobre círculo negro sólido y exterior transparente. V4 utiliza el círculo gris oscuro (#404040) solicitado por Pablo. El conversor identifica las cuatro variantes por su huella, y usa V4 para nuevas definiciones.

Validación local del 05-12-2026: 232 pruebas del núcleo correctas; tipos, lint y compilación correctos. Ensayo privado con la V3: 48 nodos de la tabla, cinco descripciones seleccionadas explícitamente para la prueba, dos viajes estables, cero diagnósticos. El archivo original no se modifica ni se publica. Pendiente comprobar que el cliente Desktop conserva el PNG exacto al importar el marcador por su interfaz y guardar.

**Validación Desktop completada en el alcance STYLE-01:** V8 guardada conservó marcador, grupo, PNG y UUID. El mapa con 43 iconos aplicados no instaló el catálogo local. XRB v0.3 instaló los siete grupos respetando nombres y opciones de cambio según Pablo. La V9 añadió DESCRIPTIVO con UUID distinto, fondo azul y tachado; el motor identificó seis celdas por huella del PNG, normalizó el estilo, conservó 51 IDs y el hijo PRUEBA, dos viajes estables y cero diagnósticos. Pablo confirmó visualmente V10. No publicar los originales. Integración general de PMD, edición estructural y wiki pendiente.

## Futuro: sustitución determinista de ramas de la wiki

Separar este flujo de la IA y del agente de estilo. Exportar una rama con un identificador permanente del destino wiki (UUID documental, no nombre ni ruta), ID de raíz, ID de exportación, versión de formato y revisión/huella de la rama original. Guardar esa identidad en metadatos de transporte que sobrevivan a guardar como en XMind; verificar experimentalmente dónde es más fiable conservarla. Mantener el ID de la rama independiente de nombres, ubicación y de los IDs internos XMind individuales.

Al recibir el fichero, un importador determinista valida el manifiesto, resuelve el UUID contra el índice wiki, comprueba la revisión esperada, muestra una comparación y sustituye **solo** el subárbol autorizado. Si el destino no existe, la identidad no es única, el formato no es compatible o la rama cambió desde su exportación, detener y solicitar resolución del conflicto. No sobrescribir silenciosamente. Conservar IDs de elementos existentes, generar IDs para nuevos, registrar historial y permitir revertir mediante revisión o commit. La IA no decide dónde escribir; opcionalmente ayuda con el contenido antes de exportar.

Pendiente: diseñar transporte, prueba de persistencia Desktop, reconciliación de IDs, simulación de sustitución, conflicto de concurrencia y confirmación de publicación. No se toca la wiki real durante el laboratorio.
