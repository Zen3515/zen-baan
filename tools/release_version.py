"""Apply a vYYYY.M.PATCH Git tag to a disposable release checkout."""

import argparse
import json
import re
from pathlib import Path
from zipfile import ZipFile

MANIFEST = Path("custom_components/zen_baan/manifest.json")


def version_from_tag(tag: str) -> str:
    """Return a calendar version accepted by Home Assistant and npm."""
    match = re.fullmatch(
        r"v([1-9][0-9]{3})\.(0?[1-9]|1[0-2])\.(0|[1-9][0-9]*)", tag
    )
    if not match:
        raise ValueError("Expected vYYYY.M.PATCH, e.g. v2027.1.1 or v2027.01.1")
    year, month, patch = match.groups()
    return f"{year}.{int(month)}.{patch}"


def apply_tag(tag: str) -> None:
    """Keep the package versions in sync without touching dependency versions."""
    version = version_from_tag(tag)
    files = (MANIFEST, Path("package.json"), Path("package-lock.json"))
    data = {path: json.loads(path.read_text(encoding="utf-8")) for path in files}
    data[Path("package-lock.json")]["packages"][""]["version"] = version
    for path, document in data.items():
        document["version"] = version
        path.write_text(
            json.dumps(document, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )


def verify_archives(tag: str) -> None:
    """Check the actual Marketplace and manual downloads before upload."""
    version = version_from_tag(tag)
    for name, member in (
        ("zen_baan.zip", "manifest.json"),
        ("zen-baan.zip", MANIFEST.as_posix()),
    ):
        with ZipFile(name) as archive:
            if json.loads(archive.read(member))["version"] != version:
                raise ValueError(f"{name} must contain version {version}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag")
    parser.add_argument("--verify-archives", action="store_true")
    args = parser.parse_args()
    try:
        if args.verify_archives:
            verify_archives(args.tag)
        else:
            apply_tag(args.tag)
        print(f"Zen Baan {version_from_tag(args.tag)}")
    except ValueError as exc:
        parser.error(str(exc))
