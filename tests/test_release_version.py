"""Exercise calendar tags in an isolated copy of the package metadata."""

import json
from pathlib import Path
from zipfile import ZipFile

import pytest

from tools.release_version import MANIFEST, apply_tag, verify_archives, version_from_tag


@pytest.mark.parametrize("tag", ["v2026.12.1", "v2027.1.0", "v2027.9.123"])
def test_release_tag(tag):
    assert version_from_tag(tag) == tag[1:]


@pytest.mark.parametrize(
    "tag",
    [
        "2026.12.1",
        "v0.7.0",
        "v2026.0.1",
        "v2026.13.1",
        "v2026.03.1",
        "v2026.1.02",
        "v2026.12",
        "v2026.12.1-rc.1",
    ],
)
def test_reject_invalid_tag(tag):
    with pytest.raises(ValueError, match="vYYYY.M.PATCH"):
        version_from_tag(tag)


def test_apply_and_verify(tmp_path, monkeypatch):
    files = (MANIFEST, Path("package.json"), Path("package-lock.json"))
    metadata = {path: json.loads(path.read_text()) for path in files}
    monkeypatch.chdir(tmp_path)
    MANIFEST.parent.mkdir(parents=True)
    for path, document in metadata.items():
        path.write_text(json.dumps(document))

    tag = "v2026.12.1"
    apply_tag(tag)
    metadata[Path("package-lock.json")]["packages"][""]["version"] = "2026.12.1"
    for path, expected in metadata.items():
        assert json.loads(path.read_text()) == {**expected, "version": "2026.12.1"}

    with ZipFile("zen_baan.zip", "w") as archive:
        archive.write(MANIFEST, "manifest.json")
    with ZipFile("zen-baan.zip", "w") as archive:
        archive.write(MANIFEST)
    verify_archives(tag)
    with ZipFile("zen-baan.zip", "w") as archive:
        archive.writestr(MANIFEST.as_posix(), '{"version":"0.7.0"}')
    with pytest.raises(ValueError, match="zen-baan.zip"):
        verify_archives(tag)
