<!-- MLAD-I18N:EDITORIAL:source-aligned Russian; 2026-11-27 -->
> **Язык / Language:** [Русский](project_status.ru.md) · [English](project_status.en.md) · [Исходный текст / Original](project_status.md)

# MLAD — фактическое состояние

Сверено 27.11.2026 по main `39137a60f68041ed1b4e65d2c3fcdf3518dff3d8`, PR #52 merged. Runtime базис: PR #51, [CI merge commit](https://github.com/uzbatsu-beep/MLAD/actions/runs/45813397360) SUCCESS. Последняя опубликованная сборка: [rc.10](https://github.com/uzbatsu-beep/MLAD/releases/tag/v0.5.0-rc.10-unified-offline) — отдельный release, не содержит последующий Semantic Core v2. Не путать main, CI artifact и release.

## Реализовано

| Компонент | Статус и пределы |
| --- | --- |
| Lossless native parser | Неизменные байты, SHA-256, физические строки, unknown/post-END |
| Controller memory | DX100/DX200/YRC1000; неполное OEM/firmware покрытие |
| Semantic Core v2 | Единый фасад, версия IPC 1, SourceIdentity и spans; 200 rung refs preview |
| Static analysis | READ/WRITE/UNKNOWN; гипотезы dataflow, не исполнение |
| Native Workspace | Source, Ladder, blocks, IONAME, search и навигация |
| JSON drafts | Graph/Advanced, tri-state и поддерживаемые формы |
| Offline project | `*.mladproj.json`, `*.mlad.json` v1; SHA и относительные пути |
| Filesystem | Staged write, backup, File ID, ограничения путей; остаточные ACL/TOCTOU/multifile recovery открыты |

## Запланировано

PR #52 утвердил UI; реализация новых компоновок ещё не начата. Следующие стабильные задачи V5-03 Controller Profiles, V5-04 Signal Index, V5-05 UI Foundation, V5-06 Workspace, V5-07 Ladder Viewer, V5-08 Inspector. Номера PR ориентировочные. [Roadmap](roadmap.ru.md), [план](implementation_plan.ru.md).

## Верификация и ограничения

`CIOPRG.LST` и `IONAME.DAT` read-only. HSES/FTP, native writer, live I/O и deployment BLOCKED. UserSmoke=NOT RUN; OEMBench=NOT RUN. OEM scan, права System/User и полная семантика не доказаны. Синтетические fixtures не загружать на робота.

## История и источники

[Архитектура](architecture.ru.md) · [Критерии](verification_gates.ru.md) · [Аудит 21.11](repository_audit_2026-11-21.ru.md) · [CHANGELOG](../CHANGELOG.ru.md). Все прежние детальные записи PR #1–#51 сохранены в [неизменяемом срезе](https://github.com/uzbatsu-beep/MLAD/blob/0754dea0d37f5fbc45c795008b60fe69e6c8b08f/docs/project_status.md). Не дублировать их здесь; обновлять только актуальное состояние.

## Engineering UI — V5-06 Preview (30.11.2026)

PR #62 слит; скриншот владельца подтверждает запуск светлой темы, открытый CIOPRG/IONAME и читаемую простую Ladder-цепь. Не считать это полной проверкой тем, плотности и DPI. Следующий функциональный PR: оболочка с компактным доступом к файлам, панелями и непрерывным ограниченным предпросмотром цепей. Полный CI нового пакета и Windows UserSmoke ещё требуют подтверждения. V5-03/04 и оставшийся V5-07 не закрыты; G2 не достигнут. Нативная запись и online не разрешены.

## V5-07 Ladder Viewer v3 — функциональная интеграция (30.11.2026)

PR #63 слит после CI 5/5; Windows UserSmoke не проведён. Новый PR реализует отдельный полный снимок Viewer, непрерывный виртуализированный просмотр и совместную прокрутку, компактные булевы схемы и inline-комментарии контактов/катушек. Синтаксически распознанные инструкции с неподтверждённой семантикой отображаются как карточки/исходник. Полный CI, Windows Preview, ручные испытания, память/производительность и G2 требуют проверки. Это не подтверждение OEM-семантики и не снятие всех ресурсных ограничений. V5-03/04/08 остаются открыты.

## V5-07.A — Viewer Stabilization & Navigation (02.12.2026)

PR #64 слит, автоматический Windows Preview доступен. Ручные результаты не получены. Следующий функциональный пакет добавляет навигацию, точный поиск, историю, настройку split, сворачивание отдельных графов, копирование отображаемого текста и provenance Windows Preview. Исправлена привязка запросов к открытому пути. Полный CI последнего изменения, Windows UserSmoke и измерения производительности требуют подтверждения. OFFLINE/read-only неизменны; V5-07.B/C и G2 не закрыты.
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

CIOPRG.LST / DAT read-only; HSES/FTP/native writer/deployment BLOCKED. Прежний статус сохранён в [Git baseline](https://github.com/uzbatsu-beep/MLAD/blob/154b8cd7f94c9992f3aab1e17f37b4c593d80533/docs/project_status.ru.md).

## Замечания аудита

Активный Ruleset требует только frontend-build, не ci-gate; политика не изменялась. Ветки инвентаризированы, удаление не выполнялось. Локальный Preflight NOT RUN; новый аудит уязвимостей зависимостей и аппаратные испытания не проводились.
