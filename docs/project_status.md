<!-- MLAD-I18N:NAV:START -->
> 🌐 **Язык / Language:** [Русский](project_status.ru.md) · [English](project_status.en.md) · [Original / Исходный текст](project_status.md). **Machine translation / Машинный перевод: editorial review required / необходима редакторская проверка.**
<!-- MLAD-I18N:NAV:END -->

# MLAD — фактическое состояние

Сверено 05.12.2026: main `154b8cd7f94c9992f3aab1e17f37b4c593d80533`, PR #70 merged, [CI main PASS](https://github.com/uzbatsu-beep/MLAD/actions/runs/47377344502). PR #71 открыт (Draft), head `61bd62d6ddc3b06d689b1a44d0bbe523bdf8fdc5`, [CI PASS 5/5](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974); [Windows Preview](https://github.com/uzbatsu-beep/MLAD/actions/runs/47378060974/artifacts/15860889182) доступен, ручная приёмка NOT RUN. Последний опубликованный release — rc.10, не содержит этих изменений.

## Состояние этапов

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
| V5-08 | — | Signal Inspector & Cross Reference | Не начат |

V5-03/04 остаются открыты по полноте профилей и индекса. G2, UserSmoke, OEMBench и приёмка производительности не подтверждены. Кандидат PR #71 добавляет манифест v2, проверку SHA сопутствующих DAT и независимые ручные привязки; в main их нет. V5-08 после приёмки с переиспользованием статического анализатора.

CIOPRG.LST / DAT read-only; HSES/FTP/native writer/deployment BLOCKED. Прежний статус сохранён в [Git baseline](https://github.com/uzbatsu-beep/MLAD/blob/154b8cd7f94c9992f3aab1e17f37b4c593d80533/docs/project_status.md).

## Замечания аудита

Активный Ruleset требует только frontend-build, не ci-gate; политика не изменялась. Ветки инвентаризированы, удаление не выполнялось. Локальный Preflight NOT RUN; новый аудит уязвимостей зависимостей и аппаратные испытания не проводились.
