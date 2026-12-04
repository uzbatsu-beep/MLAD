<!-- MLAD-I18N:EDITORIAL:restored 2026-11-19 from predominantly Russian original -->
> **Язык / Language:** [Русский](development_workflow.ru.md) · [English](development_workflow.en.md) · [Исходный текст / Original](development_workflow.md)
>
> **Примечание:** перевод не заменяет исходную спецификацию; русскоязычный оригинал сохранён без машинного искажения. / Technical source fidelity retained; OEM verification remains independent.

> **Действующий архитектурный/процессный контекст (21.11.2026):** `main` `9fcd11d61856c8a559d9acf3c77bd662ad814dfe`, Windows pre-release `v0.5.0-rc.10-unified-offline`. Native `CIOPRG.LST` и `IONAME.DAT` неизменяемы; `*.mlad.json` и `*.mladproj.json` — отдельные метаданные. `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`; `HSES`/`FTP`/native writer/deploy `BLOCKED`. [Аудит Git](repository_audit_2026-11-21.ru.md); прежние этапы ниже исторические.

# Процесс разработки, тестирования и релизов MLAD

**Актуализация:** 18.11.2026; `main` @ `f85ddfcce3063dd087425be981a9d2b7a16d6309`, PR #1–#29 merged, [Linux CI SUCCESS](https://github.com/uzbatsu-beep/MLAD/actions/runs/44373759454) и [Windows CI SUCCESS](https://github.com/uzbatsu-beep/MLAD/actions/runs/44373759621). Последний опубликованный rc.9 — до PR #24–#29. Новый план — [roadmap v3](roadmap.ru.md); docs PR #30 не расширяет runtime.

## 1. Git и изменение функций

1. Основание — проверенный текущий `main`; каждый этап разработки и документации идёт в **отдельной ветке** и PR.
2. Не сливать PR без явного решения владельца проекта; рабочая ветка с ошибками CI не считается принятой.
3. Разделять по scope: `compiler/` Rust, `src/ladder/` чистые frontend модели, `src/components/` визуализация, `docs/` доказательства/контракты.
4. Новый оператор требует test matrix: controller family, operands, диапазоны, права классов памяти, реальные vendor evidence, негативные тесты, fail-closed поведение.
5. Перед изменением архитектуры контроллера согласовывать System/User boundaries; включение аппаратной связи и native writer — **отдельные решения и отдельные PR**.
6. Запрещать регрессии: исходный `CIOPRG.LST` не изменяется от просмотра; редактирование JSON никогда не ведёт к FTP/HSES.

7. Для публичного Issue используйте формы Bug Report, Feature Request, Controller Compatibility в [ISSUE_TEMPLATE](../.github/ISSUE_TEMPLATE); настоящие программы роботов и secrets запрещены. Для уязвимостей — [SECURITY.md](../SECURITY.ru.md) и приватный канал, если он доступен. Для PR — [PULL_REQUEST_TEMPLATE.md](../.github/PULL_REQUEST_TEMPLATE.ru.md).

## 2. Команды локальной проверки

Рекомендуемая среда CI: Node.js 22, npm 10 (lockfile v3), стабильный Rust, Tauri v2 prerequisites, Windows MSVC для выпуска Windows. Перед разработкой выполнить `npm ci`: оно использует отслеживаемый в Git `package-lock.json`; обновлять зависимости — только осознанным изменением `package.json` вместе с lockfile.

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

Для локального GUI: `npm run tauri dev`. Проверять ручным сценарием сохранение/загрузку JSON, размеры окна и двойной щелчок по SVG, состояние UNKNOWN, запрет HSES/FTP и неизменность исходного LST.

Документационная проверка `npm run docs:check` отдельно проверяет относительные ссылки и исторические escaped newline-подстановки; **она не проверяет фактическую доступность внешних ссылок или их достоверность**.

`MLAD validation` запускается на PR в `main` и после push в `main`: использует `npm ci --no-audit --no-fund`, проверяет неизменность lockfile после установки, выполняет Rust-тесты (Ubuntu), frontend тесты, проверку типов и Vite build. Прогон Windows/MSVC выполняется **отдельным** workflow, а не каждым PR. Полный список тестов зависит от конкретного workflow — проверять YAML и commit SHA.

## 3. Quality gates

| Gate | Требование |
|---|---|
| Q0 / Provenance | Основная ветка и SHA PR зафиксированы |
| Q1 / Build | TypeScript, Vite, Rust unit tests успешны на HEAD |
| Q2 / Semantics | Новые инструкции имеют источники Yaskawa, тесты границ и диагностик |
| Q3 / Safety | Отсутствует обход запрета CIOPRG write, FTP/HSES; JSON форматы изолированы |
| Q4 / Regression | Проводка AND/OR, NC, TMR/CNT C/R, GSTR/GOUT, Undo/Redo проверены |
| Q5 / Windows | Для Windows-сборки: MSVC/Tauri build, runtime WebView2 и ручной UI smoke test |
| Q6 / Hardware | **Отдельная** программа испытаний и разрешение; CI не закрывает этот gate |

При отклонении по Q2/Q3/Q6 нельзя объявлять прошедший CI «готовностью к загрузке на робот».

## 4. Реальный статус релизных workflow на 18.11.2026

- [`validation.yml`](../.github/workflows/validation.yml) — действующий Ubuntu pipeline: Rust tests, npm ci с lockfile, безопасность, Native Workspace, diagnostics, OEM справка, графика, TypeScript/Vite и docs-check. Последний `main` [SUCCESS](https://github.com/uzbatsu-beep/MLAD/actions/runs/44166354563).
- [`windows-oem-reference-rc9.yml`](../.github/workflow-archive/windows-oem-reference-rc9.yml) — последний проверенный Windows x64 NSIS/portable/source/SHA256 pipeline. [RC9 SUCCESS](https://github.com/uzbatsu-beep/MLAD/actions/runs/44162078155), [релиз опубликован](https://github.com/uzbatsu-beep/MLAD/releases/tag/v0.5.0-rc.9-oem-reference).
- Исторические Windows workflows `windows-bench-rc.yml`, `windows-ui-preview.yml` и `windows-*-rc[2-8].yml` привязаны к исходным branch/tag и **не** автоматически пересобирают старые версии. Для нового RC нужен отдельный tag/branch и запрет перезаписи существующего релиза.
- `package-lock.json` (v3) и `Cargo.lock` отслеживаются в Git; npm 22/CI через `npm ci`; Rust использует `cargo test --locked`. Это не битовая воспроизводимость Windows EXE и не аппаратная верификация.
- Для выпуска: проверить Windows MSVC, portable ZIP, NSIS, source archive, SHA256SUMS, GPL/third-party notices, WebView2 и отдельный ручной Windows smoke. **Ни один GitHub workflow не закрывает OEM bench gate.**

## 5. Версионирование документации

- Фиксировать `as of` дату, commit/PR при изменении статуса.
- Исторический release note не «переписывать» под новую версию; дополнять внешней ссылкой на `main` и changelog.
- Документация определяет возможности только вместе с кодом и тестами; при противоречии проверять исходный Rust/TypeScript.
- Источники vendor: фиксировать семейство и точную ревизию руководства, не выводить из примера полную грамматику и права записи.

См. [CONTRIBUTING.md](../CONTRIBUTING.ru.md) и [контроллерные фикстуры](controller_fixture_intake.ru.md).


## 6. Проверка безопасного сохранения JSON (PR #24 merged)

Новый staged writer тестируется Rust-модулем `draft_io.rs`, а `test:security` дополнительно запрещает прямую запись JSON из Tauri handlers. Для приёмки нужны: новый/существующий черновик, предыдущая `*.bak`, oversized input, прямая symlink, ошибка создания/замены и проверка неизменности оригинальных `CIOPRG.LST`/`IONAME.DAT`. Rust CI на Linux **не доказывает** идентичное поведение замены на Windows; до выпуска нужен Windows smoke с закрытым WebView2 и открытым JSON-файлом. Действующие угрозы CSP, parent symlink/races и backup transaction остались за рамками этого PR.


## 7. PR #25 — CSP и защита пути (merged)

Перед выпуском проверить синтаксис CSP через `npm run test:security`, `cargo test --locked`, сборку Windows Tauri, запуск WebView2, проверку системного Open dialog, визуальных Ladder/TMR панелей, локального редактирования JSON и отсутствие blocked Tauri IPC. Нормальные символические ссылки предков сознательно отвергаются для уменьшения риска: пользователь должен выбирать **прямой путь к обычной копии файла**. Тесты не устраняют filesystem TOCTOU; отдельный review directory-handle/Windows reparse остаётся.

## 8. PR #26 — guarded reads / JSON conflict guard (merged)

Проверки identity/reparse ограничивают ошибки подмены между путём и открытым дескриптором; JSON-писатель отказывает при обнаруженном конкурентном изменении. Автоматические Linux/Windows CI пройдены, но не устраняют финальное окно `check→rename`, reparse/ACL/power-loss edge cases и не являются ручной Windows приёмкой. [Guarded I/O](guarded_io_review.ru.md).

## 9. Единый checklist новых PR

При планировании следовать [implementation_plan.md](implementation_plan.ru.md), после каждой функциональной доработки заполнять [verification_gates.md](verification_gates.ru.md), согласованные запреты сверять с [engineering_decisions.md](engineering_decisions.ru.md). Результаты CI привязывать к **точному head SHA**. Для документационного PR Windows/hardware — `NOT RUN (docs-only)`; для функционального Windows PR требуются тесты на Tauri runner, а перед пользовательским релизом — ручной smoke. Ни один этап не снимает запрет на HSES/FTP, native writer или deployment.

## 10. Защита ветки main — организационный gate

На момент проверки 18.11.2026 GitHub сообщает `main.protected=false`. Следовательно, правило «не сливать без согласования» пока является **процессным**, а не гарантированным репозиторным барьером. Владелец может отдельно настроить GitHub Ruleset / Branch Protection: обязательные `frontend-build` и `rust-tests`, актуальность проверок на head SHA, запрет прямых push в `main` для обычной разработки, требование review и отключение обхода/auto-merge, насколько допускает тариф и роли. **Настройки не изменены данным PR.** При включении правил сверить точные имена checks и исключить ложное блокирование служебных релизных workflow.

## 11. PR #28 — повторяемые Windows regression tests и UserSmoke

[Новый workflow](../.github/workflows/windows-security-acceptance.yml) выполняет автоматические Node/Rust Windows тесты, Tauri `--no-bundle` production сборку и выдаёт **временный unsigned non-release** artifact с SHA-256 и evidence. [PowerShell harness](../scripts/windows-acceptance.ps1) готовит/проверяет только синтетические `CIOPRG.LST`/`IONAME.DAT`. Отдельный [Windows manual acceptance protocol](windows_acceptance_pr28.ru.md) фиксирует WIN-01…WIN-12; запуск GitHub Actions не заменяет ручной тест WebView2. Новые Windows negative tests не расширяют разрешения Tauri и не включают native write/HSES/FTP. [Verification gates](verification_gates.ru.md).

## 12. PR #29 — filesystem security: новые regression gates

Rust JSON reader/writer использует байты **и** identity открытого дескриптора при записи, а также отдельный hardlink check и checksum staged file. Перечень ограничений и конфликтных сценариев: [filesystem_security_pr29.md](filesystem_security_pr29.ru.md). В Windows regression workflow требуется перечисление/исполнение новых тестов на реальной Windows NTFS, затем unsigned non-release Tauri EXE. **PR #29 merged** в `main`; [main Windows CI SUCCESS](https://github.com/uzbatsu-beep/MLAD/actions/runs/44373759621). Это не новый опубликованный release или пользовательский smoke. Directory-handle/TOCTOU/ACL/backup transaction остаются отдельными security-review темами.

## 13. Действующая схема PR #30–#37

1. [Документационный baseline](implementation_plan.ru.md) (docs-only), затем synthetic native parser fixtures и Native Workspace UX в отдельных PR; parallel private OEM intake не публикуется.
2. Перед вводом новых editable форматов (sidecar) проверять path/ACL/TOCTOU из [PR #29 threat review](filesystem_security_pr29.ru.md), не опираться только на unit-tests.
3. Каждый технический PR требует безопасности + функциональных Rust/Node тестов, `npm ci`, `npm run docs:check`, Linux CI и отдельного Windows CI при изменении filesystem/Tauri; только точный PR HEAD SHA считается проверенным.
4. Указанное в UI `OFFLINE` не заменяет доказательства OEM scan и не даёт сетевого разрешения; HSES, native writer, deployment заблокированы.
5. Выпуск 0.6.x возможен **только после** самостоятельного [Windows UserSmoke](windows_acceptance_pr28.ru.md), legal/source assets и согласования владельца. CI не подменяет UserSmoke.
6. `main` на момент последней проверки возвращал GitHub `protected=false`; рекомендуется отдельное включение Ruleset/Branch Protection (выполняет владелец). До его внедрения придерживаться обязательного ручного review и запрета merge без согласия.

**Сверка 19.11.2026, после объединения PR #37 (исторические даты предыдущих разделов сохраняются):** ветка `main` защищена активным GitHub Ruleset `MLAD — main branch protection`; автоматическое удаление веток после слияния включено. PR #37 добавил постоянный итоговый статус `ci-gate`: для изменений только документации должны успешно завершиться проверки Markdown, безопасности и моделей, а тяжёлые Rust/Windows jobs — иметь ожидаемый статус skipped; для изменений приложения обязательны успешные `frontend-build`, `rust-tests` и Windows NTFS/Tauri через `workflow_call`. При ошибке, отмене или неожиданном пропуске `ci-gate` должен возвращать отказ. На момент сверки Ruleset **по-прежнему требует `frontend-build`, а не `ci-gate`**; переключение обязательного статуса выполняется владельцем отдельно после подтверждения обоих сценариев. GitHub Actions **не** заменяет ручные `UserSmoke=NOT RUN` и `OEMBench=NOT RUN`. Два запуска очистки объединённых веток были в режиме `dry-run`; для реального удаления требуется отдельный подтверждённый запуск `delete`. Исторические Windows release workflows и workflows переводов следует архивировать лишь после проверки ссылок и воспроизводимости релизов.

## 14. Developer Preflight — ENG-03

Единые команды из корня репозитория (Node.js 24.22.3, Python 3, Rust/Tauri prerequisites):

```bash
npm run check:docs
npm test
npm run check
npm run check:ci
npm run check:quality
```

Документы; модельные и контрактные тесты; frontend проверка; полная локальная последовательность с npm ci и Rust; отдельный fmt/clippy baseline соответственно. Проверки выполняются последовательно, первая ошибка блокирует дальнейшие шаги. Windows UserSmoke, NTFS acceptance и OEMBench остаются независимыми. Форматирование/lint не становятся обязательным gate до устранения существующего baseline. MLAD_PYTHON может задавать путь к Python. План без выполнения: `node scripts/developer-preflight.mjs ci --plan`. CI тестирует контракт через test:community. Не запускать параллельно на изменяемом рабочем дереве.

## 15. ENG-03.B — модернизация frontend toolchain

Решение владельца: Vite 8.4.x, Rolldown/Oxc, Node 22 и 24 LTS, переход на 24 только после приёмки, benchmark, dev-server hardening. Продолжение после уже слитого PR #56 — Draft PR #57. Vite 8.4.0 и plugin-react 6.3.0 разрешены npm на Node 22.23.5 в run 46264071542; прямые прикладные зависимости, TypeScript 5.9.3 и Tauri неизменны. Старый lock — 182 записи, новый — 120; esbuild отсутствует. Текущая основная версия Node фиксируется в .node-version; матрица проверяет 22.23.5 и 24.22.3. Не менять целевой Node до успешной приёмки. Сохраняются browser targets chrome105/safari13, порт 5173, dist, Tauri CSP и офлайн-границы. В dev-server включены loopback, Host allowlist, extended fs strict, deny native/draft data, отключён publicDir (в проекте нет public assets). Проверка HTTP/WS, синтетического файла вне root и native-файла, HMR protocol update не заменяет визуальный Windows UserSmoke. Benchmark на одном runner сравнивает immutable main c6c7a332a6d5ffd32ed62a8625645fd6e8d9cb9e и кандидат, JSON wall time, dist, JS/CSS, dev startup, Windows EXE; GNU time peak RSS на Linux, Windows RSS не измеряется. Установка с отдельным пустым npm cache, два build подряд (не гарантирует холодный OS cache). Для обеих версий используется одинаковый изолированный CLI/HTTP startup benchmark; HMR и hardening — отдельные протокольные проверки кандидата. Результаты CI не считать пройденными до проверки final SHA. OEMBench=NOT RUN, UserSmoke=NOT RUN. Не публиковать релиз и не сливать без отдельного согласия.

Сверка Windows 29.11.2026: первоначальный тест FT-12 получил HTTP 200 вместо 403 для временного файла вне root (run 46264701507, job 141351957796). Vite raw-fs на Windows удаляет букву диска; системный temp может находиться на другом томе. Исправлен эксперимент: существующий sibling на том же томе, positive control реального разрешённого файла через raw-fs, Accept text/plain, явная проверка отсутствия содержимого и обязательный 403 для существующего внешнего файла и native fixture. Не считать отсутствие раскрытия доказанным для прежнего запроса; проверка повторяется. Настройки fs.strict, allow, deny и CSP не ослаблены. Межтомовые пути этим тестом не подтверждаются.

### 15.1. Итоговая приёмка ENG-03.B и выбор Node LTS

29.11.2026 PR #57 слит: head b1b50855d1233c6dc7b1d56fe6c13d66877909f1, merge 219fbb5a6183ac81db5a4666af020de5efb55d09. Validation 46265747535, Dependency Evidence 46265747565 и матрица 46265747526 — SUCCESS. Linux Node 22.23.5 и 24.22.3, Windows Node 24.22.3 прошли; same-volume raw-fs positive control, 403/no content, HMR PASS. npm и RustSec: 0 vulnerabilities на проверенном срезе; предупреждения RustSec и юридическая сверка — ENG-03.C/D. Основной pin переводится на 24.22.3 отдельным PR; его финальный CI ещё требуется. Node 22 остаётся в сравнительной матрице, не основной целевой средой.

Windows baseline: run 46265747526, job 141355207473, Windows Server 2022, 4 CPU, Node 24.22.3, npm 11.19.1, chrome105. Старый срез c6c7a332a6d5ffd32ed62a8625645fd6e8d9cb9e, кандидат checkout merge 467b88217dedd309bd256bffe86bc0176a8e59de. Сырые отчёты: [Actions](https://github.com/uzbatsu-beep/MLAD/actions/runs/46265747526).

| Metric | Vite 5 | Vite 8 |
| --- | ---: | ---: |
| npm ci empty cache, ms | 10682.37 | 4960.65 |
| frontend cold, ms | 6381.13 | 4026.65 |
| frontend warm, ms | 5254.94 | 3439.70 |
| HTTP ready, ms | 731.68 | 531.52 |
| Entry ready, ms | 985.95 | 538.93 |
| Tauri EXE build, ms | 252963.50 | 220845.79 |
| dist, bytes | 307782 | 303705 |
| JS, bytes | 295359 | 292133 |
| CSS, bytes | 11353 | 10901 |
| EXE, bytes | 5428736 | 5426688 |

Одна пара измерений, не статистический baseline распределения. Cargo-кэш и порядок сборок влияют на EXE build; Windows RSS не измерялся. Межтомовой доступ не проверен. UserSmoke=NOT RUN, OEMBench=NOT RUN. Не считать новую функциональность UI реализованной; релиз не публиковать без отдельного решения.

## Обязательный порядок разработки MLAD (04.12.2026)

Решение владельца после PR #69: постоянный регламент для всех последующих функциональных изменений и исправлений, не отдельный этап roadmap. Использовать существующие проверки, не создавать инфраструктуру ради процесса.

1. **DEV-01 — Реализация функционала.** Код продукта и положительные/отрицательные регрессионные тесты в одном целевом PR.
2. **DEV-02 — Аудит тестовых контрактов.** До отправки изменений проверить все затронутые прежние обязательства, в том числе проверки IPC, файловых границ, документации, UI и безопасности. Не ослаблять тесты ради PASS; изменение контракта должно иметь обоснование.
3. **DEV-03 — Developer Preflight.** При доступной локальной среде выполнить существующий `npm run check:ci` для runtime-изменений либо применимый документированный набор для docs-only. При невозможности выполнения явно указать LOCAL NOT RUN и причину; не выдавать план или статический просмотр за результат тестов. Использовать CI рабочей ветки через Draft PR: действующий validation запускается на pull_request к main и push в main, поэтому в этом случае открытие Draft PR служит запуском Preflight, без дублирования workflow.
4. **DEV-04 — GitHub Draft PR.** До завершения проверок статус разработки — в работе; исправлять все обнаруженные причины отказов в той же ветке. После каждого изменения проверять новый head SHA. Не предъявлять Draft PR как готовый к слиянию.
5. **DEV-05 — Quality Gate — PASS.** Для runtime: scope, frontend-build, rust-tests, windows-security и ci-gate успешно завершены на актуальном head SHA. Для docs-only: ожидаемые пропуски тяжёлых jobs разрешены только по действующему scope и при успешном ci-gate. Отказ, отмена, неожиданный пропуск, отсутствие результата или устаревший SHA блокируют Ready for review и рекомендацию merge. В PR зафиксировать SHA, ссылки CI, способ Preflight и ограничения; затем предъявить владельцу для явного согласования слияния. CI PASS не является разрешением на merge. Не изменять Ruleset или проверки безопасности без отдельного согласования.
6. **DEV-06 — Windows Preview.** Для функционального runtime PR предоставлять доступный Windows x64 артефакт из успешного CI с указанием commit SHA/build ID, чек-листом и результатом пользовательской приёмки. Для docs-only — N/A с причиной. WindowsCI не заменяет ручной UserSmoke или OEMBench: без независимого результата они NOT RUN. При найденном дефекте открыть его повторно и фиксировать результаты исправления.

Различать «код внесён», «CI PASS / готов к согласованию» и «функционально принят». Не обещать завершение или готовность без фактических доказательств. Действующие запреты CIOPRG.LST/IONAME.DAT на запись, native writer, HSES/FTP и deployment BLOCKED сохраняются.
