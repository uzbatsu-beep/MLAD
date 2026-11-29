<!-- MLAD-I18N:EDITORIAL:restored 2026-11-19 from predominantly Russian original -->
> **Язык / Language:** [Русский](engineering_decisions.ru.md) · [English](engineering_decisions.en.md) · [Исходный текст / Original](engineering_decisions.md)
>
> **Примечание:** перевод не заменяет исходную спецификацию; русскоязычный оригинал сохранён без машинного искажения. / Technical source fidelity retained; OEM verification remains independent.

> **Область актуальности (21.11.2026):** проверенный `main` — `9fcd11d61856c8a559d9acf3c77bd662ad814dfe`, Windows pre-release — `v0.5.0-rc.10-unified-offline`. Исторические инженерные формулировки читать вместе с [актуальным аудитом Git](repository_audit_2026-11-21.ru.md); `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`, native writer, `HSES`/`FTP` и deployment остаются `BLOCKED`.

# MLAD — реестр утверждённых инженерных решений

**Версия реестра:** 18.11.2026. Этот документ фиксирует согласованные ограничения и разделяет их с ещё не принятыми предложениями. Основание: [дорожная карта v3](roadmap.ru.md) и [архив v2](roadmap_v2_archive.ru.md), [текущий статус](project_status.ru.md), [план PR](implementation_plan.ru.md). Решение о merge конкретного PR всегда принимается отдельно.

## 1. Стабильные решения D1–D9

| ID | Согласованное решение | Следствие для разработки |
| --- | --- | --- |
| D1 | **Сбалансированный путь D:** короткий safety baseline → Native Workspace и навигация, реальные fixtures параллельно → parser/semantics → Unified IDE | Выбор архитектурной последовательности; UX не ждать полной OEM-грамматики, но не заявлять ложную совместимость |
| D2 | `CIOPRG.LST` — **только read-only**, редактируемые данные и sidecar отдельно | Не перезаписывать/нормализовать оригинал; неизменные байты и SHA-256, любые изменения только в отдельных JSON |
| D3 | В Native Workspace блоки представлены **компактным списком с раскрытием**, выбранная цепь — в центре | Все распознанные цепи доступны, исходный текст — постранично; не перегружать полотно сотнями тяжёлых диаграмм |
| D4 | Неизвестное показывать как исходный текст, без догадок о семантике | Состояния `recognized`, `partially supported` и `opaque`, исходные spans и явные warnings |
| D5 | Реальные выгрузки — закрытый корпус, публично только разрешённые/синтетические фикстуры | Нет реального `CIOPRG.LST`/`IONAME.DAT`, hashes и производственных IP в PR/CI |
| D6 | Синтаксис и семантика подтверждаются **раздельно** | `TypedCandidate` не означает исполнимый оператор; `ManualDerived` не означает OEM scan |
| D7 | Сначала полностью автономный read-only инструмент; HSES — отдельное будущее решение | В `main` FTP/HSES runtime отключён, нет телеметрии и разрешений на запись |
| D8 | Offline MVP `0.6.x`: Native Workspace, навигация, диагностика, сохранность SHA-256 | Acceptance по функционалу и smoke, не по наличию OEM writer |
| D9 | Приоритет: воспроизводимые npm/CI и безопасность, затем workspace/парсер/unified IDE | Изменения только через маленькие PR и негативные тесты, без автоматического слияния |

**Лицензия:** `GPL-3.0-only`; правообладатель **собственных оригинальных материалов MLAD** — Фёдор Сергеевич Кочедыков (физическое лицо), © 2026. Это **не** заявление о владении OEM/сторонними материалами. [licensing.md](licensing.ru.md).

## 2. Непересматриваемые без отдельного решения ограничения

- Native export/write `CIOPRG.LST` запрещён; JSON draft не маскируется под OEM программу.
- HSES/FTP, robot upload, live I/O и изменение System/User запрещены.
- `PART 1/2` нельзя объявлять установленными правами System/User.
- Для каждого controller/firmware подтверждение формы и результата требуется отдельно.
- Запрос на подключение к реальному роботу **не подразумевается** из разработки offline UI.
- Все PR тестируются; **merge исключительно по согласию владельца**.
- Исторические release notes и опубликованные артефакты не переписываются задним числом.

## 3. Открытые решения (не считать утверждёнными)

| Вопрос | Нужные данные | Текущий статус |
| --- | --- | --- |
| Format `*.mlad.json` sidecar, schema version, миграции | Схема+prototype+negative tests, связь по SHA | Предложение в [плане](implementation_plan.ru.md), не реализовано |
| Проверка/коррекция native grammar DX100/DX200/YRC1000 | Права на fixture, firmware и OEM manual | Исследование M1/M5, без разрешения на native writer |
| Формальное правило cross-references и static dataflow | Source spans, ambiguities, evidence levels | Не проверенный scan model |
| Windows file trust: handles/ACL/races | Threat model, reproducible Windows tests | M2 PARTIAL; PR #24–#29 снизили часть рисков, но last-check→rename/ACL/recovery открыты |
| Release `0.6.x` | Windows UserSmoke, legal/source/assets, approval | Кандидат, не объявлен; условно PR #37 |
| Read-only HSES | Separate owner approval, OEM read spec, isolated rig | BLOCKED |
| Native writer и deployment | OEM verified fidelity, safety review, отдельное согласие | BLOCKED |

**Новый план PR #31–#37 — предложение**, он не создаёт D10 и не утверждает автоматически sidecar schema, набор новых opcodes или дату release. Прежде чем менять архитектуру или ограничения, требуется отдельный ADR/согласование.

Любая смена D1–D9 оформляется через отдельный ADR/PR с мотивировкой, рисками и тестами. Новое решение не действует, пока владелец не утвердил его.

[Матрица проверок](verification_gates.ru.md) · [Процесс PR](development_workflow.ru.md) · [Текущая модель угроз](filesystem_security_pr29.ru.md)

## Утверждённое направление Roadmap v5 (26.11.2026)

D10–D15 заменяют только противоречащие части исторических D1/D3/D8/D9. Остальные ограничения D1–D9 действуют. Утверждение направления не является согласием на merge.

| ID | Decision | Следствие |
| --- | --- | --- |
| D10 | Strategy C | Ядро → UI → диагностика итерациями; OEM/reliability параллельно. |
| D11 | Shared Semantic Core / Signal Index | Одна модель, идентичность профиля/снимка, evidence. |
| D12 | Functional Preview | Отдельное согласование Preview, независимый UserSmoke. |
| D13 | Specialized Workspace | Именованные сохраняемые компоновки, общая сессия, многоцепная виртуализация заменяет ограничение D3 на одну цепь. |
| D14 | Independent offline 1.0 | Без зависимости от HSES/native writer/deployment. |
| D15 | Evidence separation | Синтаксис, наблюдение, моделирование и OEM evidence раздельны. |

`CIOPRG.LST` и `IONAME.DAT` остаются read-only. `HSES`/`FTP`, native writer и deployment остаются `BLOCKED`; `UserSmoke=NOT RUN`, `OEMBench=NOT RUN` до независимых доказательств. JSON-черновики не программы контроллера. Публичные fixtures синтетические или явно разрешённые; без закрытых производственных файлов и хешей.

[Roadmap v5](roadmap.ru.md).

## Согласованная концепция UI (26.11.2026)

D16–D20 дополняют D10–D15, не изменяя ограничений доступа к роботу. Владелец утвердил концепцию Workbench, восемь специализированных компоновок, предложенные темы/палитры и перечисленные дополнительные функции. Отдельное согласие на merge по-прежнему обязательно.

| ID | Decision | Следствие |
| --- | --- | --- |
| D16 | UI Strategy B | Параллельное проектирование UI; сохраняется порядок V5-03 → V5-04 → V5-05 → V5-06. Не путать со стратегией C продукта. |
| D17 | Hybrid Engineering Workbench | IDE-оболочка и промышленные инженерные представления; Activity Bar, дерево, вкладки, инспектор, нижняя панель, статус; панели resize/hide. |
| D18 | Design System | Dark/Light, шесть согласованных акцентов, функциональные цвета независимы от акцента, Compact/Standard/Comfortable, локальная персистентность. |
| D19 | Workspace & Navigation | Восемь компоновок D13; Custom Workspace, Command Palette, Navigation History, Zen Mode, Minimap, Pin Inspector, UI Density. Сессия и черновики сохраняются. |
| D20 | UI Acceptance | Каждый функциональный PR учитывает пользовательский сценарий; UI-проверки, доступность, измеряемая производительность, отдельный Windows UserSmoke. |

Распределение задач, сроки и конкретные технические параметры уточняются при реализации. См. раздел 7 Roadmap и дополнение к плану разработки.

## Уточнение Ladder Engineering (29.11.2026)

| ID | Decision | Следствие |
| --- | --- | --- |
| D21 | Continuous Network Workspace | UX-002, P0: все распознанные Networks доступны в едином виртуализированном поле; видны несколько цепей; лимит 200 preview не является лимитом доступности. Уточняет D13 и окончательно заменяет ограничение D3 на одну выбранную цепь. |
| D22 | Synchronized Split Editor | UX-003, P0: Ladder + Source, стандартный Synchronized Scroll по SourceSpan общей модели, а не по пикселям. |
| D23 | Source-ordered instruction coverage | Логика, таймеры, счётчики, арифметические, групповые и неизвестные инструкции в порядке источника; непроверенная форма — явно маркированный блок или текст, без вымышленной семантики. |

Владелец утвердил эти требования по экрану №1 Windows Preview. G2 включает UX-002/003 и критерии LAD-01–07 в [Implementation plan](implementation_plan.ru.md). Нативные исходники остаются read-only, online и deployment заблокированы. Это не утверждение реализованности, OEM-подтверждения или разрешение на merge. Остальные UX-наблюдения — backlog.

## Уточнение инженерного интерфейса по экранам 02–09 (29.11.2026)

| ID | Decision | Следствие |
| --- | --- | --- |
| D24 | Source editor and Ladder layout | UX-012/013: непрерывный read-only исходник, масштаб и подсветка; компактный Ladder без изменения логики. Библиотека редактора не выбрана. |
| D25 | Unified instruction presentation | UX-014/015: единое поле в исходном порядке, графические формы по evidence профиля, неизвестные явно маркированы. Уточняет D23. |
| D26 | Shared navigation and diagnostics | UX-016/017/018: общий контекст выбора, Cross Reference, раздельные уровни диагностики и evidence. |

Владелец утвердил UX-012–UX-018. См. [Implementation plan](implementation_plan.ru.md). Native writer и deployment BLOCKED; отдельное согласие на merge.

## Направление Virtual Laboratory (29.11.2026)

| ID | Decision | Следствие |
| --- | --- | --- |
| D27 | Отложить развитие самостоятельных черновиков до Virtual Laboratory | UX-019 утверждено в новой редакции. Сохранить существующие JSON-редакторы и наработки; поддержка и исправление регрессий, существенная переработка в M17. Владелец согласовал концепцию интегрированного рабочего поля экспериментов с выбранной логикой исходника, сравнением оригинала и эксперимента, локальными тестовыми сигналами. UX-020–UX-022 отложены до отдельного обсуждения проектирования M17. |

Приоритет — анализ реальных программ YASKAWA и Engineering Workbench. V5-08 read-only Signal Inspector, критерии G2 и действующая Roadmap M17/M18 сохраняются. Не менять и не объединять JSON-форматы, не удалять редакторы без отдельного согласия. Макет — целевая концепция, не реализованный или OEM-проверенный интерфейс. Исходник read-only; native writer, online и deployment остаются BLOCKED. Отдельное согласие на merge обязательно.
