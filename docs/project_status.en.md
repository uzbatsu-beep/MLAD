<!-- machine-generated draft; editorial review required. -->
> **English** · [Русский](project_status.ru.md) · [English](project_status.en.md) · [Original / Оригинал](project_status.md)

# MLAD — current project status

Verified 27 November 2026 against main `39137a60f68041ed1b4e65d2c3fcdf3518dff3d8`, PR #52 merged. Runtime baseline: PR #51, [merge commit CI](https://github.com/uzbatsu-beep/MLAD/actions/runs/45813397360) SUCCESS. Latest published build: [rc.10](https://github.com/uzbatsu-beep/MLAD/releases/tag/v0.5.0-rc.10-unified-offline) — separate release, does not contain subsequent Semantic Core v2. Distinguish main, CI artifact and release.

## Implemented

| Component | Status and limits |
| --- | --- |
| Lossless native parser | Immutable bytes, SHA-256, physical lines, unknown/post-END |
| Controller memory | DX100/DX200/YRC1000; incomplete OEM/firmware coverage |
| Semantic Core v2 | Unified facade, IPC version 1, SourceIdentity and spans; 200 rung refs preview |
| Static analysis | READ/WRITE/UNKNOWN; dataflow hypotheses, not execution |
| Native Workspace | Source, Ladder, blocks, IONAME, search and navigation |
| JSON drafts | Graph/Advanced, tri-state and supported forms |
| Offline project | `*.mladproj.json`, `*.mlad.json` v1; SHA and relative paths |
| Filesystem | Staged write, backup, File ID, path restrictions; residual ACL/TOCTOU/multifile recovery open |

## Planned

PR #52 approved UI; new layouts not implemented. Next stable tasks V5-03 Controller Profiles, V5-04 Signal Index, V5-05 UI Foundation, V5-06 Workspace, V5-07 Ladder Viewer, V5-08 Inspector. PR numbers indicative. [Roadmap](roadmap.en.md), [plan](implementation_plan.en.md).

## Verification and limits

`CIOPRG.LST` and `IONAME.DAT` read-only. HSES/FTP, native writer, live I/O and deployment BLOCKED. UserSmoke=NOT RUN; OEMBench=NOT RUN. OEM scan, System/User permissions and full semantics unverified. Never load synthetic fixtures onto a robot.

## History and sources

[Architecture](architecture.en.md) · [Gates](verification_gates.en.md) · [21 November audit](repository_audit_2026-11-21.en.md) · [CHANGELOG](../CHANGELOG.en.md). All previous detailed records PR #1–#51 preserved in an [immutable snapshot](https://github.com/uzbatsu-beep/MLAD/blob/0754dea0d37f5fbc45c795008b60fe69e6c8b08f/docs/project_status.md). Do not duplicate them here; update current status only.

## Engineering UI — V5-06 Preview (30 November 2026)

PR #62 merged; owner screenshot confirms light theme launch, opened CIOPRG/IONAME and readable simple Ladder rung. Not full theme, density or DPI verification. Next functional PR: shell with compact file access, panels and continuous bounded rung preview. Full CI of new package and Windows UserSmoke still require confirmation. V5-03/04 and remaining V5-07 not closed; G2 not reached. Native write and online not authorized.

## V5-07 Ladder Viewer v3 — functional integration (30 November 2026)

PR #63 merged after CI 5/5; Windows UserSmoke not performed. New PR implements separate full Viewer snapshot, continuous virtualized view and shared scrolling, compact Boolean diagrams and inline contact/coil comments. Syntactically recognized instructions with unverified semantics displayed as cards/source. Full CI, Windows Preview, manual tests, memory/performance and G2 require verification. Not OEM semantic verification or removal of all resource limits. V5-03/04/08 remain open.

## V5-07.A — Viewer Stabilization & Navigation (2 December 2026)

PR #64 merged, automated Windows Preview available. Manual results not received. Next functional package adds navigation, exact search, history, adjustable split, individual graph folding, display text copy and Windows Preview provenance. Requests bound to opened source path. Full CI of latest change, Windows UserSmoke and performance measurements require confirmation. OFFLINE/read-only unchanged; V5-07.B/C and G2 not closed.
<!-- MLAD-I18N:NAV:END -->

# MLAD — Current project status

Verified 5 December 2026: main `154b8cd7f94c9992f3aab1e17f37b4c593d80533`, PR #70 merged, [main CI PASS](https://github.com/uzbatsu-beep/MLAD/actions/runs/47377344502). PR #71 open (Draft), head `61bd62d6ddc3b06d689b1a44d0bbe523bdf8fdc5`, [CI PASS 5/5](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974); [Windows Preview](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974/artifacts/15860889182) available, manual acceptance NOT RUN. Latest published release is rc.10, which excludes these changes.

## Delivery status

| ID | PR | Scope | Git |
| --- | --- | --- | --- |
| V5-05 | #62 | UI Foundation | merged |
| V5-06 | #63 | Engineering Workspace | merged |
| V5-07 | #64 | Ladder Viewer v3 | merged |
| V5-07.A | #65 | Navigation | merged |
| V5-07.B | #66 | OEM instruction catalog | merged |
| V5-07.B.1 | #67 | Unified Network Rendering | merged |
| DEF-UN-01 | #68 | OUT rendering recovery | merged |
| V5-07.C | #69 | DAT/NAM integration | merged |
| DEV-01–06 | #70 | Development order | merged |
| V5-07.C | #71 | Portable DAT / manual bindings | Draft, CI PASS |
| V5-08 | — | Signal Inspector & Cross Reference | Not started |

V5-03/04 remain open for profile/index coverage. G2, UserSmoke, OEMBench and performance acceptance are not established. PR #71 candidate adds manifest v2 with sibling DAT hash verification and independent manual associations; it is not in main. V5-08 follows acceptance, reusing the existing static analyzer.

CIOPRG.LST / DAT read-only; HSES/FTP/native writer/deployment BLOCKED. Prior status preserved in [Git baseline](https://github.com/uzbatsu-beep/MLAD/blob/154b8cd7f94c9992f3aab1e17f37b4c593d80533/docs/project_status.en.md).

## Audit findings

Active ruleset requires frontend-build only, not ci-gate; no policy change authorized. 39 branches inventoried; no deletion. Local preflight NOT RUN; no fresh dependency vulnerability scan or hardware test.
