"""Check local installation with the Marketplace code in the pinned HA test release."""

import asyncio
import json
import struct
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from zipfile import ZipFile

import pytest
from homeassistant.components.marketplace.repositories.base import (
    RepositoryArchive,
    RepositoryManifest,
)
from homeassistant.components.marketplace.repositories.integration import (
    IntegrationRepository,
    _check_loadable_manifest,
)

from tools.package import ASSET, ROOT, check_release, package


def test_marketplace_install(tmp_path):
    """Match GitHub's source layout and prove the manual ZIP installs the same files."""
    raw = BytesIO()
    with ZipFile(raw, "w") as zip_file:
        for path in [
            Path("hacs.json"),
            Path("README.md"),
            Path("examples/house.json"),
            *sorted(Path("custom_components").rglob("*")),
        ]:
            if path.is_file() and "__pycache__" not in path.parts:
                zip_file.write(path, f"zen-baan-main/{path}")
    archive = RepositoryArchive(raw.getvalue())
    repo = IntegrationRepository(
        SimpleNamespace(core=SimpleNamespace(config_path=str(tmp_path))),
        "Zen3515/zen-baan",
    )
    repo.tree = archive.tree
    repo.treefiles = [entry.path for entry in repo.tree]
    repo.tree_ref = "main"
    data = json.loads(archive.read("hacs.json"))
    repo.repository_manifest = RepositoryManifest.from_dict(data)
    assert repo.repository_manifest.name == "Zen Baan"
    assert repo.repository_manifest.homeassistant == data["homeassistant"]
    assert repo.repository_manifest.zip_release
    assert repo.repository_manifest.filename == ASSET
    assert repo.try_resolve_content()
    assert repo.content.path.remote == ROOT.as_posix()
    assert [
        p
        for p in ROOT.parent.iterdir()
        if p.is_dir() and not p.name.startswith(".") and p.name != "__pycache__"
    ] == [ROOT]
    manifest = json.loads(archive.read(repo._integration_manifest_path()))
    assert (
        manifest["version"] == json.loads(Path("package.json").read_text())["version"]
    )
    repo._use_integration_manifest(manifest)
    assert repo.data.config_flow and repo.data.domain == "zen_baan"
    dest = tmp_path / ROOT
    assert Path(repo.localpath) == dest
    # Simulate existing user data before installing an update.
    house = tmp_path / "zen_baan/home/house.json"
    house.parent.mkdir(parents=True)
    house.write_text('{"name":"Keep me"}')
    dest.mkdir(parents=True)
    archive.extract_directory(repo.content.path.remote, str(dest))
    _check_loadable_manifest(dest, "zen_baan")
    assert house.read_text() == '{"name":"Keep me"}'
    assert (dest / "LICENSE").read_bytes() == Path("LICENSE").read_bytes()
    assert (dest / "translations/en.json").is_file()
    assert (dest / "www/zen-baan.js").is_file()
    assert list((dest / "www").glob("scene-*.js"))
    for file, size in (("icon.png", 256), ("icon@2x.png", 512)):
        png = (dest / "brand" / file).read_bytes()
        assert struct.unpack(">II", png[16:24]) == (size, size)
    manual = tmp_path / "zen-baan.zip"
    package(manual)
    wanted = {item.path for item in repo.gather_tree_files_to_download()}
    with ZipFile(manual) as install:
        assert set(install.namelist()) == wanted
        for filename in wanted:
            path = Path(filename)
            assert path.is_relative_to(ROOT) and path.name != "house.json"
            assert (
                path == ROOT / "LICENSE"
                or path.suffix in (".py", ".json", ".js")
                or path.parent == ROOT / "brand"
            )
            assert install.read(filename) == (tmp_path / path).read_bytes()


@pytest.mark.asyncio
async def test_release_asset(tmp_path):
    """Run HA's release downloader and extractor with GitHub served from memory."""
    version = check_release()
    release = tmp_path / ASSET
    package(release, marketplace=True)
    manual = tmp_path / "zen-baan.zip"
    package(manual)
    urls = []

    async def download(url):
        assert url.endpoint.value == "github"
        urls.append(url.path)
        return release.read_bytes()

    async def save(path, data):
        return Path(path).write_bytes(data)

    manager = SimpleNamespace(
        core=SimpleNamespace(config_path=str(tmp_path)),
        hass=SimpleNamespace(async_add_executor_job=asyncio.to_thread),
        async_download_file=download,
        async_save_file=save,
    )
    repo = IntegrationRepository(manager, "Zen3515/zen-baan")
    repo.repository_manifest = RepositoryManifest.from_dict(
        json.loads(Path("hacs.json").read_text())
    )
    repo._use_integration_manifest(json.loads((ROOT / "manifest.json").read_text()))
    repo.content.path.local = repo.localpath
    repo.ref = f"tags/v{version}"
    assert repo.should_try_releases
    home = tmp_path / "zen_baan" / "sample" / "house.json"
    home.parent.mkdir(parents=True)
    home.write_text("{}")
    await repo.download_zip_files(repo.validate)
    assert not repo.validate.errors
    assert urls == [
        f"Zen3515/zen-baan/releases/download/v{version}/{ASSET}"
    ]
    dest = tmp_path / ROOT
    _check_loadable_manifest(dest, "zen_baan")
    assert home.read_text() == "{}"
    with ZipFile(manual) as expected, ZipFile(release) as actual:
        assert actual.testzip() is None
        assert len(actual.namelist()) == len(expected.namelist())
        for path in expected.namelist():
            name = Path(path).relative_to(ROOT)
            assert (
                expected.read(path)
                == actual.read(name.as_posix())
                == (dest / name).read_bytes()
            )
