"""Authenticated, read-only house data. No scripts or directory listings."""

import re
from pathlib import Path

from aiohttp import web
from homeassistant.core import HomeAssistant
from homeassistant.helpers.http import HomeAssistantView

from .clips import read_clips

DOMAIN = "zen_baan"
TYPES = {
    ".json": "application/json",
    ".glb": "model/gltf-binary",
    ".png": "image/png",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
}


def house_file(root: Path, house: str, asset: str) -> Path | None:
    """Accept only a direct, regular file in one named house directory."""
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", house):
        return None
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,100}\.[a-z]+", asset):
        return None
    folder = root / house
    path = folder / asset
    if path.suffix not in TYPES or (path.suffix == ".json" and asset != "house.json"):
        return None
    if root.is_symlink() or folder.is_symlink() or path.is_symlink():
        return None
    return path if path.is_file() else None


class HouseAssetView(HomeAssistantView):
    """HA enforces the same user authentication as its other API endpoints."""

    url = "/api/zen_baan/{house}/{asset}"
    extra_urls = (url + "/clips",)
    name = "api:zen_baan:assets"
    requires_auth = True

    def __init__(self, hass: HomeAssistant, root: Path) -> None:
        self.hass = hass
        self.root = root
        self.enabled = False

    async def get(self, request: web.Request, house: str, asset: str) -> web.Response:
        """Return only validated file types and avoid implicit compressed siblings."""
        if not self.enabled:
            raise web.HTTPNotFound()
        path = await self.hass.async_add_executor_job(
            house_file, self.root, house, asset
        )
        if not path:
            raise web.HTTPNotFound()
        try:
            if request is not None and request.path.endswith("/clips"):
                if path.suffix != ".glb":
                    raise web.HTTPNotFound()
                try:
                    clips = await self.hass.async_add_executor_job(read_clips, path)
                except (
                    ValueError,
                    KeyError,
                    TypeError,
                    IndexError,
                    AttributeError,
                    OverflowError,
                    RecursionError,
                ) as err:
                    raise web.HTTPBadRequest(text="Invalid GLB animation data") from err
                return web.json_response(
                    clips, headers={"Cache-Control": "private, no-store"}
                )
            body = await self.hass.async_add_executor_job(path.read_bytes)
        except OSError as err:
            raise web.HTTPNotFound() from err
        return web.Response(
            body=body,
            content_type=TYPES[path.suffix],
            headers={
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
            },
        )
