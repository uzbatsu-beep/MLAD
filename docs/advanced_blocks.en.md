<!-- MLAD-I18N:EDITORIAL:reviewed 2026-11-19 against advanced_blocks.md -->
> **Language / Язык:** [English](advanced_blocks.en.md) · [Original](advanced_blocks.md)
>
> **Safety/evidence:** Documentation-derived offline models, not observed robot behavior. Native `CIOPRG.LST`/`IONAME.DAT` are read-only. HSES/FTP, native writer and deployment remain **BLOCKED**; OEMBench **NOT RUN**.

> **Current evidence boundary (21 November 2026):** `main` `9fcd11d61856c8a559d9acf3c77bd662ad814dfe` and Windows pre-release `v0.5.0-rc.10-unified-offline`. This technical specification must be read with the [current repository audit](repository_audit_2026-11-21.en.md); historical parser/PR statuses below are time-scoped. Native file write and `HSES`/`FTP` remain `BLOCKED`; `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`. No new OEM semantic or firmware guarantee is asserted.

# Yaskawa Advanced CIO Instructions — PR #5, updated after PR #21

> **Status and applicability:** this describes the constrained implementation subset and evidence available by PR #21. It **does not** mean MLAD development stopped with PR #21. See [current `main` status](project_status.en.md) after [PR #29](https://github.com/uzbatsu-beep/MLAD/pull/29) for separate CI/UserSmoke/OEM evidence. The document does **not** authorize native writing, HSES or real controller scan execution.

**Status (18.11.2026):** manufacturer-referenced *typed offline blocks* + basic deterministic test models + read-only native source recognition; current UI displays **all** blocks and supports JSON-only inline address editing. **NOT a native compiler, hardware-test approval, or full firmware emulator.**

Scope: DX100, DX200, YRC1000. Source protocol and run-time details may differ by application, firmware, robot configuration and installed options. The controller profile is mandatory.

## Evidence and vendor manual traceability

| Check | DX100 | DX200 | YRC1000 |
|---|---|---|---|
| TMR | RE-CKI-A453 §12.2.12 | RE-CKI-A465 §12.2.12 | RE-CKI-A467 §12.2.12 |
| CNT | RE-CKI-A453 §12.2.13 | RE-CKI-A465 §12.2.13 | RE-CKI-A467 §12.2.13 |
| GSTR/GOUT | RE-CKI-A453 §12.2.14 | RE-CKI-A465 §12.2.14 | RE-CKI-A467 §12.2.14 |
| Addresses | Model-specific table (docs/typed_memory_model.md) | Model-specific table | Model-specific table |
| Basic platform editor supports these commands | Concurrent I/O manual | Concurrent I/O manual | YRC1000 Ladder Editor manual HW1483388 §1.3.3 |

Direct sources:
- [DX100 Concurrent I/O RE-CKI-A453 / Yaskawa manual](https://gab.wallawalla.edu/~ralph.stirling/classes/engr480/docs/Motoman/dx100_concurrent_io_155491-1CD.0.pdf), printed pages 12-11, 12-12, 12-13.
- [DX200 Concurrent I/O RE-CKI-A465 / manual scan](https://www.scribd.com/document/627793162/165294-1CD-DX200-OPTIONS-CONCURRENT-IO), printed pages 12-11 to 12-15.
- [YRC1000 Concurrent I/O RE-CKI-A467 / manual scan](https://www.scribd.com/document/573345245/Concurrent), §12.2.12–14.
- [Official YRC1000 Ladder Editor, HW1483388](https://www.motoman.com/getmedia/7DCAB851-59B3-4698-97FB-AE39E45FD106/179482-1CD).
- [Official DX100 concurrent I/O errors](https://knowledge.motoman.com/hc/en-us/articles/23034743161623-DX100-ERROR-MESSAGE-LIST).
- [Official DX200 concurrent I/O errors](https://knowledge.motoman.com/hc/en-us/articles/23007466545175-DX200-ERROR-MESSAGE-LIST).
- [Official YRC1000 concurrent I/O errors](https://knowledge.motoman.com/hc/en-us/articles/23034250104087-YRC1000-ERROR-MESSAGE-LIST).

### Exact source-backed contracts

#### TMR — 12.2.12

```text
STR #70010
TMR M010,100
OUT #70100
```

- Current value `M000..M559`.
- Preset: decimal `0..65535` or register `M000..M999`, interpreted as unsigned 16-bit value.
- Clock unit **100 ms** per count: `100 → 10.0 s`. The vendor instruction is ON-delay.
- With start **OFF**, the current value is reloaded from preset and TMR contact is OFF.
- With start **ON**, current value decreases each 100 ms until 0; TMR contact then ON. Held ON until start goes OFF.
- Device power-on resets timer; extra details around changing register presets, value 0 and scan timing require bench confirmation.

The offline helper `TimerState::tick(start,preset)` takes **one explicit 100 ms tick**. It does not run wall-clock time or open any hardware connection. Missing input values in the expression evaluator produce UNKNOWN.

#### CNT — 12.2.13

```text
STR #70010   ; C (count)
STR #70011   ; R (reset)
CNT M020,3
OUT #70110
```

- **Two independent Boolean inputs**, C for count and R for reset; don't collapse them into a single enable.
- Current value `M000..M559`. Preset: decimal `0..65535` or M000..M999.
- **Rising OFF→ON edge of C** decrements the current value by 1 while R is OFF.
- R=ON reloads preset and turns counter contact OFF, and has priority over simultaneous C.
- Current=0 makes CNT contact ON; stays ON until reset, subsequent count edges must not wrap below zero.
- Device power-on resets counter. If reset is released while C stays high, no extra artificial rising edge is generated by our model.
- The test helper `CounterState::scan(count,reset,preset)` simulates exactly **one input sample/scan** with explicit states. It does not model real controller scan time.

#### GSTR / GOUT — 12.2.14

```text
GSTR #20010
GOUT #00010
```

- **Paired instructions**, never assume that GSTR alone writes anything or that GOUT is legal without a matching GSTR.
- Each operand is a **byte group of eight relays**, starting at bit 0: format `#XXXX0`.
- First instruction supplies one source byte; second directs the same eight bits to destination byte.
- The operation is **not** eight independent freely schedulable BOOL outputs. Byte-group destination overlap with any individual OUT is diagnosed.
- `group_copy(byte)` is an identity in a *mock offline memory model*. It is NOT an HSES/PLC write.
- Same source/destination address legality depends on selected controller and relay class. An address being in range is not equivalent to hardware writable.

### Additional manufacturer diagnostics

Errors 4040 (duplicate OUT/GOUT/register writer), 4100 (reused current register), 4150 (unpaired GSTR/GOUT), 4220 (more than 100 TMR/CNT/arithmetic instructions) and 4230 (TMR/CNT syntax) are represented in conservative validation. **The 100-instruction budget includes arithmetic and potentially existing protected program sections that MLAD cannot inventory.** The editor warns near the budget; it does not claim remaining capacity.

## Architecture and file-safety separation

1. `src-tauri/src/compiler/advanced.rs` — typed JSON block DTOs and checkers; deterministic offline `TimerState`, `CounterState`, `group_copy`, and three-valued Boolean condition evaluator.
2. `src-tauri/src/compiler/advanced_source.rs` — **read-only** recognition of simple, manually confirmed instruction sequences in the immutable `LosslessDocument`. A complex expression is flagged as unverified rather than being transformed to a synthetic circuit.
3. `src-tauri/src/compiler/lossless.rs` — fixed TMR/CNT operand lexer: current M000..M559, 16-bit decimal preset, and M000..M999 preset register. All original bytes, line endings and SHA-256 still preserved exactly.
4. `src/components/AdvancedBlocksPanel.tsx` — independent dedicated editor with distinct C/R inputs, preset type, register and output fields, profile selection and explicit offline single-step buttons. A `GROUP` card always contains **both** GSTR and GOUT. Since PR #7 **all blocks** appear in the same scrollable workspace, with an independent last *manual* sample per block; edits reset outdated result to UNKNOWN.
5. `src/components/AdvancedBlockDiagram.tsx` — SVG function block with visible TMR/CNT state, C/R inputs and group ports plus group bit LEDs; never draws a misleading bare contact-to-coil wire. Since PR #8 simple C/R, current Mxxx, preset, OUT and byte operands can be edited by double-click in **JSON**; complex conditions remain in the expression editor.
6. `src/components/CioprgInspector.tsx` — source inventory, validated simple example diagrams and explicit unknown-pattern warnings. It **cannot** edit a native program.
7. Backend IPC: `cmd_validate_advanced_draft`, `cmd_load_advanced_draft`, `cmd_save_advanced_draft`, `cmd_test_tmr_step`, `cmd_test_cnt_step`, `cmd_test_group_copy`.

**New format:** `*.advanced.json`, schema `version:1`. This is *separate* from `*.graph.json` and legacy `project.json`. It cannot overwrite a `.LST` through an ordinary extension. Existing symlink targets are rejected, previous JSON backed up before write. System file access control remains the responsibility of OS and administrator.

**Import/edit/export boundary:** Native `CIOPRG.LST` files remain immutable read-only snapshots. The new advanced editor has no native serializer. `native_export_allowed=false`, `hardware_test_authorized=false`. The old FTP and unverified HSES monitoring are still denied in the backend.

## Acceptance tests and limitations

Automated Rust tests verify:
- All three controller profiles including differing group byte ranges.
- M559/M560 current register boundary and M999/M1000 preset boundary, unsigned 16-bit preset limits.
- Timer 100 ms countdown, OFF reset and 100 ticks for 10 s.
- Counter OFF→ON counts, held input does not recount, R priority, 0 latching.
- GSTR/GOUT one-byte copying and #XXXX0 alignment.
- Reused current register, duplicate coils, group-bit overlap, restricted destination classes and 4220 count budget.
- Native simple pattern recognition on all three generations, malformed patterns, unpaired/duplicated GOUT and immutable byte round-trips.
- JSON schema and explicit disabled export/test authorization.

Frontend tests verify typed advanced models, group pairing and canonical review-only strings. `MLAD validation` also runs graph/tri-state/inline-operand tests, Rust and TypeScript/Vite; the CI does not independently test real Yaskawa execution.

### A realistic bench verification plan (not executed by MLAD)

A full **unexecuted test-case/acceptance matrix** for DX100/DX200/YRC1000 is provided in [advanced_hardware_test_matrix.md](advanced_hardware_test_matrix.en.md).

1. Identify controller exact firmware, application, IO card configuration and available User Ladder limits. Use an **offline backup** with recorded SHA-256 and OEM Ladder Editor.
2. On an isolated approved test station with protective systems, test a *native program generated and validated using the authorized manufacturer editing procedure*; do **not** upload an MLAD file (there is no MLAD native export).
3. Verify TMR 100 ms timing on real device using a calibrated timebase and compare 0/1/100/65535 preset behaviors, power-on/reset, changing setpoint register and scan edge cases.
4. Verify CNT separate C/R, reset precedence, rising-edge count, held input and restart behavior.
5. Verify GSTR/GOUT eight bit patterns 0x00,0x01,0x55,0x80,0xFF in the *approved, nonhazardous* signal map; compare bit ordering, overlap error responses, status and actual output mapping.
6. Collect anonymized vendor-native `CIOPRG.LST` examples from all three controllers, with firmware and source file hashes; add golden fixtures and independent Ladder Editor comparison before enabling any native writer.
7. Repeat on each exact hardware/firmware/application combination required for deployment.

**Even after PR #8, current `main` has no** authorized controller operation, hardware authorization, remote upload or complete native CIOPRG compiler. See the [bench test matrix](advanced_hardware_test_matrix.en.md) and [handling of actual exports](controller_fixture_intake.en.md).


## UI state and data contracts after PR #8

- **TMR/CNT:** current/preset and C/R/Q appear in the workspace. The OFFLINE result is UNKNOWN until an explicit manual step. Never display computed Q as a measured physical output.
- **GSTR/GOUT:** individual b7..b0 bits are shown after a manual byte test, **not** as live feedback.
- **Inline:** double-click/F2 invokes an editor with preliminary checks (`M000..M559`, `#XXXX0` byte operand, preset `0..65535`/`M000..M999`). After editing, Rust validates the model for DX100/DX200/YRC1000; successful frontend syntax validation does not substitute for the selected controller profile.
- **Complex COUNT/RESET conditions:** edit the AND/OR condition tree in the expression editor; double-click must not silently reduce it to a single contact.
- The Native Workspace `CIOPRG.LST` Inspector never receives an `onEditField` callback, even when the same SVG component is capable of displaying editable draft blocks.

See [inline address editing](inline_address_editing.en.md) and [multi-rung state](ui_multi_rung_state.en.md).

An overlapping group destination and a separate `OUT` assignment are diagnosed as a conflict.
