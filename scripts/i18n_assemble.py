#!/usr/bin/env python3
"""Install new English drafts from staging without overwriting maintained translations."""
from __future__ import annotations
import hashlib
import json
import shutil
from i18n_translate import sources, localized, strip_nav, NAV_START, NAV_END, ROOT


def main():
    stage = ROOT / "_i18n_staging"
    manifests = {}
    for path in sorted(stage.glob("_manifest_shard_*.json")):
        for item in json.loads(path.read_text(encoding="utf-8")):
            name = item["source"]
            if name in manifests:
                raise SystemExit(f"Duplicate manifest entry: {name}")
            manifests[name] = item["sha256"]
    pending = []
    for original in sources():
        dest = ROOT / localized(original, "en")
        if dest.exists():
            continue
        generated = stage / localized(original, "en")
        text = strip_nav((ROOT / original).read_text(encoding="utf-8"))
        if manifests.get(original.as_posix()) != hashlib.sha256(text.encode()).hexdigest():
            raise SystemExit(f"Missing or stale source hash: {original}")
        if not generated.is_file() or generated.stat().st_size < 100:
            raise SystemExit(f"Missing companion {generated}")
        pending.append((original, dest, generated, text))
    for original, dest, generated, text in pending:
        shutil.copyfile(generated, dest)
        path = ROOT / original
        if NAV_START not in path.read_text(encoding="utf-8"):
            nav = (f"{NAV_START}\n"
                   f"> **Язык / Language:** [Русский / Source]({original.name}) · [English]({dest.name})\n"
                   f"{NAV_END}\n\n")
            path.write_text(nav + text, encoding="utf-8")
    print(f"Installed {len(pending)} new English drafts. Existing translations untouched; update the review register before committing.")


if __name__ == "__main__":
    main()
