<!-- Generated en companion; machine-generated draft; editorial review required. -->
> **English** · [Русский](implementation_plan.ru.md) · [English](implementation_plan.en.md) · [Original / Оригинал](implementation_plan.md)
> **Translation review:** AI-assisted; compare with Russian source and OEM evidence.

# MLAD — implementation plan v5

Strategy C approved 26 November 2026. Stable IDs V5-01…15; indicative PR numbers, not reserved. Historical v4: [baseline](https://github.com/uzbatsu-beep/MLAD/blob/e291d414f2440e2e407c1e0fdadc248de3d9dc80/docs/implementation_plan.md).

`CIOPRG.LST` and `IONAME.DAT` remain read-only. `HSES`/`FTP`, native writer and deployment remain `BLOCKED`; `UserSmoke=NOT RUN`, `OEMBench=NOT RUN` until independent evidence. JSON drafts are not controller programs. Public fixtures are synthetic or explicitly authorized; no private production files or hashes.

## 1. Backlog

| ID | PR | Task | Deliverable |
| --- | --- | --- | --- |
| V5-01 | #50 | Roadmap v5 & Architecture Decisions | Approved plan, ADRs, docs; no runtime. |
| V5-02 | #51 | Semantic Core v2 | Inventory, AST/IR, source spans, contracts, no duplicate parser. |
| V5-03 | TBD | Controller Profiles v2 | Dialects, firmware, address spaces, evidence. |
| V5-04 | TBD | Signal Index | Address keys, READ/WRITE/UNKNOWN, source references, snapshot identity. |
| V5-05 | #62 | UI Foundation | Design tokens, themes, palettes and persisted settings. |
| V5-06 | #63 | Engineering Workspace | IDE shell, layout registry, panels, tabs, layout switching and persistence. |
| V5-07 | #64–69 | Ladder Viewer v3 | Virtualized multi-rung canvas, zoom, blocks, UNKNOWN, navigation. |
| V5-08 | TBD | Signal Inspector | Shared-index inspector, G2 Windows preview subject to separate approval. |
| V5-09 | TBD | Cross Reference v2 | Role filters and bidirectional navigation. |
| V5-10 | TBD | Dependency Graph | Potential dependencies with provenance and unknown barriers. |
| V5-11 | TBD | Diagnostics Engine | Extensible rules, severity, explainable results. |
| V5-12 | TBD | Logic Tracing | Forward/backward, cycles, unknowns, explanations, G3. |
| V5-13 | TBD | Project Compare v1 | Byte/text and structural diff, ambiguous matches. |
| V5-14 | TBD | Project Snapshots | History, baselines, integrity, portability. |
| V5-15 | TBD | Engineering Preview | Integration tests, G4, conditional Windows preview and UserSmoke. |

## 2. Acceptance gates

| Gate | Acceptance |
| --- | --- |
| G1 | Existing functions retained; shared source-linked core/profile/index, no second parser. |
| G2 | Working Windows UI, restored themes/layouts, multi-rung navigation, inspector and unknown; independent smoke. |
| G3 | Cross-reference and trace show source links, potential dependencies, unknown barriers, tests for cycles and multiple writers. |
| G4 | Compare/snapshots do not mutate sources; integration tests and manual acceptance of separately approved preview. |


## 3. Workspace contract

V5-05 introduces design system, V5-06 typed layout registry and shared project session. UI preferences separate from project data. V5-07/08 provide working Ladder/Inspector. Other layouts appear with real modules. Test switching/restart/reset, unsaved draft, focus, absent module, stale snapshot, invalid settings. UI does not change permissions.

## 4. Later phases

After G4 refine PRs using feedback: M17 tri-state → memory/step → time/TMR/CNT → registers → scenarios; M18 watch/trace/events/test with INCONCLUSIVE; M19 reports; M20 local fleet; M21 optional AI. Research and parser work in parallel. This does not authorize online features.

## 5. Definition of Done

Every PR: scope, positive/negative tests, regression, source preservation, explicit unknown, applicable CI on final SHA, RU/EN docs, limitations, separate merge consent. Existing docs-only CI; skipped runtime is not PASS. GUI smoke and OEM bench independent. Release, Ruleset and controller access require separate decisions.

[Roadmap](roadmap.en.md) · [Architecture](architecture.en.md) · [Verification gates](verification_gates.en.md).

## 6. UI delivery plan (approved concept 26 November 2026)

UI strategy B: design in parallel, implement in existing sequence. PR #50 and #51 merged; UI documentation refinement is PR #52. Subsequent PR numbers in the backlog are adjusted and remain indicative; stable V5 IDs and dependencies are unchanged.

| Stage | UI deliverable | Acceptance |
| --- | --- | --- |
| V5-03 | Selected family/firmware context, profile and verified support boundaries. | No silent fallback; profile change invalidates derived data, explicit unknown. |
| V5-04 | Shared signal keys, search/filters and source navigation; minimal integration into existing UI. | READ/WRITE/UNKNOWN; exact links, distinguish bit/byte/word/register, reject stale snapshot. |
| G1 | Semantic Core / Controller Profiles / Signal Index. | Retain features and original bytes, consistent contracts. |
| V5-05 | UI Foundation: CSS tokens, Dark/Light, six accents, Compact/Standard/Comfortable, preferences and reset. | Persistence after restart; handle invalid/old settings; contrast, focus, independent logical colors. |
| V5-06 | Engineering Workspace: shell, Activity Bar, Explorer, tabs, Inspector host, Bottom Panel, Status Bar, layout registry, resize/hide, Custom Workspace, Zen Mode; Navigation History and command registry. | Switch without losing session/draft, persist presets, reset, keyboard, missing modules do not simulate functionality. |
| V5-07 | Ladder Viewer v3: all recognized rungs, virtualization, zoom, navigation, supported blocks, UNKNOWN; Minimap as separate substage after core Viewer. | Measure open, navigation and scrolling on 10k/50k/100k lines, no truncation of accessible rungs; explicit unavailable semantics. |
| V5-08 | Signal Inspector: card, Pin Inspector, source and role navigation. | Signal and snapshot binding, pin does not substitute another project's data, clear empty states. |
| G2 | Windows Engineering Workspace Preview. | Separately approved Preview, manual UserSmoke; themes, layouts, Ladder, card, focus, persistence/restart. |
| V5-09…15 | Cross Reference, Diagnostics, Logic Tracing, Compare, snapshots; expand Command Palette and Navigation History. | Real functionality in matching layouts; G3/G4. |
| After G4 | Virtual Laboratory, Trace & Test, Documentation, Robot Fleet and AI within Roadmap. | Layouts receive real modules as available, no fabricated telemetry. |

### 6.1. Proposed UI QA criteria

- Check 1280×800, 1920×1080, Windows scaling 100/125/150%; these are not claimed tested.
- Check keyboard, visible focus, accessible names, meaning independent of color, text and element contrast.
- Check restart, theme/accent/density switching, corrupt preferences, layout restore, unsaved draft, source snapshot update.
- Proposed bindings: Ctrl+P — navigate, Ctrl+Shift+P — Command Palette, Ctrl+F / Ctrl+Shift+F — search, F12 / Shift+F12 — write/references (choose among multiple writers), Alt+Left / Alt+Right — history, Ctrl+Tab — tabs, Ctrl+B / Ctrl+J — panels, F2 — permitted draft only, F11 — fullscreen. Check WebView2/Windows conflicts before finalizing.
- Automated model, IPC and UI tests; separate visual Windows protocol with real user workflows. Performance measured on synthetic and authorized private data, not a claim of achieved FPS/latency.

This is a delivery plan, not a claim of implementation. New dependencies, exact persistence settings and substages are justified in their respective PRs. All merges and releases require separate consent; native write/online remain blocked.

### 6.2. Windows Preview UI audit — screen 1 (29 November 2026)

| ID | Target behavior | Stage | Priority / status |
| --- | --- | --- | --- |
| UX-001 | Compact Header: context and controller above; collapsible paths; technical details in status/card. | V5-05 / V5-06 | P0, approved |
| UX-002 | Continuous Network Workspace: all rungs and multiple visible Networks, vertical scrolling, virtualization, zoom, collapse, navigation. | V5-07 | P0, approved |
| UX-003 | Synchronized Split Editor: Ladder + Source, Synchronized Scroll by SourceSpan, bidirectional navigation; adjustable width. | V5-06 / V5-07 | P0, approved |
| UX-004 | Contextual Inspector with tabs. | V5-06 / V5-08 | P0, approved |
| UX-005 | Resize/hide Project Explorer. | V5-06 | P0, approved |
| UX-006 | Independent diagram and text zoom. | V5-05 / V5-07 | P1, approved |
| UX-007 | Long warnings in Diagnostics, compact status. | V5-05 / V5-06 / V5-11 | P1, approved |
| UX-008 | Source links to each unknown segment. | V5-03 / V5-04 / V5-07 / V5-11 | P0, approved |
| UX-009 | Shared surfaces, borders and Design Tokens. | V5-05 | P1, approved |
| UX-010 | Contextual search and diagnostics in Inspector/Bottom Panel. | V5-06 / V5-08 / V5-09 / V5-11 | P0, approved |
| UX-011 | Ladder / Split / Source / Zen Mode. | V5-06 / V5-07 | P0, approved |

UX-002/003 and sequential instruction representation are owner-approved; do not treat other details as separately approved. V5-03 — profiles and instruction forms, V5-04 — source ranges and index; V5-05 — design and readability; V5-06 — shell/split; V5-07 — full virtualized view; V5-08 — card and source links. G2 depends on mandatory UX-002/003.

| ID | G2 acceptance — mandatory scenarios |
| --- | --- |
| LAD-01 | Multiple Networks simultaneously; continuous scrolling and navigation to the last rung in a document with over 200 rungs; do not hide limited or unrecognized segments. |
| LAD-02 | Retain selection and position during zoom, collapse, resize and variable-height row virtualization. |
| LAD-03 | Ladder and Source scroll together by shared SourceSpan; selecting a rung highlights source range, selecting a linked line navigates to the rung; no scroll loop. |
| LAD-04 | Lines outside recognized rungs, unsupported and post-END remain accessible in source with explicit absence of graphical mapping; do not invent a Network. |
| LAD-05 | Logic rungs, TMR/CNT, arithmetic and group instructions appear in source order: verified forms graphically, others as explicitly marked blocks/text; no invented scan semantics. |
| LAD-06 | On 10k/50k/100k lines measure opening, indexed navigation, scrolling and memory; verify reachability of all available rungs and preservation of original bytes. |
| LAD-07 | Windows UserSmoke on an authorized real file: readability of multiple Networks, synchronized scrolling, navigation, branches, blocks and unknown; not a substitute for OEM verification. |

Future functional PR numbers after infrastructure PR #53–#58 are unassigned; use stable V5 IDs. Do not claim future acceptance results already obtained. Do not publish production screenshots or source files without permission.

### 6.3. Windows Preview UI audit — screens 02–09 (29 November 2026)

| ID | Approved target behavior | Stage | Status |
| --- | --- | --- | --- |
| UX-012 | Source Code Editor: continuous virtualized text, physical line numbers, highlighting, folding, search, bookmarks, diagnostics, SourceSpan selection, independent zoom. | V5-06 / V5-07; Minimap separate substage | P0, approved |
| UX-013 | Ladder Layout Engine v2: grid, compact branches, outputs near right rail, variable height, horizontal scrolling; no logic changes without proven equivalence. | V5-07 | P0, approved |
| UX-014 | Unified Instruction Workspace: rungs and blocks in source order, type filter without changing full view order. | V5-03 / V5-07 | P0, approved |
| UX-015 | Instruction graphics standard: contacts, coils, timers, counters, arithmetic, bitwise, group operations, comparisons; explicitly mark unverified forms. | V5-03 / V5-07 | P0, approved |
| UX-016 | Unified Signal Search & Cross Reference: bottom references panel, exact addresses and static roles, Source/Ladder navigation. | V5-04 / V5-06 / V5-09 | P0, approved |
| UX-017 | Engineering Diagnostics Classification: distinct Syntax, Controller Profile, Semantic Analysis, Static Access, Simulation, OEM Evidence levels; engineering explanation and original diagnostic code. | V5-03 / V5-06 / V5-11 | P0, approved |
| UX-018 | Shared snapshot, SourceSpan, Network, signal and instruction selection identity; explicit absence of graphical mapping. | V5-04 / V5-06 / V5-07 / V5-11 | P0, approved |
| UX-019 | Virtual Laboratory: source-linked experimental model inside Workbench; preserve existing editor implementation, defer substantial redesign. | M17 | APPROVED DIRECTION / DEFERRED |
| UX-020 | Instruction Toolbox for experimental editing. | M17 | DEFERRED / REVIEW |
| UX-021 | Contextual Properties Inspector for experimental editing; read-only Signal Inspector unaffected. | M17 | DEFERRED / REVIEW |
| UX-022 | Virtual Signal Watch for local model. | M17 | DEFERRED / REVIEW |

| ID | Proposed implementation acceptance criteria |
| --- | --- |
| SRC-01 | Scroll full source without manual paging; folding does not change physical lines, selection and search reach hidden ranges. |
| LAD-08 | Nested branches without crossings, clipping or logic changes; supported blocks and unknown in source order. |
| NAV-01 | Search navigation updates shared Source/Ladder/Explorer/Inspector context; outside a rung — explicit lack of mapping, not stale selected rung. |
| DIA-01 | Recognized syntax with unknown semantics is not marked as a source program error; evidence levels remain distinct. |
| REF-01 | READ/WRITE/UNKNOWN linked to snapshot and source ranges; full search and static references do not establish scan cycle operations. |

Schedule and specific libraries refined in functional PRs; investigate Monaco Editor and CodeMirror 6 without preselection. Full Cross Reference and Diagnostics develop in V5-09/V5-11, not additional already approved G2 blockers. D21–D23 priorities and LAD-01–07 retained. UX-019 direction approved (D27); UX-020–UX-022 deferred to M17 discussion. Maintain existing JSON editors, fix regressions, no independent feature expansion or format consolidation before M17; ordinary V5-08 Signal Inspector remains in scope. Experimental models, source linkage, comparison, instruction toolbox and virtual watch details require M17 design and acceptance. No M17 UI requirements added to G2. Source files read-only; OEM verification separate.

### 6.4. Windows Preview UI audit — annotations and compatibility (29 November 2026)

| ID | Target behavior | Stage | Status |
| --- | --- | --- | --- |
| UX-023 | Completely remove JSON v1 editor from application: screen, menu, dedicated frontend modules and load/save IPC; do not delete user files. Preserve internal tested parser/validator helpers until separate audit. | Engineering Excellence, before V5-06 | P1, approved |
| UX-024 | Inline Signal Annotations: comments directly above elements, addresses below, Network comment in header, wrapping, visibility and zoom. | V5-07 | P0, approved |
| UX-025 | Inline Comment Editing: double-click at element, Enter apply, Esc cancel; retain position and zoom, Inspector alternative. | V5-07 | P0, approved |
| UX-026 | Signal Label Management: separate address, explicitly bound IONAME name and local comment; display modes. | V5-04 / V5-07 / V5-08 | P1, approved |

| ID | Acceptance criterion |
| --- | --- |
| LEG-01 | No JSON v1 menu, standalone editor or its IPC; existing Graph/Advanced, native, IONAME, sidecar and portable project available; read-only boundaries unchanged. |
| ANN-01 | One signal comment displayed above all occurrences of corresponding address in snapshot context; long comments do not overlap symbols or branches. |
| ANN-02 | Local editing at element; Enter/Esc, keyboard focus, retain position during zoom and scrolling. Separate sidecar save and reopen verification; native bytes unchanged. |
| ANN-03 | Address, local comment and IONAME name stored separately; lack of confirmed binding not hidden, visibility configurable. |

Windows UserSmoke observation: owner confirmed filters Unsupported=0, Malformed=0, Opaque=0 on one real file. Screen shows 215 typed forms and 232 semantic unsupported_segments. TypedCandidate increments semantic barrier counter; its value is not a count of syntactically unknown lines. Full breakdown, coverage of other files and OEM semantics are unverified. UX-017 requires separate presentation of these metrics. IONAME UserSmoke not yet performed. Do not publish screenshots, paths or production files.

### 6.5. Windows Preview UI audit — signal and register names (30 November 2026)

| ID | Target behavior | Stage | Status |
| --- | --- | --- | --- |
| UX-027 | Unified Signal & Register Browser: shared dictionary, memory area, canonical address, OEM name, local comment, source, evidence, references and search. | V5-04 / V5-08 | P0, approved |
| UX-028 | Automatic Name Resolution: resolution by confirmed profile rules, explicit unbound position state, manual binding for exceptions. | V5-03 / V5-04 | P0, approved |
| UX-029 | IOMNAME.DAT support. | V5-04 | P0, approved |
| UX-030 | EXIONAME.DAT support. | V5-04 | P0, approved |
| UX-031 | Discover companion project files. | V5-06 | P1, approved |
| UX-032 | Filter empty names and virtualize tables. | V5-04 / V5-05 | P1, approved |

| ID | Proposed acceptance criterion |
| --- | --- |
| NAM-01 | Preserve physical positions, empty values, source and snapshot identity; display total positions separately from nonempty names. |
| NAM-02 | Identical names in different areas do not merge records; ambiguity and unconfirmed mapping remain visible. |
| NAM-03 | Resolution rule depends on profile and evidence; boundary, empty position and incompatible format tests; do not guess General/External relationships. |
| NAM-04 | OEM name and local comment are independent; manual binding does not destroy original name or comment. |
| NAM-05 | Dictionary navigation uses shared Signal Index and source spans; import does not modify original files. |

Observations 30 November 2026: one YRC1000 IONAME imported (8192 positions, 199 nonempty names, ASCII/CRLF); two name searches returned expected 1 and 2 matches, second in IN and OUT at the same position. IO-01–04 PASS within this file and shown scenarios; non-ASCII encodings not tested. IOMNAME: 1000 positions, 142 nonempty, ASCII/CRLF, /IOMMAME and //NAME headers. Pendant comparison M000–M014 and M150–M164: 30 of 30 matches, 20 nonempty and 10 empty. Register positional mapping observed on a real controller for this sample. Not verification of all 1000 addresses, other software versions or scan semantics. Pendant register values were not imported from the names file. IONAME/EXIONAME address mapping, manual binding, Ladder display, comment independence (known limitation), reopen and byte preservation after operations remain open. Do not publish source files, screenshots, signal names, register values or user paths. Earlier observations of unperformed IONAME UserSmoke are historical.

Additional observation 30 November 2026: EXIONAME.DAT received from the YRC1000 sample set under study. ASCII/CRLF, 10268 bytes, 2051 physical lines; /EXIONAME, //EXIN (line 2), //EXOUT (line 1027), each with 1024 four-field data lines, 4096 positions per section, all 8192 names empty. CIOPRG before END contains textual occurrences of individual addresses in external areas: EXIN — 23 unique addresses / 31 occurrences; EXOUT — 21 / 21. This is a lexical sample using profile ranges, not execution, physical wiring or group-access analysis. Empty name does not imply absent signal or references. EXIONAME format observed in a real file; positional address mapping unconfirmed because no named positions exist. UX-030 remains proposed, as do UX-029/031/032. Do not publish originals or production data.

### 6.6. Accelerated Engineering UI plan (30 November 2026)

| ID | Approved decision | Implementation |
| --- | --- | --- |
| UI-D01 | Start with UI Foundation | V5-05 |
| UI-D02 | Parallel Core and UI | V5-03/04 and V5-05/06 |
| UI-D03 | Consolidated Workbench concept | V5-05–08 |
| UI-D04 | Intermediate functional Windows Previews | After significant packages, G2 separate |
| UI-D05 | UX-001, UX-004–UX-011 approved | V5-05/06/07/08/09/11 |
| UI-D06 | UX-029–UX-033 approved | V5-03/04/05/06/08 |
| UI-D07 | Engineering Excellence in parallel | ENG-03.C/D/E, ENG-02.B |
| UI-D08 | OFFLINE/read-only | Boundaries unchanged |

V5-05: shared CSS tokens, themes, six accents, three densities, local settings and reset, existing screens use shared colors. Proposed Compact default; HTML control and panel density independent of diagram zoom. Use existing vector library, no new dependencies. Intermediate bridge for existing inline styles; full component set and layout registry evolve in V5-06. No standalone draft expansion. Renaming semantic limitations counter does not change analyzer.

| ID | V5-05 acceptance criterion |
| --- | --- |
| UIF-01 | Themes and accents work across existing Native/Graph/Advanced, readable SVG; logic and selection colors distinct. |
| UIF-02 | Settings survive restart, reset restores defaults; corrupt or unavailable settings do not block startup. |
| UIF-03 | Density changes HTML controls, not Ladder zoom; existing zoom and mounted editor state preserved. |
| UIF-04 | Verify focus, contrast and clipping at Windows DPI 100/125/150%; real EXE testing separate from static tests. |
| UIF-05 | Full CI and unsigned Windows Preview; manual UserSmoke recorded. |

UX-033 — filter by presence of CIOPRG references, V5-04/08, P1, approved. Include unnamed addresses with references; absence of references in snapshot does not imply absence of physical signal. For UX-029–032 mapping rules and evidence limits D31 remain.

Do not reserve subsequent PR numbers. Priority is completed Ladder Viewer v3; group related work, do not weaken mandatory LAD-01–07 criteria. UI Foundation Preview is not G2.

### 6.7. Engineering Workspace + Continuous Ladder Preview (30 November 2026)

V5-06 and first visible V5-07 increment combined in one functional PR. Existing editors remain mounted; file selection and project saving retain IPC. After program opening the file area collapses, accessible by button. Panel visibility/dimensions persist separately from project; Zen temporarily hides side and bottom panels. Bottom panel contains existing search and diagnostics list. Explorer navigation positions corresponding card. All returned preview rungs appear in source order, rendering errors and AST limits visible. CSS content-visibility is rendering optimization, not full virtualization. Backend 200 rungs / 4096 nodes unchanged.

| ID | Package acceptance criterion |
| --- | --- |
| WS-01 | Open CIOPRG, IONAME and portable project, collapse/expand files, save annotations; original bytes unchanged. |
| WS-02 | Activity Bar, switch editors without losing local state, hide/resize panels by mouse and keyboard, reset and restore after restart. |
| WS-03 | Multiple preview rungs visible, scroll to last available, Explorer jump, zoom and selection, complex branch. |
| WS-04 | Search and diagnostics in Bottom Panel, physical-line navigation, comments through existing Inspector even after hiding. |
| WS-05 | Explicit preview limits, unavailable diagrams for incomplete AST, no new write permissions; full CI and Windows UserSmoke. |

Remaining V5-06 scope: advanced saved named layouts, full shared selection context, Command Palette, Navigation History, Pin Inspector. V5-07: full rung/source index, variable-height virtualization, bidirectional synchronized split, functional/typed/unknown instructions and annotations. LAD-01–07 not weakened. WS-03 is not full LAD-01 acceptance.

### 6.8. V5-07 — main functional package (30 November 2026)

| ID | Implementation and boundary |
| --- | --- |
| LAD-01 | Continuous virtual workspace of all physical lines; all rungs produced by current analyzer. |
| LAD-02 | Separate SHA-bound IPC without old 200-rung/4096-node preview limits; resource caps 16 MiB, 200000 lines, 100000 Boolean nodes and complex graph guards remain. |
| LAD-03 | Variable height, ResizeObserver measurement, prefix sums, bounded DOM and physical-line navigation. |
| LAD-04 | Ladder + Source on shared row groups with one vertical scroll, independent text and diagram zoom; continuous source-only and existing detail view remain available. |
| LAD-05 | Boolean graphs, recognized narrow TMR/CNT/GSTR/GOUT patterns, typed operand cards and raw source fallback. Do not invent wires, roles, state or execution. |
| LAD-06 | Compact spacing, preserve AND/OR tree, additional label height; deeper expressions within renderer cap. |
| LAD-07 | Comments above NO/NC/OUT, double-click/F2, Enter apply, Esc/blur cancel, shared address key; full text in tooltip. Existing Inspector and sidecar retained. |

Acceptance: open real and large synthetic source; verify jumps beyond R200, source beyond 4096 nodes, last Network and END; compare ranges, nested branches, TMR/CNT/GSTR, typed/unknown/post-END; scrolling, mode switching, zoom, local comments, repeated addresses, Enter/Esc and sidecar reopen. Verify stale SHA rejection and DOM bounds. Measure Windows DPI, memory, open time and responsiveness on real EXE. Do not equate static/model tests with manual acceptance.

Remaining: precise graphical arithmetic/bitwise and complex stateful instructions, inline annotations for functional blocks, full text of very long lines (detail source), folding/minimap, independent OEM names (V5-03/04/08), full LAD-01–07 acceptance and G2. New projection loads compact lines/nodes in one IPC, not a persistent cache, memory measurement required. Long display text limited to 4096 characters with explicit indicator; original bytes unchanged. OFFLINE/read-only restrictions remain.

### 6.9. V5-07.A — Viewer Stabilization & Navigation (2 December 2026)

| ID | Implementation / boundary |
| --- | --- |
| LV-02/03 | Anchor mode/zoom/width changes to visible range, explicit jump to selected physical line. |
| LV-04/05 | R/L, history up to 128 snapshot positions, exact operands and OUT, occurrence navigation; opened snapshot path rather than editable path field. |
| LV-07 | Adjustable Ladder proportion 25–80%, persisted local setting. |
| LV-08 | Fold individual graphs, source lines remain accessible; whole-section folding deferred. |
| LV-09 | Copy displayed row group, CRLF, explicit truncated-line indication; not byte-exact export. Text available for Ctrl+C if clipboard denied. |
| LV-11 | Identifiable Windows Preview: run/attempt name, BUILD_INFO.json with version, EXE SHA-256, commit/tree, unsigned and NOT RUN. |

Search uses lossless AST operand kinds, not substring matches or numeric literals. OUT searches syntactically accepted coils including those without a graph. PART 1/2 is search scope by source markers, not proof of permission or OEM verification; search ends at END. Group operands searched by exact starting address, without inference of overlap or actual execution. Contact contextual jump (right button / Shift+F10) searches OUT of the same address. History is session-local and resets on opening a snapshot.

Manual criteria: repeat jump to same line after scrolling, select line inside tall Network, jump R2100, repeat OUT search with multiple matches, previous/next with wrap, history branching, mode and width change, fold/unfold, copy. Verify SHA and BUILD_INFO. LV-01/06/10 require actual Windows UserSmoke and measurement; static tests do not prove WebView2 smoothness. Do not consider V5-07.A accepted before manual tests. V5-07.B: OEM Instruction Catalog and logical structures without OUT; V5-07.C/V5-08: names, DAT/NAM, Cross Reference. UX-034–047 are OEM research candidates; search/history functions implemented here do not automatically approve other proposals.

### 6.10. V5-07.B — OEM Instruction Catalog & Unified Instruction Rendering (2 December 2026)

Shared catalog of 35 current grammar mnemonics: 20 YRC1000 R12 ManualDerived, others ProjectGrammar. Positional operand roles, types, read-only cards, help in Viewer and Inspector, local address comments. Confirmed OUT chains and narrow advanced patterns retain existing graphics. For typed terminals, an unclaimed contiguous STR/AND/OR prefix is grouped only as source context (not EN connectivity); no fake OUT or flag calculation. Unknown, malformed and post-END lines retain raw text. No new IPC, dependencies, native write or OEMBench claims. Manual acceptance: arithmetic, CMP without D, BMOV n bytes, PLS/PLF, unknown/post-END, split/zoom/folding, comments and catalog; complex non-OUT topology, complete OEM verification, DAT/NAM and Windows UserSmoke remain open.

### V5-07.B.1 — Unified Ladder Network Rendering (2 December 2026)

Owner approved one functional PR with no new dependencies. Typed terminal graphics reuse LadderCircuit and layoutCircuit: STR/STR-NOT, AND/OR and negation, AND-STR/OR-STR following the current semantic analyzer stack model. SVG function block instead of OUT, named operands, neutral state, annotations and source navigation. Source-ordered N index, legacy R retains OUT numbering, L is physical line. Only contiguous unclaimed balanced prefixes (up to 63 instructions); ambiguous cases retain card/source, no fabricated EN, reused condition or fake OUT. Existing TMR/CNT/GSTR/GOUT graphics retained. Complete OEM semantics, multi-terminal topology, Cross Reference and Windows UserSmoke remain open; native read-only, HSES/FTP/native writer/deployment BLOCKED. Acceptance: MOV/SUB/SHL, serial NO/NC, nested AND-STR/OR-STR, PART/END, unknown lines, N/R/L, split/zoom, annotations and legacy OUT/advanced.

#### V5-07.B.1 — DEF-UN-01: local OUT source reconstruction (4 December 2026)

After the 12/12 Windows acceptance, the owner found adjacent STR/OUT displayed separately. Candidate cause: conservative semantic taint until OUT after an unverified instruction; the Viewer previously recovered only typed terminals. Fix: local graph of an unclaimed contiguous balanced STR…OUT prefix, distinct sourceOnlyOut marker, incomplete semantic analysis warning, N navigation without changing R, no continuation reuse. Semantic barriers and native write unchanged. Ambiguous, incomplete, malformed and post-END regions remain source. Synthetic regressions; repeat Windows acceptance required before V5-07.C.

### V5-07.C — Signal Names & DAT/NAM Integration (4 December 2026)

Functional package: discover three DAT files beside the opened SHA-bound CIOPRG, explicit attachment, strict read-only parsing of observed IOMNAME (/IOMMAME, //NAME, 1000 rows) and EXIONAME (8192 positions), virtual shared browser, search/empty filter, separate OEM names and comments on functional blocks. Opt-in YRC1000 IOMNAME candidate profile: line 3 → M000; 30/30 sampled positions are not full verification. No automatic IONAME/EXIONAME relay mapping. IOMNAME/EXIONAME are session-only; manifest/sidecar unchanged; existing IONAME manual associations remain local comments. Full Signal Index, portable independent manual bindings, other profile mappings and Cross Reference remain open. DEF-UN-01 CI PASS, repeat manual acceptance open. Native write/deployment BLOCKED.

#### V5-07.C — Portable names and manual bindings (4 December 2026)

Manifest v2 with optional signal_names; legacy v1 without extension remains readable without migration. Sibling IOMNAME/EXIONAME verified by SHA-256 on open/save. Manual binding stores DAT kind, SHA, physical line, slot and address; resolve names from current immutable source without overwriting local comments. [M] manual association, [P] candidate profile; no automatic IONAME/EXIONAME relay map claimed. Display on contacts, coils and blocks with independent OEM toggle. CI and Windows Acceptance required per DEV-01–DEV-06. V5-08 after acceptance. Native writer/HSES/FTP/deployment BLOCKED.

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
