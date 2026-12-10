# CORE-RELEASE-03 — release risk and distribution record

Status: NO-GO until the evidence below is complete. Candidate 0.2.0, IR 1.0.0. AstroXmind stays pinned to da322a39.

## Residual UUID advisory

GHSA-w5hq-g745-h8pq: buffer bounds checks for UUID v3/v5/v6 with a supplied buffer. The installed xmind 2.2.33 depends on uuid 3.4.0. Our Node adapter calls SDK Workbook, Topic, Marker and Zipper, not UUID directly. Earlier workflow 48634824949 reported v4 references; this is preliminary evidence, not proof of absence of vulnerable calls. Review exact installed SDK, xmind-model and all reachable callers, including minified code, before accepting a time-limited exception. No incompatible uuid override or SDK downgrade. If affected, repair before release. Dev tool updates integrated at 101adf86; verify final npm audit full and production reports. No critical/high or unreviewed residual findings permitted.

## Licenses

Retain root MIT license. Preserve original copyright, permission and disclaimer notices of any redistributed third-party code. JSZip offers MIT OR GPL-3.0-or-later: select MIT for this distribution. Pako MIT AND Zlib: preserve both sets of applicable notices, attribution and origin; mark altered source if redistributed altered. Do not claim ownership of upstream code. Dependencies installed separately by npm retain their own license files. Browser bundles containing dependency code require a corresponding notice inventory before distribution; do not assume npm package license covers bundled assets. Review final inventory and actual tarball contents. MPL development tooling is not part of the production library unless evidence shows it bundled. Record any other license obligations found in final inventory.

## Phase-6 reconciliation

Keep current schema-validator, complete-validator, semantic-validator and generated types. Historical phase-6 has 62 exclusive commits; do not merge obsolete implementation. Three negative cases recovered at 86b96f87; current schema and PMD implementation contracts govern. Keep branch as archive until outstanding historical decision/documentation comparison is completed.

## Release gate

Require exact final main SHA, CI Ubuntu/Windows green, preflight and license evidence, package SHA256, manifest and clean install, documented review of residual risks, and a release authorization record. Never publish to npm registry. No consumer migration until independent installed-package equivalence.
