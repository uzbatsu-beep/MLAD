<!-- MLAD-I18N:EDITORIAL:reviewed 2026-11-19 against docs/engineering_decisions.md -->
> **Language / Язык:** [English](engineering_decisions.en.md) · [Русский](engineering_decisions.ru.md) · [Original](engineering_decisions.md)
>
> **Authority:** Only decisions explicitly approved by the project owner are binding. Translation does not create a new engineering decision or authorize controller operations.

> **Current applicability (21 November 2026):** the verified `main` baseline is `9fcd11d61856c8a559d9acf3c77bd662ad814dfe`, with Windows pre-release `v0.5.0-rc.10-unified-offline`. This historical technical record must be read together with [the current Git audit](repository_audit_2026-11-21.en.md); security and OEM claims are limited: `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`, native writer, `HSES`/`FTP` and deployment remain `BLOCKED`.

# MLAD — Register of Approved Engineering Decisions

**Register version:** 18 November 2026. This document records agreed restrictions separately from proposals that have **not yet been adopted**. References: [roadmap v3](roadmap.en.md) and the [archived roadmap v2](roadmap_v2_archive.en.md), [current project status](project_status.en.md), and [proposed PR plan](implementation_plan.en.md). **Merging each individual PR requires a separate owner decision.**

## 1. Approved decisions D1–D9

| ID | Approved decision | Consequence for development |
| --- | --- | --- |
| D1 | **Balanced development path D:** establish a short safety baseline → develop Native Workspace and navigation, collecting real fixtures in parallel → refine the parser and semantics → build a Unified IDE | This is the agreed architectural order. UX improvements need not wait for a complete OEM grammar, but must not imply unverified compatibility |
| D2 | `CIOPRG.LST` is strictly **read-only**; edited data and sidecars are maintained separately | Never overwrite or normalize original source bytes; preserve byte identity and SHA-256. User changes are stored only in independent JSON files |
| D3 | Native Workspace displays blocks in a **compact expandable list**, with the selected rung/circuit in the central work area | All recognized circuits remain accessible; source text is paginated. Avoid rendering hundreds of expensive diagrams simultaneously |
| D4 | Show unknown source as source text; **do not guess its semantics** | Distinguish `recognized`, `partially supported` and `opaque`; keep exact source spans and visible warnings |
| D5 | Genuine controller exports belong to a **private corpus**; public fixtures must be explicitly permitted or synthetic | Do not include real `CIOPRG.LST`, `IONAME.DAT`, private hashes or production IP addresses in PRs or CI |
| D6 | Syntax and behavior must be established **independently** | A `TypedCandidate` is not an executable instruction model; `ManualDerived` does not establish an OEM-verified scan |
| D7 | Deliver a fully offline read-only tool first; HSES is a separately authorized future decision | FTP/HSES runtime is disabled in `main`; there is no live telemetry or permission to write to a controller |
| D8 | Offline MVP `0.6.x`: Native Workspace, navigation, diagnostics and SHA-256 source preservation | Acceptance is based on demonstrated offline functionality and smoke testing, **not** on the existence of an OEM-native writer |
| D9 | Prioritize reproducible npm/CI and security, then workspace/parser/unified-IDE improvements | Use small independently tested PRs with negative regressions and **no automatic merging** |

**License:** `GPL-3.0-only`. Copyright in MLAD's **own original materials** is held by **Фёдор Сергеевич Кочедыков** (an individual), © 2026. This does **not** claim ownership of third-party or OEM materials. See [licensing](licensing.en.md).

## 2. Restrictions that must not change without a separate decision

- Native export or writing of `CIOPRG.LST` is **prohibited**. An editable JSON draft must never masquerade as an OEM program.
- HSES/FTP, robot upload, live I/O and modification of System/User Ladder are **prohibited**.
- The `PART 1/2` markers must **not** be treated as a verified System/User access-control policy.
- Syntax, program behavior and any controller-specific effect must be verified separately for each controller family and firmware.
- Developing an offline interface **does not imply permission to connect to a real robot**.
- All PRs require tests; **merge requires the owner's explicit consent**.
- Historical release notes and published artifacts must not be silently rewritten to reflect later code.

## 3. Open questions — not approved decisions

| Question | Evidence needed | Current status |
| --- | --- | --- |
| `*.mlad.json` sidecar format, schema version and migrations | Proposed schema, prototype, negative tests and SHA-based source binding | Proposal in the [implementation plan](implementation_plan.en.md); **not implemented** |
| Verification and correction of native grammar for DX100/DX200/YRC1000 | Rights to use controller exports, firmware metadata and relevant OEM manuals | M1/M5 investigation only; **no native writer permission** |
| Formal cross-reference and static-dataflow rules | Exact source spans, treatment of ambiguity, explicit evidence levels | A controller scan model has **not** been verified |
| Windows filesystem trust: handles, ACLs and races | Threat model and reproducible Windows tests | M2 **PARTIAL**; PR #24–#29 reduced some risks, but final check→rename, ACL and recovery remain open |
| Release `0.6.x` | Windows UserSmoke, licensing/source/assets and explicit approval | Candidate only, not announced; conditionally proposed as PR #37 |
| Read-only HSES | Separate owner approval, verified OEM read specification and isolated bench | **BLOCKED** |
| Native writer and deployment | OEM-verified file fidelity, independent safety review and explicit approval | **BLOCKED** |

**The proposed PR #31–#37 plan does not create decision D10.** It does not automatically approve a sidecar schema, additional opcode set or release date. Any material change to architecture or restrictions requires a separate architecture decision record (ADR) and owner approval.

Every modification to D1–D9 must be documented in a separate ADR/PR with rationale, risks and tests. A new decision does not take effect until the owner explicitly approves it.

[Verification matrix](verification_gates.en.md) · [PR process](development_workflow.en.md) · [Current filesystem threat model](filesystem_security_pr29.en.md)

## Approved Roadmap v5 direction (26 November 2026)

D10–D15 supersede only conflicting portions of historical D1/D3/D8/D9. Other D1–D9 boundaries remain. Direction approval is not merge consent.

| ID | Decision | Consequence |
| --- | --- | --- |
| D10 | Strategy C | Core → UI → diagnostics iteratively; OEM/reliability in parallel. |
| D11 | Shared Semantic Core / Signal Index | One model, profile/snapshot identity, evidence. |
| D12 | Functional Preview | Separate preview consent, independent UserSmoke. |
| D13 | Specialized Workspace | Named persistent layouts, shared session, multi-rung virtualization supersedes D3 single-rung restriction. |
| D14 | Independent offline 1.0 | No dependency on HSES/native writer/deployment. |
| D15 | Evidence separation | Syntax, observation, modeling and OEM evidence separate. |

`CIOPRG.LST` and `IONAME.DAT` remain read-only. `HSES`/`FTP`, native writer and deployment remain `BLOCKED`; `UserSmoke=NOT RUN`, `OEMBench=NOT RUN` until independent evidence. JSON drafts are not controller programs. Public fixtures are synthetic or explicitly authorized; no private production files or hashes.

[Roadmap v5](roadmap.en.md).

## Approved UI concept (26 November 2026)

D16–D20 supplement D10–D15 without changing robot-access boundaries. The owner approved the Workbench concept, eight specialized layouts, proposed themes/palettes and listed additional capabilities. Separate merge consent remains mandatory.

| ID | Decision | Consequence |
| --- | --- | --- |
| D16 | UI Strategy B | Parallel UI design; keep V5-03 → V5-04 → V5-05 → V5-06 order. Distinct from overall product strategy C. |
| D17 | Hybrid Engineering Workbench | IDE shell and industrial engineering views; Activity Bar, tree, tabs, inspector, bottom panel, status; resize/hide panels. |
| D18 | Design System | Dark/Light, six approved accents, functional colors independent of accent, Compact/Standard/Comfortable, local persistence. |
| D19 | Workspace & Navigation | Eight D13 layouts; Custom Workspace, Command Palette, Navigation History, Zen Mode, Minimap, Pin Inspector, UI Density. Retain session and drafts. |
| D20 | UI Acceptance | Every functional PR addresses a user workflow; UI checks, accessibility, measured performance, separate Windows UserSmoke. |

Task allocation, timing and exact technical parameters are refined during implementation. See Roadmap section 7 and implementation plan supplement.

## Ladder Engineering refinement (29 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D21 | Continuous Network Workspace | UX-002, P0: all recognized Networks accessible in one virtualized area; multiple rungs visible; 200 preview cap is not an availability limit. Refines D13 and explicitly supersedes D3 single-selected-rung restriction. |
| D22 | Synchronized Split Editor | UX-003, P0: Ladder + Source, standard Synchronized Scroll by shared-model SourceSpan, not pixels. |
| D23 | Source-ordered instruction coverage | Logic, timers, counters, arithmetic, group and unknown instructions in source order; unverified form — explicitly marked block or text, no invented semantics. |

Owner approved these requirements based on Windows Preview screen 1. G2 includes UX-002/003 and LAD-01–07 criteria in [Implementation plan](implementation_plan.en.md). Native sources remain read-only, online and deployment blocked. This is not a claim of implementation, OEM verification or merge consent. Other UX findings remain backlog.

## Engineering UI refinement from screens 02–09 (29 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D24 | Source editor and Ladder layout | UX-012/013: continuous read-only source, zoom and highlighting; compact Ladder without logic changes. Editor library not selected. |
| D25 | Unified instruction presentation | UX-014/015: one source-ordered area, graphics by profile evidence, explicit unknown markers. Refines D23. |
| D26 | Shared navigation and diagnostics | UX-016/017/018: shared selection context, Cross Reference, distinct diagnostics and evidence levels. |

Owner approved UX-012–UX-018. See [Implementation plan](implementation_plan.en.md). Native writer and deployment BLOCKED; separate merge consent.

## Virtual Laboratory direction (29 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D27 | Defer standalone draft editor development to Virtual Laboratory | UX-019 revised direction approved. Preserve existing JSON editors and implementation; maintenance and regression fixes only, substantial redesign at M17. The owner approved the integrated experimental workspace concept with selected source logic, original/experiment comparison and local test signals. UX-020–UX-022 are deferred to separate M17 design discussion. |

Prioritize real YASKAWA program analysis and Engineering Workbench. V5-08 read-only Signal Inspector, G2 criteria and existing M17/M18 roadmap remain. Do not change or consolidate JSON formats or remove editors without separate approval. The mockup is a conceptual target, not implemented or OEM verified. Source remains read-only; native writer, online and deployment remain BLOCKED. Separate merge consent required.

## Annotations and JSON v1 retirement (29 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D28 | Retire JSON v1 editor | Revised UX-023 approved: remove obsolete editor from product, including menu and read/write IPC; no separate compatibility navigation. Refines D27 for JSON v1 only; Graph/Advanced remain until M17. Do not delete user files. |
| D29 | Inline annotations and signal labels | UX-024/025/026 approved: comment above element, edit in place, separate IONAME name and local comment, address preserved. Separate sidecar save, source read-only. |

D26 refinement: unsupported_segments means semantic analysis limitations, not count of unknown syntax lines. Separate metrics in UX-017. Details: [Implementation plan](implementation_plan.en.md). Do not modify OEM files, enable online/deployment, or merge without separate approval.

## Signal and register name resolution (30 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D30 | Unified Signal & Register Browser | UX-027 approved: shared dictionary on Signal Index, canonical address and area rather than name as identifier; separate OEM name, comment, provenance and references. |
| D31 | Profile-driven Automatic Name Resolution | UX-028 approved: automatic resolution only by profile rule with explicit evidence, unconfirmed positions remain unbound; manual binding as exception. |

Partial YRC1000 IOMNAME confirmation: 30/30 pendant positions matched, including empty entries. Do not generalize to all addresses, controllers or software versions; do not assign IONAME or EXIONAME names without confirmed rules. UX-029–032 require separate implementation approval. See [Implementation plan](implementation_plan.en.md). Native read-only, no format or code changes in documentation PR, separate merge consent.

## Accelerating Engineering UI implementation (30 November 2026)

| ID | Decision | Consequence |
| --- | --- | --- |
| D32 | Parallel implementation of Core and UI | UI-D01–08 approved: V5-05/06 may be implemented before V5-03/04 complete; refines D16 sequence. V5-07 requires shared contracts, V5-08 requires Signal Index. Functional Previews, parallel Engineering Excellence, unchanged OFFLINE/read-only. |
| D33 | Complete UI audit scope | UX-001, UX-004–011 and UX-029–033 approved. DAT files, discovery and filters do not revoke D31; unknown mapping remains unknown. Density independent of zoom, proposed Compact default and settings location, not main toolbar. |

Priority is completed Ladder Viewer v3, group related tasks without dropping tests. G2 and separate merge consent remain. Details: [Implementation plan](implementation_plan.en.md).

## Engineering Workspace functional packages (30 November 2026)

D32/D33 refinement: owner finalized Compact default, density in settings, independent zoom and grouping related tasks toward Ladder Viewer v3. V5-06 includes first continuous bounded preview; do not claim removal of backend limit, full virtualization or G2 completion. Existing Graph/Advanced remain until M17; OFFLINE/read-only unchanged. Separate merge consent retained.
