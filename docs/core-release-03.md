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

## Verified evidence at 66ebf151

CI 48637706894, license audit 48637707007 and preflight 48637706792 all completed success. License ZIPs independently opened and SHA-256 checked: Ubuntu 16451326657 / 6681ef31ae1ef0ce5484018c0f56a0ef06782bf1b99d70fcecd430ba5a2a4eb2; Windows 16452202390 / 3292ae1e6a5f8835b0930c65a6196b785a89e3795691a03bdba4052ed5012ea3. Both inventories have 123 production and 251 total dependencies; production 117 MIT, 2 ISC, 1 BSD-2, 1 BSD-3, 1 MIT AND Zlib (pako 1.0.11), 1 MIT OR GPL-3.0-or-later (jszip 3.10.1). Select MIT for JSZip; preserve original notices for both pako licenses. MPL lightningcss is dev only. Inventory is not evidence that bundled notices have been included.

UUID artifact 16450908537 independently opened, ZIP SHA256 e6ef63c6da009949788886e462942e39a8ce78222332de435cd6de2a9bc0d443 verified. sdk-uuid.txt identifies require('uuid/v4') in dist/core/base.js and dist/core/theme.js; xmind-model uses own UUID generator. Both minified bundles are truncated to 600 characters in the report. No final non-exposure determination: inspect entrypoint and exact loaded modules, including dynamic imports and relevant bundle code. Do not issue GO yet. Keep historical branch until remaining documentation comparison is recorded.

## SDK evidence review (b7b84a37)

Workflow 48638739027 completed successfully; archive 16451708946 SHA-256 32d9c6d6583529777a3924c3026ed18b741ac479ce6ea05070738b2da74e1315 verified directly. All 290 indexed source hashes match archive bytes. Runtime probe resolves xmind/dist/index.js and loads uuid/v4.js, uuid/lib/rng.js and uuid/lib/bytesToUuid.js only from UUID. This supports a limited non-observed-exposure finding for the tested export path, not an unconditional security exception. Browser graph has 506 inputs; native adapter code is present, but the SDK itself is not. 126 original notice records collected. CI 48638738799, preflight 48638738747 and licenses 48638738904 completed success. Preserve source evidence and revisit when lockfile or SDK changes. No GO until final distribution notices and historical reconciliation are reviewed.
