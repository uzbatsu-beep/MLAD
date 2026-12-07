#!/usr/bin/env python3
"""Editorial safety terminology pass for generated RU/EN Markdown drafts.

This is intentionally conservative: it does not rewrite any source .md or
assert that machine translation has undergone full human-language review.
"""
from __future__ import annotations
from pathlib import Path
from i18n_translate import ROOT, sources, localized

EN_FIXES={
    "PR #1#29":"PR #1–#29",
    "Controller card/firmware":"Controller mapping/firmware",
    "**Date of introduction: **":"**Effective date:**",
    "**Region:**":"**Scope:**",
    "No mode allows downloading programs to the robot":"No mode permits uploading or deploying programs to a robot controller",
    "Bypass immutability":"Byte-for-byte immutability",
    "BYPASS immutability":"Byte-for-byte immutability",
    "HSES/FTPLive":"HSES/FTP, live",
    "FTP/HSESRobot":"FTP/HSES, robot",
    "wood, page source":"navigation tree, paginated source text",
    "wood,":"navigation tree,",
    "The latest release released by Windows":"The latest published Windows release",
    "documentary updating":"documentation update",
    "Documentary updating":"Documentation update",
    "hand-held WebView2/OEM bench":"manual WebView2 smoke test / OEM bench",
    "HSES/FTP runtime remote":"HSES/FTP runtime removed",
    "Remote compiled HSES/FTP runtime":"Compiled HSES/FTP runtime removed",
    "Policy | Politics":"Policy | Policy",
    "| Component | Politics |":"| Component | Policy |",
    "| Actual `main` |":"| Current `main` |",
    "It means that the whole project stopped at PR #21.":
        "This does **not** mean the entire project stopped at PR #21.",
    "It means that the whole project stopped at PR #21":
        "This does **not** mean the entire project stopped at PR #21",
}
SAFETY={
"ru":("> **Контрольные ограничения MLAD:** `CIOPRG.LST` и `IONAME.DAT` — "
      "строго **только чтение**. FTP/HSES, live I/O, native writer и загрузка "
      "в контроллер — **BLOCKED (запрещены)**. `WindowsCI` не заменяет "
      "`UserSmoke=NOT RUN` и `OEMBench=NOT RUN`; машинный перевод должен быть "
      "сверен с исходным документом и документацией Yaskawa."),
"en":("> **MLAD safety invariants:** `CIOPRG.LST` and `IONAME.DAT` are strictly "
      "**read-only**. FTP/HSES, live I/O, native writer and robot deployment "
      "remain **BLOCKED**. Passing `WindowsCI` does **not** imply "
      "`UserSmoke=PASS` or `OEMBenchVerified`: both remain **NOT RUN** "
      "unless independently documented. Machine translation requires source "
      "and Yaskawa manual review.")
}
def apply(path,language):
    text=path.read_text(encoding="utf-8")
    # Never overwrite a reviewed companion with a mechanical editorial pass.
    if "MLAD-I18N:EDITORIAL" in text:
        return
    fixes=EN_FIXES
    for old,new in fixes.items():
        text=text.replace(old,new)
    lines=text.splitlines()
    if not any("MLAD safety invariants" in s or "Контрольные ограничения MLAD" in s for s in lines[:12]):
        index=next((i for i,line in enumerate(lines)
                    if line.startswith("> **Translation review / Проверка:**")),None)
        if index is not None:
            lines.insert(index+1, SAFETY[language])
            text="\n".join(lines)+("\n" if text.endswith("\n") else "")
    path.write_text(text.replace("`",chr(96)),encoding="utf-8")
def main():
    count=0
    for src in sources():
        for lang in ("en",):
            apply(ROOT/localized(src,lang),lang)
            count+=1
    print(f"Applied consistent engineering safety and terminology to {count} translated Markdown companions.")
if __name__=="__main__":main()
