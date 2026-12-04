<!-- MLAD-I18N:EDITORIAL:restored 2026-11-19 from predominantly Russian original -->
> **Язык / Language:** [Русский](CONTRIBUTING.ru.md) · [English](CONTRIBUTING.en.md) · [Исходный текст / Original](CONTRIBUTING.md)
>
> **Примечание:** русскоязычный исходник сохранён без машинного пересказа; технические имена, ограничения и команды не переводились произвольно. / Source fidelity is preserved; OEM validation is independent.

# Участие в разработке MLAD

> **Состояние 18.11.2026:** PR #1–#29 merged в `main` @ `f85ddfcce3063dd087425be981a9d2b7a16d6309`; [Linux CI](https://github.com/uzbatsu-beep/MLAD/actions/runs/44373759454) и [Windows CI](https://github.com/uzbatsu-beep/MLAD/actions/runs/44373759621) SUCCESS. Последний публичный Windows релиз — rc.9 (до #24–#29), а WebView2 UserSmoke/OEMBench — `NOT RUN`. [Project status](docs/project_status.ru.md).

Работа с исходниками MLAD требует разделять **описанные Yaskawa инструкции** и **непроверенные детали нативного файла/протокола**. Любой PR должен сохранять запрет записи в контроллер без независимого разрешённого workflow.

## Прежде чем начинать

1. Прочитать [README](README.ru.md), [архитектуру](docs/architecture.ru.md) и [реестр Yaskawa источников](docs/source_registry.ru.md).
2. Сверить текущий `main`, последний CI и открытые PR. Не считать актуальным статус из старой переписки или release note.
3. Выбрать одну цель PR; готовить код, тесты и обновление соответствующего документа одновременно. Для планирования: [implementation_plan.md](docs/implementation_plan.ru.md); для доказательств: [verification_gates.md](docs/verification_gates.ru.md).
4. Не проводить слияние без прямого согласования владельца проекта.

## Правила PR

- Контроллерозависимая логика обязательно содержит явно выбранный `ControllerFamily` и разграничение `Candidate` vs реальные права записи.
- Истинные регистры/адреса и значения моделируются типами; `TMR` и `CNT` имеют состояние, у `CNT` отдельные C и R, `GSTR/GOUT` — парный байт.
- **Не** добавлять нативный `CIOPRG.LST` писатель, подключение к роботу или команду FTP/HSES на основании синтетического теста.
- Оригинальный файл не должен менять байты, кодировку, заголовки или разделы, даже если UI не умеет интерпретировать их.
- Любое новое правило адресации указывать с ревизией инструкции Yaskawa и с позитивными/негативными тестами.
- Для UI работать с тремя состояниями `TRUE/FALSE/UNKNOWN`; если данные не получены от робота через верифицированный протокол, писать **OFFLINE**.
- Коммитить Markdown, тест-кейсы, описание ограничений; не коммитить клиентские файлы, пароли, IP-адреса из производственных сетей или секреты.

## Лицензия вкладов

Исходный код MLAD предлагается на условиях [GNU GPL-3.0-only](LICENSE). Включаемые в MLAD программные изменения должны допускать распространение на этих условиях; автор вкладов должен обладать необходимыми правами на их публикацию. Не импортировать код, схемы, фирменную документацию и `CIOPRG.LST` третьих лиц без разрешения. Исходные лицензии зависимостей должны учитываться отдельно; не считать GPL автоматическим изменением лицензии сторонних библиотек. См. [docs/licensing.md](docs/licensing.ru.md).

## Community Standards и безопасная подача материалов

- Прочитайте [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.ru.md), [SECURITY.md](SECURITY.ru.md) и [ACCESSIBILITY.md](ACCESSIBILITY.ru.md).
- Новые ошибки, запросы функций и совместимость DX100/DX200/YRC1000 оформляйте через [структурированные Issues](https://github.com/uzbatsu-beep/MLAD/issues/new/choose) **только с синтетическими примерами**. Если обнаружена уязвимость, **не** раскрывайте детали публично, следуйте SECURITY.md.
- Для PR используйте [шаблон проверки](.github/PULL_REQUEST_TEMPLATE.ru.md): границы безопасности, уровень доказательности, негативные тесты, непроверенные сценарии и явное разрешение на слияние.
- Репозиторий открыт: нельзя прикладывать реальные CIOPRG.LST, IONAME.DAT, закрытые схемы, производственные IP или секреты.

## Локальная проверка

```bash
npm ci --no-audit --no-fund
npm run test:community
npm run test:security
npm run test:native
npm run test:diagnostics
npm run test:oem-reference
npm run test:graph
npm run test:advanced
npm run test:visual
npm run test:inline
npm run docs:check
npm run build
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

`npm run tauri dev` для ручной проверки окна; Windows portable preview является отдельным артефактом и не обязателен для каждого Markdown PR.

## Приёмка

В PR обязательно указывать: исходный SHA `main`, затронутые контроллеры, ссылки на Yaskawa или `UNKNOWN`, полученные автоматические тесты, ручные проверки и **что именно не проверялось**.

Матрица аппаратных тестов: [advanced_hardware_test_matrix.md](docs/advanced_hardware_test_matrix.ru.md).  
Процесс: [development_workflow.md](docs/development_workflow.ru.md).  
Первичные файлы: [controller_fixture_intake.md](docs/controller_fixture_intake.ru.md).

## Применимость тестов и статус PR

Для каждого PR указывать фактически пройденные CI, SHA и `NOT RUN`, а не подразумевать выполнение Windows UserSmoke или OEM Bench. Статусы `ManualDerived`, `SyntheticTested`, `WindowsCI`, `OEMBenchVerified` и `Authorized` независимы; [единая матрица](docs/verification_gates.ru.md). Принятые ограничения D1–D9: [engineering_decisions.md](docs/engineering_decisions.ru.md). Изменение этих решений и публикация release требуют отдельного согласия владельца.

## Разработка после PR #29

[Roadmap v3](docs/roadmap.ru.md) и [backlog PR #30–#37](docs/implementation_plan.ru.md) разделяют синтетические parser fixtures, Native Workspace navigation, переносимые annotations/sidecar, typed grammar и static analysis. Каждый PR должен указывать физический source span, уровень доказательности, negative cases, не модифицировать `CIOPRG.LST`/`IONAME.DAT` и не добавлять network/native writer разрешений. При работе с JSON учитывать [File ID/hardlink/staging guards](docs/filesystem_security_pr29.ru.md), но **не** считать TOCTOU/ACL/backup transaction закрытыми. Для Rust/Tauri изменений обязателен Windows workflow; для docs-only PR достаточно основного CI. Владелец отдельно утверждает merge и release.

## Дополнение к конфиденциальности и управлению PR (21.11.2026)

Последний Windows pre-release — `v0.5.0-rc.10-unified-offline`, а не rc.9. Старые указания релизов и baselines выше относятся к собственным датам. `UserSmoke=NOT RUN`, `OEMBench=NOT RUN` не подтверждены отдельно; подробности — [аудит Git](docs/repository_audit_2026-11-21.ru.md).

Локальные `*.mlad.json` sidecar и `*.mladproj.json` manifests могут раскрывать **конфиденциальную** информацию даже без сырых байтов `CIOPRG.LST` и `IONAME.DAT`: комментарии, относительные пути и SHA-256 способны идентифицировать инженерную среду. `.gitignore` защищает лишь от случайной индексации новых файлов, но не очищает уже отслеживаемые данные. `HSES`/`FTP`, native writer и robot deployment остаются `BLOCKED`. Защита ветки `main` сейчас требует `frontend-build`, но не обязательного `ci-gate`; Ruleset изменяет только владелец после согласования.

## Обязательный порядок разработки MLAD (04.12.2026)

Решение владельца после PR #69: постоянный регламент для всех последующих функциональных изменений и исправлений, не отдельный этап roadmap. Использовать существующие проверки, не создавать инфраструктуру ради процесса.

1. **DEV-01 — Реализация функционала.** Код продукта и положительные/отрицательные регрессионные тесты в одном целевом PR.
2. **DEV-02 — Аудит тестовых контрактов.** До отправки изменений проверить все затронутые прежние обязательства, в том числе проверки IPC, файловых границ, документации, UI и безопасности. Не ослаблять тесты ради PASS; изменение контракта должно иметь обоснование.
3. **DEV-03 — Developer Preflight.** При доступной локальной среде выполнить существующий `npm run check:ci` для runtime-изменений либо применимый документированный набор для docs-only. При невозможности выполнения явно указать LOCAL NOT RUN и причину; не выдавать план или статический просмотр за результат тестов. Использовать CI рабочей ветки через Draft PR: действующий validation запускается на pull_request к main и push в main, поэтому в этом случае открытие Draft PR служит запуском Preflight, без дублирования workflow.
4. **DEV-04 — GitHub Draft PR.** До завершения проверок статус разработки — в работе; исправлять все обнаруженные причины отказов в той же ветке. После каждого изменения проверять новый head SHA. Не предъявлять Draft PR как готовый к слиянию.
5. **DEV-05 — Quality Gate — PASS.** Для runtime: scope, frontend-build, rust-tests, windows-security и ci-gate успешно завершены на актуальном head SHA. Для docs-only: ожидаемые пропуски тяжёлых jobs разрешены только по действующему scope и при успешном ci-gate. Отказ, отмена, неожиданный пропуск, отсутствие результата или устаревший SHA блокируют Ready for review и рекомендацию merge. В PR зафиксировать SHA, ссылки CI, способ Preflight и ограничения; затем предъявить владельцу для явного согласования слияния. CI PASS не является разрешением на merge. Не изменять Ruleset или проверки безопасности без отдельного согласования.
6. **DEV-06 — Windows Preview.** Для функционального runtime PR предоставлять доступный Windows x64 артефакт из успешного CI с указанием commit SHA/build ID, чек-листом и результатом пользовательской приёмки. Для docs-only — N/A с причиной. WindowsCI не заменяет ручной UserSmoke или OEMBench: без независимого результата они NOT RUN. При найденном дефекте открыть его повторно и фиксировать результаты исправления.

Различать «код внесён», «CI PASS / готов к согласованию» и «функционально принят». Не обещать завершение или готовность без фактических доказательств. Действующие запреты CIOPRG.LST/IONAME.DAT на запись, native writer, HSES/FTP и deployment BLOCKED сохраняются.
