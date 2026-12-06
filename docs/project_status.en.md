<!-- machine-generated draft; editorial review required. -->
> **English** · [Русский](project_status.ru.md) · [English](project_status.en.md) · [Original / Оригинал](project_status.md)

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
