<!-- MLAD-I18N:EDITORIAL:AI-assisted English draft, technical editorial review still required -->
> **English** · [Русский](roadmap.ru.md) · [English](roadmap.en.md) · [Original / Оригинал](roadmap.md)
> **Translation review:** AI-assisted; compare with Russian source and OEM evidence.

# MLAD — Roadmap v5.0: Engineering Workbench

Approved by the owner on 26 November 2026: all 11 directions, strategy C (balanced), shared signal model, functional previews, specialized layouts, independent offline 1.0. This approves direction, not PR merge.

Verified 7 December 2026: main `0c7ed26627e183fdb9ae8ab0fb8a501290282837`, PR #70–#71 merged, [main CI PASS](https://github.com/uzbatsu-beep/MLAD/actions/runs/47540457325). PR #71 merged, candidate head `61bd62d6ddc3b06d689b1a44d0bbe523bdf8fdc5`, [CI PASS 5/5](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974); [Windows Preview](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974/artifacts/15860889182) available, manual acceptance NOT RUN. Latest published release is rc.10, which excludes these changes.

## 1. Product and boundaries

Independent offline environment for understanding, analyzing, diagnosing, comparing, modeling and maintaining Yaskawa Motoman Concurrent I/O. Audience: industrial automation, robotics, service, integration and education. DX100, DX200, YRC1000; retain Rust/Tauri/React/TypeScript. No expansion to generic PLC IDE, other brands, 3D simulation, mandatory server or cloud.

`CIOPRG.LST` and `IONAME.DAT` remain read-only. `HSES`/`FTP`, native writer and deployment remain `BLOCKED`; `UserSmoke=NOT RUN`, `OEMBench=NOT RUN` until independent evidence. JSON drafts are not controller programs. Public fixtures are synthetic or explicitly authorized; no private production files or hashes.

## 2. Milestones M0–M21

| ID | Milestone | Priority | Scope / acceptance target |
| --- | --- | --- | --- |
| M0 | Governance & Build | Continuous | CI, lockfiles, licenses; required ci-gate needs separate approval. |
| M1 | OEM Knowledge & Evidence | P0 | Private real fixtures, documentation, firmware, evidence per claim. |
| M2 | Filesystem & Project Reliability | Continuous | Immutable sources, backup/recovery; ACL, TOCTOU and multi-file atomicity open. |
| M3 | Engineering Workspace | P0 | IDE, panels, tabs, multi-rung Ladder, specialized layouts. |
| M4 | Controller Dialect Engine | P0 | DX100/DX200/YRC1000, lossless parser, per-profile coverage, explicit unknowns. |
| M5 | Navigation & Signal Index | P0 | Shared index, addresses, source spans, bidirectional navigation. |
| M6 | Static Analysis & Diagnostics | P0 | Typed operands, READ/WRITE/UNKNOWN, explainable rules. |
| M7 | Portable Sidecar v2 | P1 | Symbols, groups, comments and bookmarks, explicit rebinding on SHA change. |
| M8 | Unified Project Management | P1 | Projects, snapshots, relative paths, baselines and history, portability. |
| M9 | Windows User Acceptance | Continuous | Independent manual UserSmoke of each functional preview. |
| M10 | OEM Bench Verification | Parallel | Instruction, model, firmware, scenario and result; no unsupported generalization. |
| M11 | Read-only Online Monitoring | BLOCKED | Separate OEM/owner HSES/FTP authorization and protocol verification. |
| M12 | Native Writer & Compiler | BLOCKED | Applicable grammar, OEM round-trip, semantics and write permissions. |
| M13 | Robot Deployment | BLOCKED | Separate hardware and procedural authorization; M12 does not authorize deployment. |
| M14 | Signal Intelligence | P0 | Inspector, cross-reference, browser, groups, dictionary, multiple writers without false diagnoses. |
| M15 | Project Compare | P0 | Byte/text → structural → bounded semantic diff → impact/fleet; explicit ambiguity. |
| M16 | Logic Tracing | P0 | Forward/backward slicing, condition tree, cycles, Why TRUE/FALSE only in a defined model. |
| M17 | Virtual Laboratory | P1 | Tri-state, virtual memory, steps, time, TMR/CNT, registers and scenarios of supported subset. |
| M18 | Trace & Test | P1 | Watch table, traces, cursors, triggers, events, PASS/FAIL/INCONCLUSIVE. |
| M19 | Documentation Engine | P1 | Signal, Ladder, diagnostics, diff and test reports; CSV/HTML/PDF/SVG/JSON as appropriate. |
| M20 | Robot Fleet | P2 | Local plant–area–cell–robot–controller–project catalog, snapshots and knowledge. |
| M21 | Engineering AI | P2 | Optional local LLMs, explanations based on structures and OEM evidence, separate from deterministic outputs. |

M0–M13 retain history; M14–M21 expand functionality. Baseline implementation is partial, new functions planned; priority does not indicate readiness.

## 3. Balanced phases

| Phase | Milestones | Gate / target |
| --- | --- | --- |
| 00 | M0–M13 | Existing Offline Preview |
| 01 | M1/M4/M5/M6 | G1 Semantic Core |
| 02 | M3/M5/M14 | G2 Workspace Preview |
| 03 | M6/M14/M16 | G3 Diagnostics Preview |
| 04 | M7/M8/M15 | G4 Engineering Preview |
| 05 | M17 | Simulation Preview |
| 06 | M18 | Engineering Test Suite |
| 07 | M19/M20 | Offline Engineering Suite |
| 08 | M21 | AI-assisted Workbench |
| 09 | M11/M12/M13 | BLOCKED |

M0/M1/M2/M9/M10 in parallel. Release and OEM gates are independent. 1.0 does not depend on online engineering.

## 4. Specialized workspace layouts

| Workspace | Layout |
| --- | --- |
| Ladder Engineering | Tree, multi-rung canvas, inspector, source. |
| Signal Intelligence | Table, filters, inspector, cross-reference. |
| Diagnostics | Diagnostics, graph, condition tree, references. |
| Project Compare | Two snapshots, diff and change inspector. |
| Virtual Laboratory | Ladder, virtual I/O, scenarios, model controls. |
| Trace & Test | Watch, traces, events and test results. |
| Robot Fleet | Catalog, robot profile, snapshots. |
| Documentation | Report selection, preview, export. |

Shared project, snapshot and selection context. Switch without reopening sources or losing unsaved changes; separate size, visibility, tab and preset settings, restore defaults. Unimplemented modules explicitly unavailable. Layout is not a permission boundary.

| ID | Requirement |
| --- | --- |
| UI-01–03 | Light/dark themes, palettes, persisted settings. |
| UI-04–09 | Narrow navigation, left tree, right inspector, tabs, bottom diagnostics, resize/hide. |
| UI-10–12 | Virtualized multi-rung canvas, keyboard, RU/EN. |
| UI-13–18 | Saved layouts, split view, multiple projects, command palette, help, fullscreen. |
| UI-19–20 | Custom shortcuts, separate windows and monitors. |

TRUE green, FALSE red, UNKNOWN neutral, UNSUPPORTED amber; SELECTED independent accent, text/shape supplements color. Offline without defined scenario is UNKNOWN. All recognized rungs accessible on one canvas; TMR/CNT/GSTR/GOUT supported forms only; F2/double-click edits separate drafts.

## 5. Quality and evidence

Maturity L0 Planned, L1 Prototype, L2 Implemented, L3 Automated Tested, L4 User Accepted, L5 OEM Verified (applicable controller claims only). Independent evidence flags can combine: `Unknown`, `TypedCandidate`, `ManualDerived`, `RealFixtureObserved`, `SyntheticTested`, `OEMBenchVerified`. Real fixture observation does not prove execution.

Provisional targets: 10k/50k/100k physical lines; 100% classified lines including unknown and 100% preserved bytes; indexed search/navigation ≤150 ms; target 60 FPS. Measure baseline on representative PC first. Deterministic scenarios, no annotation loss on reopening.

## 6. Research and versions

R-01…R-11: real CIOPRG, IONAME, memory/firmware, OEM semantics, engineering IDEs, static analysis, diff, deterministic modeling, trace/test, HSES/FTP (research only), local LLMs. Convert findings into specs, fixtures and tasks.

Tentative versions: 0.5.x foundation; 0.6.x core/workspace; 0.7.x intelligence; 0.8.x compare/history; 0.9.x lab/test; 0.10.x documentation/fleet; 0.11.x AI; 1.0.0 stable offline. Separate consent for each release and merge.

[Implementation plan](implementation_plan.en.md) · [Architecture](architecture.en.md) · [Decisions](engineering_decisions.en.md) · [Verification gates](verification_gates.en.md).

## 7. Approved UI concept — 26 November 2026

The owner approved UI-stream strategy B (parallel design), a hybrid of modern IDE and industrial engineering interface, configurable density, all eight layouts in section 4, color themes and accent palettes. Overall product strategy C (D10) is unchanged. See D16–D20 in the decision register.

### 7.1. Shell and workspace layouts

Menu Bar: File, Edit, View, Analyze, Tools, Help. A narrow vertical Activity Bar switches specialized layouts. Project Explorer on the left, central Editor Area with Editor Tabs, Inspector on the right, Bottom Panel for diagnostics, Cross Reference, Watch Table and log, Status Bar below. Panels resize, hide and restore; maximize the work area. Switching layouts retains the open project, snapshot, selection and unsaved drafts. All eight layouts in section 4 are required as their modules become available; a ninth capability, Custom Workspace, saves a named user preset. Unimplemented functions are explicitly unavailable, with no fabricated results.

### 7.2. Design system

| Token / preference | Approved direction |
| --- | --- |
| Theme | Dark / Light; shared semantic tokens for background, surface, borders, text, selection and focus. |
| Dark reference | #151e28, #1c2632, #263341, #3b4959, #e3eaf2 |
| Light reference | #ffffff, #eef2f6, #e1e7ee, #c1cbd7, #253344 |
| Engineering Blue | #5794dc |
| Industrial Teal | #27a99a |
| Nordic Slate | #738ca5 |
| Graphite Purple | #8d80ce |
| Industrial Amber | #c48a4c |
| Muted Rose | #b16e93 |
| Density | Compact / Standard / Comfortable; user selection and persistence. |
| TRUE / FALSE / UNKNOWN / UNSUPPORTED | #27965e / #d35454 / #87929e / #d8a247 — meaning independent of accent; text and shape reinforce color. |

Color values are approved visual references, not proof of contrast for every pairing; shades may be adjusted for legibility while preserving meaning. SELECTED is a separate outline/accent, not a signal state. Theme, accent, density, language and layout preferences persist locally apart from project data; restoring defaults does not modify source or drafts.

### 7.3. Additional UI capabilities

| ID | Capability | Plan |
| --- | --- | --- |
| UI-21 | Custom Workspace | Named user presets building on UI-13; V5-06. |
| UI-22 | Navigation History | Back/forward through snapshot context; V5-06, expansion V5-07/08/09. |
| UI-23 | Zen Mode | Focus on work area, restore prior layout; V5-06 (extends UI-18). |
| UI-24 | Minimap | Navigation in large programs, not a second full render; after V5-07, P1. |
| UI-25 | Pin Inspector | Pin a signal card with explicit snapshot identity; V5-08. |
| UI-26 | UI Density | Compact / Standard / Comfortable; V5-05. |
| UI-16 | Command Palette | Available-command registry and contextual search; foundation V5-06, expand with modules, P1. |

All other UI-01–20 and M0–M21 requirements are retained. Keyboard bindings, exact sizes, font and specific components are implementation decisions to validate on Windows. UI development does not enable online features.

### 7.4. Ladder Engineering refinement from Windows Preview — 29 November 2026

The owner emphasized UX-002 and UX-003, approved Synchronized Scroll and sequential rendering of all instruction categories. UX-002 and UX-003 are mandatory P0 for G2; these are future UI requirements, not implemented functionality.

| ID | Requirement | Stage |
| --- | --- | --- |
| UX-002 | Continuous Network Workspace: all recognized rungs in one vertically scrollable area, multiple visible Networks, no first-200 availability limit; virtualization, selection, navigation, collapse and zoom. | V5-07 |
| UX-003 | Synchronized Split Editor: Ladder left, source text right; standard Synchronized Scroll, bidirectional navigation and synchronization by SourceSpan, not pixels. | V5-06 / V5-07 |
| UX-002/003 | Sequential representation of logic rungs, timers, counters, arithmetic and group instructions, unknown constructs in source order. | V5-03 / V5-04 / V5-07 |

Split: adjustable width ratio (60/40 is the proposed initial preset), hide panels, Ladder Only and Source Only; independent scrolling is an optional mode. Synchronized Scroll is the prioritized approved workflow. Synchronization retains position with variable Network height, avoids cyclic events, and does not associate unknown lines with an invented rung. Unrecognized instructions display as source text or explicitly marked blocks, without guessing semantics. Supported forms and evidence depend on the controller profile. Original read-only.

Other screen 1 audit findings (UX-001, UX-004–UX-011) are backlog for further refinement. Stage mapping and criteria: [Implementation plan](implementation_plan.en.md).

### 7.5. UI refinement from screens 02–09 — 29 November 2026

The owner approved UX-012–UX-018: Source Code Editor (continuous read-only text, highlighting, folding, search, bookmarks, diagnostics, independent zoom); Ladder Layout Engine v2 (compact grid, branches without changing logic); Unified Instruction Workspace and instruction graphics standard (D23); Signal Search & Cross Reference; Engineering Diagnostics Classification; shared selection context. Monaco Editor and CodeMirror 6 are research candidates, no library selected. Minimap remains a separate substage after the main Viewer.

UX-019 — approved revised direction: preserve existing JSON editors and reusable implementation, defer standalone editor development and substantial redesign until M17 Virtual Laboratory. The approved interface concept is an experiment based on selected source logic inside the shared Workbench, with original and experimental models clearly distinguished and local test values; no native source modification. UX-020 Instruction Toolbox, UX-021 Contextual Properties Inspector (editing), UX-022 Virtual Signal Watch are deferred for separate design approval at M17, not G2 prerequisites. Existing V5-08 Signal Inspector and read-only analysis are unaffected. Maintain existing editors and fix regressions; do not merge or delete JSON formats without separate approval. See D27 and [Implementation plan](implementation_plan.en.md).

### 7.6. Annotation refinement and JSON v1 retirement — 29 November 2026

The owner approved revised UX-023: remove the obsolete JSON v1 editor from the application completely, without a compatibility menu; remove its dedicated frontend components and load/save IPC commands. D28 is an explicit exception to D27 for JSON v1 only; Graph/Advanced, sidecar and portable projects remain. Do not automatically delete or modify user files in the old format.

UX-024 Inline Signal Annotations (P0, V5-07): comment above Ladder element, address below, Network comment in header; wrap long text without overlap, full text accessible, configurable visibility and synchronized diagram zoom.

UX-025 Inline Comment Editing (P0, V5-07): double-click element/comment opens field at click location, Enter applies local change, Esc cancels; retain focus, zoom and position. Inspector is an alternative. Portable sidecar is saved by a separate command; native source unchanged.

UX-026 Signal Label Management (P1, V5-04/07/08): separate address, confirmed or explicitly manually bound IONAME name and local comment; configurable visibility. Do not infer address from IONAME row order.

UX-017 refinement: syntax classes and semantic analysis limitations must be separate metrics. The unsupported_segments count is not the count of unknown instructions. See D28–D29 and [Implementation plan](implementation_plan.en.md).

### 7.7. Unified signal and register dictionary — 30 November 2026

The owner approved UX-027 Unified Signal & Register Browser and UX-028 Automatic Name Resolution (P0, V5-03/04/08). The shared model includes memory area, canonical address, OEM name, local comment, source position, references and mapping evidence. A name is not a unique key. Automatic resolution uses only a controller profile rule with explicit evidence; unknown rules leave positions unbound. Explicit manual binding remains supplementary and does not overwrite local comments.

On one real YRC1000, IONAME import was confirmed: 8192 positions, 199 nonempty names; two search checks passed, including the same name in IN and OUT. IOMNAME structure confirmed with /IOMMAME and //NAME headers and 1000 positions. Pendant comparison M000–M014 and M150–M164: 30/30 matches including empty positions. This is partial format confirmation on one controller, not full OEM verification of the family. Rule for the observed format: physical line 3 corresponds to M000, preserve empty lines. IONAME-to-CIO address mapping and EXIONAME still require verification.

UX-029 (IOMNAME), UX-030 (EXIONAME), UX-031 (file discovery), UX-032 (empty-name filtering and virtualization) remain separate proposals for implementation approval. See D30–D31 and [Implementation plan](implementation_plan.en.md).

Additional observation 30 November 2026: EXIONAME.DAT received from the YRC1000 sample set under study. ASCII/CRLF, 10268 bytes, 2051 physical lines; /EXIONAME, //EXIN (line 2), //EXOUT (line 1027), each with 1024 four-field data lines, 4096 positions per section, all 8192 names empty. CIOPRG before END contains textual occurrences of individual addresses in external areas: EXIN — 23 unique addresses / 31 occurrences; EXOUT — 21 / 21. This is a lexical sample using profile ranges, not execution, physical wiring or group-access analysis. Empty name does not imply absent signal or references. EXIONAME format observed in a real file; positional address mapping unconfirmed because no named positions exist. UX-030 remains proposed, as do UX-029/031/032. Do not publish originals or production data.

### 7.8. Accelerated Engineering UI stream — 30 November 2026

UI-D01–UI-D08 approved by the owner. D32 refines D16: implementation of V5-05 and V5-06 starts independently of V5-03/04, which proceed in parallel. V5-07 depends on ready core and shell contracts, V5-08 on Signal Index. Product strategy C and OFFLINE/read-only restrictions unchanged. Engineering Excellence proceeds in parallel; actual critical defects block the affected stage, license audit required before stable distribution.

UX-001, UX-004–UX-011 and UX-029–UX-033 approved. UX-033 — filter by source references, not proof of execution. UX-029/030 — parse IOMNAME/EXIONAME formats, without unconfirmed automatic mapping. UX-031 — discover companion files with explicit project composition confirmation. UX-032 — fully virtualized table with empty-name filter. D30/D31 remain.

Intermediate Windows Previews after UI Foundation, Workspace Shell, Continuous Ladder, Synchronized Engineering and Signal Intelligence; G2 remains comprehensive acceptance. Prefer complete functional packages over many small PRs. Panel density is not Ladder zoom; proposed initial Compact, density in appearance settings, zoom buttons retained. Not a completed Ladder Viewer. See [Implementation plan](implementation_plan.en.md).

### 7.9. Engineering Workspace and first continuous Ladder Preview (30 November 2026)

The owner finalized Compact default, density only in appearance settings, independent Ladder zoom and grouping related work. V5-05 accepted into main. V5-06 combines shell and first V5-07 increment: compact file area, Activity Bar, Explorer/Inspector panels, bottom search/diagnostics panel, resizing, persisted visibility, Zen and continuous rendering of available Semantic Preview rungs. This is an intermediate functional package, not completed V5-07 or G2. Full index, removing backend limits, true virtualization, Synchronized Split Editor, unified blocks and inline annotations remain mandatory. See [Implementation plan](implementation_plan.en.md).

### 7.10. V5-07 — Core Integration & Synchronized Workspace (30 November 2026)

After V5-06 acceptance, main Ladder Viewer v3 work begins: separate full snapshot projection, continuous virtualized Ladder/Source, Ladder, Source and shared-scroll modes, compact Boolean rung geometry, supported blocks and explicit unverified instructions, local contact/coil annotations. Do not wait for independent infrastructure research. V5-03/04 remain required for extended profiles, index and OEM names; do not hide unverified semantics. G2 and UserSmoke not passed. See [Implementation plan](implementation_plan.en.md).

### 7.11. V5-07.A — stabilization and navigation (2 December 2026)

Continue functional Viewer v3 refinement after PR #64 merge. V5-07.A: exact R/L jump, operand and OUT search, previous/next occurrences, navigation history, PART 1/2 search scope, adjustable split, graph folding with source retained, display text copy and Windows Preview identification. Verified OEM materials inform later functional packages without publishing originals. Full Windows acceptance, performance measurements, section grouping and V5-07.B/C remain open. See [Implementation plan](implementation_plan.en.md).

### V5-07.B.1 — Unified Ladder Network Rendering (2 December 2026)

Owner approved one functional PR with no new dependencies. Typed terminal graphics reuse LadderCircuit and layoutCircuit: STR/STR-NOT, AND/OR and negation, AND-STR/OR-STR following the current semantic analyzer stack model. SVG function block instead of OUT, named operands, neutral state, annotations and source navigation. Source-ordered N index, legacy R retains OUT numbering, L is physical line. Only contiguous unclaimed balanced prefixes (up to 63 instructions); ambiguous cases retain card/source, no fabricated EN, reused condition or fake OUT. Existing TMR/CNT/GSTR/GOUT graphics retained. Complete OEM semantics, multi-terminal topology, Cross Reference and Windows UserSmoke remain open; native read-only, HSES/FTP/native writer/deployment BLOCKED. Acceptance: MOV/SUB/SHL, serial NO/NC, nested AND-STR/OR-STR, PART/END, unknown lines, N/R/L, split/zoom, annotations and legacy OUT/advanced.

## Verified delivery checkpoint — 2026-12-07

Verified 7 December 2026: main `0c7ed26627e183fdb9ae8ab0fb8a501290282837`, PR #70–#71 merged, [main CI PASS](https://github.com/uzbatsu-beep/MLAD/actions/runs/47540457325). PR #71 merged, candidate head `61bd62d6ddc3b06d689b1a44d0bbe523bdf8fdc5`, [CI PASS 5/5](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974); [Windows Preview](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974/artifacts/15860889182) available, manual acceptance NOT RUN. Latest published release is rc.10, which excludes these changes.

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
| V5-07.C | #71 | Portable DAT / manual bindings | merged, CI PASS |
| V5-08 | — | Signal Inspector & Cross Reference | Not started |

V5-07.C acceptance remains open; V5-08 follows acceptance. Existing requirements remain unchanged.
