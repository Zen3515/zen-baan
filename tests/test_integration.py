"""Exercise the actual core, config flow, auth guard and frontend registration."""

import asyncio
import json
import os
import shutil
import struct
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest
from aiohttp import ClientSession, web
from homeassistant import bootstrap, config_entries, core, loader
from homeassistant.components import camera, frontend
from homeassistant.data_entry_flow import FlowResultType

from custom_components.zen_baan.assets import house_file
from custom_components.zen_baan.clips import read_clips


def animation_file(path, names):
    data = json.dumps(
        {
            "asset": {"version": "2.0"},
            "nodes": [{"name": "Gate"}],
            "accessors": [{"max": [2.5]}, {"max": [1.25]}],
            "animations": [
                {
                    "name": name,
                    "channels": [
                        {"sampler": 0, "target": {"node": 0, "path": "translation"}},
                        {"sampler": 1, "target": {"node": 0, "path": "rotation"}},
                    ],
                    "samplers": [{"input": 0}, {"input": 1}],
                }
                for name in names
            ],
        }
    ).encode()
    data += b" " * (-len(data) % 4)
    path.write_bytes(
        struct.pack("<4sIII4s", b"glTF", 2, 20 + len(data), len(data), b"JSON") + data
    )


def test_clip_discovery(tmp_path):
    model = tmp_path / "floor.glb"
    animation_file(model, ["Open", ""])
    names = read_clips(model)
    assert [n["name"] for n in names] == ["Open", "animation_1"]
    assert names[0]["nodes"] == [{"index": 0, "name": "Gate"}]
    assert names[0]["duration"] == 2.5
    animation_file(model, [])
    assert read_clips(model) == []
    animation_file(model, ["Open", "Open"])
    with pytest.raises(ValueError):
        read_clips(model)
    model.write_bytes(model.read_bytes()[:-1])
    with pytest.raises(ValueError):
        read_clips(model)


def test_flat_files_only(tmp_path):
    house = tmp_path / "test"
    house.mkdir()
    model = house / "ground.glb"
    model.write_bytes(b"glTF")
    (house / "link.glb").symlink_to(model)
    (tmp_path / "alias").symlink_to(house)
    (house / "secrets.json").write_text("{}")
    assert house_file(tmp_path, "test", "ground.glb") == model
    for name in (
        "../ground.glb",
        "link.glb",
        "bad.html",
        "secrets.json",
        "x.glb.gz",
        ".env",
    ):
        assert house_file(tmp_path, "test", name) is None
    for slug in ("..", "alias", "../test", ".storage", "test/"):
        assert house_file(tmp_path, slug, "ground.glb") is None


@pytest.mark.asyncio
async def test_real_setup(tmp_path, unused_tcp_port):
    fixture = os.getenv("ZEN_BAAN_HOUSE")
    if fixture:
        # Skip the welcome wizard only for this fresh temporary test server.
        store = tmp_path / ".storage"
        store.mkdir()
        (store / "onboarding").write_text(
            json.dumps(
                {
                    "version": 4,
                    "minor_version": 1,
                    "key": "onboarding",
                    "data": {
                        "done": ["user", "core_config", "analytics", "integration"]
                    },
                }
            )
        )
    hass = core.HomeAssistant(str(tmp_path))
    loader.async_setup(hass)
    hass.config.skip_pip = True
    try:
        cfg = {
            "homeassistant": {
                "name": "Test",
                "country": "TH",
                "time_zone": "Asia/Bangkok",
                "latitude": 0,
                "longitude": 0,
                "elevation": 0,
                "unit_system": "metric",
            },
            "frontend": {},
            "config": {},
            "camera": {},
            "lovelace": {
                "dashboards": {
                    "test-zen": {
                        "mode": "yaml",
                        "title": "Panel",
                        "filename": "zen-test.yaml",
                    }
                }
            },
            "input_boolean": {"room": {"initial": False}},
            "recorder": {},
            "http": {"server_host": "127.0.0.1", "server_port": unused_tcp_port},
        }
        if fixture:
            cfg["assist_pipeline"] = {}
        assert await asyncio.wait_for(bootstrap.async_from_config_dict(cfg, hass), 15)
        await hass.async_start()
        flow = hass.config_entries.flow
        start = await flow.async_init(
            "zen_baan", context={"source": config_entries.SOURCE_USER}
        )
        assert start["type"] == FlowResultType.FORM
        result = await flow.async_configure(start["flow_id"], {})
        assert result["type"] == FlowResultType.CREATE_ENTRY
        await hass.async_block_till_done()
        entry = result["result"]
        assert entry.state == config_entries.ConfigEntryState.LOADED
        view, url = hass.data["zen_baan"]
        urls = hass.data[frontend.DATA_EXTRA_MODULE_URL]
        assert url in urls.urls
        assert view.requires_auth
        assert view.root == tmp_path / "zen_baan" and view.root.is_dir()
        assert not list(view.root.iterdir())
        house = tmp_path / "zen_baan" / "test"
        house.mkdir()
        (house / "house.json").write_text('{"floors":[]}')
        animation_file(house / "floor.glb", ["Open"])
        (house / "bad.glb").write_bytes(b"broken")
        user = await hass.auth.async_create_user("Test")
        await hass.auth.async_create_user("Other resident")
        refresh = await hass.auth.async_create_refresh_token(
            user, client_id="http://localhost/"
        )
        auth = {
            "Authorization": "Bearer " + hass.auth.async_create_access_token(refresh)
        }
        async with ClientSession(
            base_url=f"http://127.0.0.1:{unused_tcp_port}"
        ) as client:
            route = "/api/zen_baan/test/house.json"
            async with client.get(route) as response:
                assert response.status == 401
            async with client.get(route, headers=auth) as response:
                assert response.status == 200
                assert await response.json() == {"floors": []}
            meta = "/api/zen_baan/test/floor.glb/clips"
            async with client.get(meta) as response:
                assert response.status == 401
            async with client.get(meta, headers=auth) as response:
                assert response.status == 200
                assert response.headers["Cache-Control"] == "private, no-store"
                assert (await response.json())[0]["name"] == "Open"
            async with client.get(route + "/clips", headers=auth) as response:
                assert response.status == 404
            async with client.get(
                meta.replace("floor", "bad"), headers=auth
            ) as response:
                assert response.status == 400
            async with client.get(url) as response:
                assert response.status == 200
                assert "zen-baan-card" in await response.text()
        if fixture:
            with TemporaryDirectory(
                dir=tmp_path / "zen_baan", prefix="fixture_"
            ) as cache:
                await asyncio.to_thread(
                    shutil.copytree, fixture, cache, dirs_exist_ok=True
                )
                card = {
                    "type": "custom:zen-baan-card",
                    "house": cache.split("/")[-1],
                    "quality": "lite",
                    "entities": {"living": "input_boolean.room"},
                    "cameras": {"living": ["camera.zen_a", "camera.zen_b"]},
                }
                (tmp_path / "zen-test.yaml").write_text(
                    json.dumps({"views": [{"type": "panel", "cards": [card]}]})
                )
                pulses = []
                hass.states.async_set("binary_sensor.demo_gate", "off")
                hass.states.async_set("binary_sensor.demo_car", "on")
                hass.states.async_set("switch.demo_relay", "off")
                hass.states.async_set("binary_sensor.demo_closed", "on")
                hass.states.async_set(
                    "binary_sensor.demo_latch", "on", {"device_class": "problem"}
                )
                hass.states.async_set("lock.demo_door", "locked")
                hass.states.async_set("sensor.demo_position", "68")
                hass.states.async_set(
                    "sensor.demo_tyre", "32", {"unit_of_measurement": "psi"}
                )
                hass.states.async_set("binary_sensor.demo_stove", "on")
                hass.states.async_set("fan.demo_filter", "off")
                hass.states.async_set("media_player.demo_audio", "idle")
                hass.states.async_set("button.demo_stand", "unknown")
                hass.states.async_set(
                    "sensor.demo_height", "83", {"unit_of_measurement": "cm"}
                )
                frame = await asyncio.to_thread(
                    Path("custom_components/zen_baan/brand/icon.png").read_bytes
                )

                class FixtureCamera(camera.Camera):
                    def __init__(self, suffix):
                        super().__init__()
                        self.entity_id = "camera.zen_" + suffix
                        self._attr_name = "Test camera " + suffix.upper()
                        self.content_type = "image/png"

                    async def async_camera_image(self, width=None, height=None):
                        return frame

                await hass.data[camera.DATA_COMPONENT].async_add_entities(
                    [FixtureCamera(suffix) for suffix in ("a", "b")]
                )

                async def pulse(call):
                    pulses.append(call.data["entity_id"])
                    await asyncio.sleep(0.55)
                    hass.states.async_set("binary_sensor.demo_gate", "on")
                    if len(pulses) == 2:
                        hass.states.async_set("sensor.demo_position", "57")

                door_calls = []

                async def door(call):
                    door_calls.append((call.service, call.data["entity_id"]))
                    hass.states.async_set("lock.demo_door", "unlocked")
                    hass.states.async_set(
                        "binary_sensor.demo_latch", "off", {"device_class": "problem"}
                    )
                    await asyncio.sleep(0.5)
                    hass.states.async_set("binary_sensor.demo_closed", "off")

                for action in ("unlock", "lock", "open", "toggle"):
                    hass.services.async_register("lock", action, door)
                hass.services.async_register("switch", "toggle", pulse)
                process = await asyncio.create_subprocess_exec(
                    "node", "tests/dashboard.mjs", stdin=asyncio.subprocess.PIPE
                )
                await asyncio.wait_for(
                    process.communicate(
                        json.dumps(
                            {
                                "origin": f"http://127.0.0.1:{unused_tcp_port}",
                                "token": hass.auth.async_create_access_token(refresh),
                                "folder": cache.split("/")[-1],
                            }
                        ).encode()
                    ),
                    60,
                )
                assert process.returncode == 0
                assert pulses == ["switch.demo_relay", "switch.demo_relay"]
                assert door_calls == [("unlock", "lock.demo_door")]
                assert hass.states.is_state("input_boolean.room", "on")
        response = await view.get(None, "test", "house.json")
        assert response.body == b'{"floors":[]}'
        assert response.headers["Cache-Control"] == "private, no-store"
        with pytest.raises(web.HTTPNotFound):
            await view.get(None, "test", "unknown.json")
        assert await hass.config_entries.async_unload(entry.entry_id)
        assert url not in urls.urls
        with pytest.raises(web.HTTPNotFound):
            await view.get(None, "test", "house.json")
        assert await hass.config_entries.async_setup(entry.entry_id)
        assert url in urls.urls
    finally:
        await asyncio.wait_for(hass.async_stop(force=True), 8)
