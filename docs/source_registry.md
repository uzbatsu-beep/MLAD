<!-- MLAD-I18N:NAV:START -->
> **Язык / Language:** [Русский / Source](source_registry.md) · [English](source_registry.en.md)
> Русская редакция: ранее EditorialPass; [исходная ревизия](https://github.com/uzbatsu-beep/MLAD/blob/2548fd4d5bc3c502f918f12bfb86dec3e848c586/docs/source_registry.md).
<!-- MLAD-I18N:NAV:END -->

> **Доказательность:** реестр ссылок и выводов из источников MLAD; редактура перевода **не** означает независимой проверки каждой редакции OEM-руководства или исполнения на контроллере. `CIOPRG.LST` и `IONAME.DAT` — только чтение; HSES/FTP/native writer/deployment — **BLOCKED**, `OEMBench=NOT RUN`.

> **Область актуальности (21.11.2026):** проверенный `main` — `9fcd11d61856c8a559d9acf3c77bd662ad814dfe`, Windows pre-release — `v0.5.0-rc.10-unified-offline`. Исторические инженерные формулировки читать вместе с [актуальным аудитом Git](repository_audit_2026-11-21.md); `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`, native writer, `HSES`/`FTP` и deployment остаются `BLOCKED`.

# Реестр первоисточников — Yaskawa Concurrent I/O / Ladder Editor

> **Статус и применимость:** документ описывает источники и подтверждённое подмножество, собранные до/по PR #21; это **не** последняя стадия всего проекта. Актуальное состояние `main` после [PR #29](https://github.com/uzbatsu-beep/MLAD/pull/29), а также отдельные уровни CI/UserSmoke/OEM приведены в [project_status.md](project_status.md). Из перечисленных источников нельзя выводить право на native writer, HSES либо подтверждённый контроллерный scan.

**Обновлено:** 18.11.2026, после объединения PR #21. Ссылки относятся к **DX100, DX200 и YRC1000**, но **не распространяются автоматически на YRC1000micro**. Руководства производителя имеют приоритет перед текстом MLAD и сторонними копиями.

| ID | Контроллер | Содержание | Подтверждение / доступ |
|---|---|---|---|
| [RE-CKI-A453](https://gab.wallawalla.edu/~ralph.stirling/classes/engr480/docs/Motoman/dx100_concurrent_io_155491-1CD.0.pdf) | DX100 | Concurrent I/O §§1–2, перечень команд | PDF автора-производителя на сервере университета; классификация дополнительно сверялась с [текстовой копией](https://www.manualzz.com/doc/84663173/yaskawa-motoman-dx100-owner-s-manual) |
| [RE-CKI-A465](https://www.motoman.com/getmedia/77390944-14FE-4715-9444-C708FE752DED/165294-1CD) | DX200 | Concurrent I/O §§1–2, §12 | Ссылка производителя из [обзора Yaskawa](https://knowledge.motoman.com/hc/en-us/articles/1500012236161-Concurrent-I-O-Overview); прямая загрузка PDF иногда ограничена; [текстовая копия](https://manualzz.com/doc/84662547/yaskawa-motoman-dx200-concurrent-i-o-owner-s-manual) |
| [RE-CKI-A467](https://www.motoman.com/getmedia/E9027AFA-478B-4F88-BC14-245CDD6D51BE/178648-1CD) | YRC1000 | Concurrent I/O §§1–2, §12 | Документ производителя из [обзора Yaskawa](https://knowledge.motoman.com/hc/en-us/articles/1500012236161-Concurrent-I-O-Overview); прямая загрузка иногда ограничена; [текстовая копия](https://manualzz.com/doc/84663174/yaskawa-motoman-yrc1000-owner-s-manual) |
| [HW1483388](https://www.motoman.com/getmedia/7DCAB851-59B3-4698-97FB-AE39E45FD106/179482-1CD) | YRC1000 | Ladder Editor на пульте, §1.3.3 семейства инструкций, §1.3.6 интерфейс заголовков | Изучен PDF производителя |
| [HW1483921](https://www.scribd.com/document/772248336/LadderEditor32YRC1000-Us) | YRC1000 PC | Ladder Editor 32 для YRC1000 | Сторонняя площадка, вспомогательный источник |
| [HW1485509](https://www.ckp.edu.pl/images/YASKAWA_Manual_SmartPendant.pdf) | YRC1000 / micro | Smart Pendant §§7, 13 | Руководство производителя на образовательном зеркале; это **не** руководство CIO options |
| [MRS55130](https://www.yumpu.com/en/document/view/3622119/users-manual-ladder-editor-32-version-12-motoman) | Старые XRC/NX100 | Ladder Editor 32 | Не использовать без дополнительного подтверждения как доказательство грамматики DX100/DX200/YRC1000 |
| [Yaskawa CIO Overview](https://knowledge.motoman.com/hc/en-us/articles/1500012236161-Concurrent-I-O-Overview) | Все | Название CIOPRG.LST, System/User Ladder, руководства по семействам | Статья производителя |
| [Yaskawa CIO editing](https://knowledge.motoman.com/hc/en-us/articles/4408446257175-Options-for-Editing-the-Concurrent-I-O-Ladder) | Все | Способы редактирования и предупреждения об опасности | Статья производителя |
| [Yaskawa `//$M` note](https://knowledge.motoman.com/hc/en-us/articles/27636724261138-Specification-of-M-header-in-CIOPRG-LST) | CIOPRG.LST | Восемь строк заголовка, M550..M489 | Статья производителя от 30.06.2025 |

## Что действительно подтверждено

1. **Классификация адресов по семействам:** таблицы главы 2 основных руководств DX100/DX200/YRC1000, дополнительно сверенные со вторичными текстовыми источниками.
2. **Примеры отдельных команд:** руководства YRC1000 Ladder Editor/Concurrent I/O и DX200 §12. Пример одной мнемоники **не** подтверждает формат полного файла.
3. **Имя файла CIOPRG.LST и разделение System/User:** обзор Concurrent I/O на сайте производителя.
4. **Раздел `//$M`:** статья производителя приводит конкретное сопоставление восьми строк с M-регистрами.

## Расширенные команды — документированное поведение и доказательства реализации

- **DX100 RE-CKI-A453 §§12.2.12–14 (печатные стр. 12-11–12-13):** `TMR` с квантованием 0,1 с и сбросом при OFF; `CNT` с независимыми C/R, счётом по OFF→ON и приоритетом сброса; `GSTR/GOUT` — парные 8-битные операции. Текущее значение M000..559, уставка M000..999 либо 0..65535.
- **DX200 RE-CKI-A465 §§12.2.12–14 (печатные стр. 12-12–12-14):** соответствующие формы и принципы отдельно сверены с текстом руководства DX200.
- **YRC1000 RE-CKI-A467 §§12.2.12–14 (печатные стр. 12-12–12-15):** соответствующие формы и принципы отдельно сверены с текстом руководства YRC1000.
- **Ошибки 4040/4100/4150/4220/4230** сверены с официальными страницами ошибок DX100/DX200/YRC1000. Код 4220 касается **общего** лимита TMR/CNT/арифметических инструкций (свыше 100).
- **Не подтверждены:** полная грамматика CIOPRG-файла, эквивалентность scan, управление физическими I/O, особенности установленных опций/firmware, время обновления параметров и приёмка контроллером **любого** файла, записанного MLAD. Сериализатор изменённого `CIOPRG.LST` не реализован.
- Реализация: [контракт advanced-инструкций](advanced_blocks.md); [ещё не выполненная матрица стендовых проверок](advanced_hardware_test_matrix.md).

## Что ещё не подтверждено — необходимые доказательства

- Полные неизменённые экспорты `CIOPRG.LST` для DX100, DX200 и YRC1000 с вариантами систем/опций: установить все разделители, точные байты заголовка, комментарии и кодировки.
- Проверка полученных файлов штатным Ladder Editor 32 при сохранении системной области.
- Ограничения типов назначений для **всех** мнемоник в сочетаниях моделей и прошивок.
- Специфичный для протокола HSES обмен и процедуры передачи файлов. **Этот документ не разрешает deployment.**

### Обращение с контроллерными образцами

Не добавлять в публичные коммиты клиентский Ladder, производственные конфигурации и сетевые учётные данные. Хранить разрешённые golden fixtures приватно с контролем доступа; публиковать только минимальные синтетические фрагменты и только при наличии прав. Для воспроизводимости фиксировать руководство производителя и редакцию, версию ПО, тип приложения и SHA-256 исходного файла.

## Уровни подтверждения и необходимые доказательства после PR #8

- **MANUAL:** номер документа, раздел, семейство и типы операндов **по руководству**. Это **не** 100% доказательство совместимости исполняемого `CIOPRG.LST`.
- **SOURCE / TEST:** Rust/TypeScript-код и CI подтверждают реализованное поведение **на синтетических данных**, но не заменяют проверки оригинала и физического scan.
- **REAL FILE:** хешированная оригинальная копия с model/firmware/application и результатом OEM Ladder Editor. **В открытом репозитории пока нет таких golden fixtures.**
- **BENCH:** воспроизводимые измерения DX100/DX200/YRC1000 с протоколом, допуском, кейсами и результатами OEM. **В репозитории пока нет таких результатов.**
- **UNVERIFIED:** HSES framing/command map, полная грамматика CIOPRG, System/User boundaries, аппаратные семантические нюансы и native deployment. Нельзя превращать догадки в контроллерный writer.

См. [architecture.md](architecture.md), [controller_fixture_intake.md](controller_fixture_intake.md), [development_workflow.md](development_workflow.md).

## Источники для PR #45 — расширение только документально описанных форм

PR #45 сравнен с **Yaskawa Motoman YRC1000 OPTIONS INSTRUCTIONS FOR CONCURRENT I/O R12 (178648-1CD / RE-CKI-A467)**: [официальный указатель OEM](https://knowledge.motoman.com/hc/en-us/articles/40670912825362-YRC1000-OPTIONS-INSTRUCTIONS-FOR-CONCURRENT-I-O-R12), [доступный текст раздела 12.2 (третья сторона)](https://www.manualzz.com/doc/84663174/yaskawa-motoman-yrc1000-owner-s-manual). Сверка основана на таблицах форматов (§§12.2.15–16, 19–23, 25–28, 31–34), а не на выдуманном синтаксисе PLC. Подробная ролевая матрица — [typed_opcode_grammar.md](typed_opcode_grammar.md).

**Документально подтверждённые формы:** `MUL`, `DIV`, `MOD`, `BIN`, `BCD`, `WAND`, `WOR`, `WXOR`, `WNOT`, `ROL`, `ROR`, `BMOV`, `CMP`, `PLS`, `PLF`. Текстовая копия руководства не означает авторизации OEM. Ошибки/опечатки воспроизведения (например, ROR example: строка `ROL`) не превращать в дополнительные варианты парсера. Сам формат операции определяется строкой **Format** каждого подраздела, а не ошибкой примера. Семейная проверка DX100/DX200 для этих новых инструкций — **UNVERIFIED**, требуется отдельное сопоставление с их ревизиями; YRC1000 конкретный firmware **UNVERIFIED**.

**Уровни:** `MANUAL: documented operand shape` → `SYNTHETIC: positive/negative parser tests` → `WindowsCI` → `UserSmoke` → `OEMBench`; переходы не автоматические. `UserSmoke=NOT RUN`, `OEMBench=NOT RUN`. Нативные `CIOPRG.LST`/`IONAME.DAT` read-only; HSES/FTP/native writer/deployment **BLOCKED**.
