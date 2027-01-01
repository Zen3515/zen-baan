"""Zen Baan registers a dashboard card and serves private house assets."""

from pathlib import Path

from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from .assets import DOMAIN, HouseAssetView
from .assist import PENDING, websocket_assist

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
PUBLIC = "/zen_baan_static"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register routes once. Only the bundled frontend is public."""
    integration = await async_get_integration(hass, DOMAIN)
    await hass.http.async_register_static_paths(
        [StaticPathConfig(PUBLIC, str(Path(__file__).parent / "www"), False)]
    )
    root = Path(hass.config.path(DOMAIN))
    view = HouseAssetView(hass, root)
    hass.http.register_view(view)
    hass.data[PENDING] = {}
    websocket_api.async_register_command(hass, websocket_assist)
    hass.data[DOMAIN] = (view, f"{PUBLIC}/zen-baan.js?v={integration.version}")
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Enable the card across dashboards on this server."""
    view, url = hass.data[DOMAIN]
    await hass.async_add_executor_job(view.root.mkdir, 0o700, True, True)
    frontend.add_extra_js_url(hass, url)
    view.enabled = True
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Stop exposing house files immediately, including to open dashboards."""
    view, url = hass.data[DOMAIN]
    view.enabled = False
    hass.data[PENDING].clear()
    frontend.remove_extra_js_url(hass, url)
    return True
