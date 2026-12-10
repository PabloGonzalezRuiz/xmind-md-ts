## CORE-RELEASE-02F — estado de integración

Reparación selectiva incorporada en e656ca2b (cross-spawn 7.1.2, blob 4977fcfc). Ejecución 48632675853, artefacto 16450451147. Pendiente comprobar independientemente contenido y checksums del artefacto, CI 48633190674, licencias 48633190743 y preflight 48633190832, vulnerabilidades restantes y reconciliación phase-6. No fusionar ni publicar hasta cerrar puertas. AstroXmind conserva pin da322a39.

# XMind MD TS

## CORE-RELEASE-02B — bloqueo de seguridad

CI del candidato f79c4cdd inicialmente en curso. Auditoría previa: cross-spawn 7.0.6 (dev, ESLint) crítico; versión corregida 7.1.1 según https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f. minimatch 10.2.6, ESLint 10.14.0 y typescript-eslint 8.72.2 son dev; uuid 3.4.0 transitivo de xmind 2.2.33 es producción. No aplicar override de uuid incompatible ni npm audit fix --force. Regenerar lockfile con npm update cross-spawn --package-lock-only --ignore-scripts y comprobar diff, npm ci, audit completo y producción. No se pudo obtener metadata npm en entorno actual (DNS EAI_AGAIN); no inventar integridad. Pendientes licencias, preflight, reconciliación phase-6 y release. Astro conserva da322a39. No fusionar hasta puertas satisfechas.

## CORE-RELEASE-01 — candidato 0.2.0

Promoción controlada del núcleo utilizado por AstroXmind (da322a39), con documentación 9f8b4bb9 y recuperación de prueba de conservación de tema. PR #3 hacia main. Versión 0.2.0 aún no publicada; preflight genera tarball/checksum temporal, no release. API portable, Node y navegador más CLI. No migrar AstroXmind hasta verificar paquete publicado y equivalencia con pin anterior. Mantener ramas divergentes; phase-6 tiene 62 commits exclusivos, auditoría de diferencias pendiente. Seguridad/licencias y preflight obligatorios antes de publicar; no npmjs.

## Dirección vigente · TS-CORE · 02-12-2026

[Hoja de ruta estratégica](docs/ts-core-roadmap.md) y [laboratorio nativo XMind](docs/research/xmind/README.md). Orden del usuario: conocimiento → CI → reutilización AstroXmind → parser PMD Python → núcleo/CLI → códec nativo → conformidad → integración no destructiva. TS-CORE-01 a 05 completadas; siguiente TS-CORE-06. TypeScript motor preferente, Python referencia, AstroXmind consumidor. Mantener restricciones de seguridad y publicación NO-GO; no fusionar ramas ni modificar catálogo privado. Este orden prevalece sobre prioridades históricas incompatibles; la arquitectura objetivo no es capacidad actual.


**XMind MD TS** es una herramienta de línea de comandos (CLI) que convierte documentos Markdown enriquecidos en mapas mentales XMind, JSON y SVG. Utiliza un modelo interno neutral y versionado (IR) para separar la autoría Markdown de los formatos de salida.

**Alcance del paquete:** CLI y [API TypeScript/JavaScript](docs/core-api.md) separadas. El núcleo portable se importa desde `xmind-md-ts`, con adaptadores explícitos `xmind-md-ts/node` y `xmind-md-ts/browser`. Paquete privado; aún no publicado.

## Estado del proyecto

- Versión del paquete en preparación: `0.2.0`.
- Contrato IR: `1.0.0`.
- Rama de trabajo: `feature/aud-003-runtime-schema`.
- La validación automatizada incluye formato, lint, generación de tipos, typecheck, pruebas, compilación, ejemplos e instalación limpia del tarball.
- La publicación pública en GitHub Releases sigue pendiente de las correcciones y autorizaciones finales; los artefactos temporales de Actions no son releases oficiales.
- No se ha publicado el paquete en npm.

## Instalación desde GitHub Releases

Cuando exista una release oficial, descarga el tarball `xmind-md-ts-0.1.0.tgz` y `SHA256SUMS.txt` desde sus Assets. Verifica el checksum y ejecuta:

```powershell
Get-FileHash .\\xmind-md-ts-0.1.0.tgz -Algorithm SHA256
npm install --global .\\xmind-md-ts-0.1.0.tgz
xmind-md --help
```

La guía completa está en [docs/user-guide.md](docs/user-guide.md). Hasta que se publique una release oficial, los artefactos temporales de Actions no deben considerarse versiones distribuidas.

## Inicio rápido

Ejemplo de validación:

```powershell
xmind-md validate .\\examples\\quick-start.md
```

Exportar a XMind:

```powershell
xmind-md export .\\examples\\quick-start.md --format xmind --output .\\salida\\quick-start.xmind
```

Exportar a SVG:

```powershell
xmind-md export .\\examples\\quick-start.md --format svg --output .\\salida\\quick-start.svg
```

## Documentación

- [Contrato PMD implementado y transporte TT05](docs/pmd-implemented-contract.md)

- [Guía de usuario e instalación](docs/user-guide.md)
- [Gramática Markdown](docs/grammar.md)
- [Sistema de estilos](docs/style-system.md)
- [Especificación IR](docs/ir-specification.md)
- [JSON Schema IR v1.0.0](spec/ir-v1.schema.json)
- [Arquitectura](docs/architecture.md)
- [CLI](docs/cli.md)
- [Adaptadores y matriz de capacidades](docs/adapters.md)
- [Validación del esquema](docs/schema-validation.md)
- [Calidad y pruebas](docs/quality-and-testing.md)
- [Versionado y compatibilidad](docs/versioning-and-compatibility.md)
- [ADR-0001: SDK oficial XMind](docs/decisions/ADR-0001-xmind-sdk.md)
- [Changelog](CHANGELOG.md)

## Desarrollo desde el repositorio

Requisitos: Node.js 24 o posterior y npm.

```powershell
npm ci
npm run verify
npm run build
npm start -- --help
```

El paquete se construye desde el código TypeScript y se verifica mediante instalación limpia antes de distribuirlo.

## Formatos y limitaciones

- Markdown enriquecido con front matter, encabezados, listas, tablas, código, citas, imágenes y directivas.
- IR neutral con contrato versionado.
- Exportación a JSON, XMind y SVG.
- Los adaptadores pueden emitir diagnósticos de pérdida cuando el formato de destino no representa todos los elementos del IR. Consulta [adaptadores](docs/adapters.md).

## Licencia

Licencia MIT. Consulta [LICENSE](LICENSE).
