"""Build matching Marketplace and manual ZIPs from the same runtime files."""

import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path("custom_components/zen_baan")
ASSET = "zen_baan.zip"


def check_release():
    """Fail before packaging if the release sources disagree."""
    manifest = json.loads((ROOT / "manifest.json").read_text())
    version = manifest["version"]
    lock = json.loads(Path("package-lock.json").read_text())
    package = json.loads(Path("package.json").read_text())
    hacs = json.loads(Path("hacs.json").read_text())
    if not re.fullmatch(r"(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}", version):
        raise ValueError("Expected a stable X.Y.Z release")
    if (
        not version
        == package["version"]
        == lock["version"]
        == lock["packages"][""]["version"]
    ):
        raise ValueError("Version mismatch in manifest, package or lockfile")
    if (
        manifest["domain"] != ROOT.name
        or hacs.get("filename") != ASSET
        or hacs.get("zip_release") is not True
    ):
        raise ValueError("Check the integration domain and Marketplace ZIP settings")
    return version


def runtime_files():
    """Keep development files, examples and home assets out of each installer."""
    for pattern in (
        "LICENSE",
        "*.py",
        "manifest.json",
        "translations/*.json",
        "brand/*.png",
        "www/*.js",
    ):
        for path in sorted(ROOT.glob(pattern)):
            if not path.is_file() or path.is_symlink() or path.parent.is_symlink():
                raise ValueError(f"Unexpected file in the integration: {path}")
            yield path


def package(destination, *, marketplace=False):
    """Marketplace extracts inside the component. Manual users extract in /config."""
    files = list(runtime_files())
    for required in (
        "LICENSE",
        "__init__.py",
        "assets.py",
        "clips.py",
        "config_flow.py",
        "manifest.json",
        "translations/en.json",
        "brand/icon.png",
        "www/zen-baan.js",
    ):
        if ROOT / required not in files:
            raise FileNotFoundError(ROOT / required)
    for path in files:
        if path.suffix == ".js":
            for module in re.findall(r"""["']\./([\w-]+\.js)["']""", path.read_text()):
                if path.with_name(module) not in files:
                    raise FileNotFoundError(module)
    with ZipFile(destination, "w", ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, path.relative_to(ROOT) if marketplace else path)


if __name__ == "__main__":
    print("Zen Baan", check_release())
    package(ASSET, marketplace=True)
    package("zen-baan.zip")
