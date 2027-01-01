"""Test Assist tool discovery, request isolation and navigation using real HA."""

import asyncio
import json
from types import SimpleNamespace

import pytest
from homeassistant import bootstrap, core, loader
from homeassistant.components import assist_pipeline, conversation
from homeassistant.components.conversation import agent_manager
from homeassistant.helpers import intent, llm

from custom_components.zen_baan.assist import (
    PENDING,
    Ambiguous,
    Request,
    converse,
    destinations,
    resolve,
)


@pytest.fixture
def places(tmp_path):
    folder = tmp_path / "sample"
    folder.mkdir()
    bath = {"id": "wash", "name": "Bath"}
    (folder / "house.json").write_text(
        json.dumps(
            {
                "exterior": {"model": "outside.glb"},
                "floors": [
                    {
                        "id": "down",
                        "name": "Living",
                        "short_name": "1F",
                        "rooms": [bath],
                    },
                    {
                        "id": "up",
                        "name": "Study",
                        "short_name": "2F",
                        "rooms": [
                            bath,
                            {"id": "study", "name": "Study"},
                            {"id": "desk", "name": "Office"},
                        ],
                    },
                ],
            }
        )
    )
    return destinations(tmp_path, "sample")


def test_destinations(places, tmp_path):
    for text in (
        "Show me the second floor!",
        "2f",
        "2 F",
        "floor number two",
        "floor two",
        "ไปชั้นสอง",
        "Floor 2",
        "the 2nd floor",
        "ไปที่ชั้น 2",
        "2F Study",
    ):
        assert resolve(places, text) == {"floor": "up"}
    assert resolve(places, "next floor", "down") == {"floor": "up"}
    assert resolve(places, "go upstairs", "down") == {"floor": "up"}
    assert resolve(places, "go downstairs", "up") == {"floor": "down"}
    assert resolve(places, "next floor", "up") is None
    assert resolve(places, "previous floor", "@house") is None
    assert resolve(places, "ground floor") == {"floor": "down"}
    assert resolve(places, "Whole house") == {"floor": "@house"}
    assert resolve(places, "roof") == {"floor": "@roof"}
    assert resolve(places, "Show me the office") == {"floor": "up", "room": "desk"}
    assert resolve(places, "room Study on 2F Study") == {"floor": "up", "room": "study"}
    assert resolve(places, "Bath on the first floor") == {
        "floor": "down",
        "room": "wash",
    }
    with pytest.raises(Ambiguous):
        resolve(places, "show the bath")
    for text in (
        "Turn off the office",
        "https://example.org",
        "show me floor 33",
        "@roof",
        "go to",
    ):
        assert resolve(places, text) is None
    with pytest.raises(ValueError):
        destinations(tmp_path, "../sample")


@pytest.mark.asyncio
async def test_assist_tool_is_bound_to_one_request(
    tmp_path, unused_tcp_port, places, monkeypatch
):
    hass = core.HomeAssistant(str(tmp_path))
    loader.async_setup(hass)
    hass.config.skip_pip = True
    try:
        cfg = {
            "homeassistant": {
                "name": "Test",
                "country": "US",
                "time_zone": "UTC",
                "latitude": 0,
                "longitude": 0,
                "elevation": 0,
                "unit_system": "metric",
            },
            "frontend": {},
            "assist_pipeline": {},
            "zen_baan": {},
            "http": {"server_host": "127.0.0.1", "server_port": unused_tcp_port},
        }
        assert await asyncio.wait_for(bootstrap.async_from_config_dict(cfg, hass), 20)
        await hass.async_start()
        await hass.async_block_till_done()
        assert PENDING in hass.data
        a = Request(core.Context(user_id="viewer"), places, "down")
        b = Request(core.Context(user_id="viewer"), places)
        await converse(hass, a, "Show me the second floor", None)
        assert a.destination == {"floor": "up"}
        a.destination = None
        name = "zen_baan__navigate"

        def tool(target):
            return llm.ToolInput(tool_name=name, tool_args={"target": target})

        async def api(context):
            return await llm.async_get_api(
                hass,
                llm.LLM_API_ASSIST,
                llm.LLMContext(
                    platform="test",
                    context=context,
                    language="en",
                    assistant="conversation",
                    device_id=None,
                ),
            )

        def exposed(instance):
            return any(item.name == name for item in instance.tools)

        assert not exposed(await api(a.context))
        entered = asyncio.Barrier(2)
        instances = {}

        async def respond(user_input):
            ctx = user_input.context
            instance = instances[ctx.id] = await api(ctx)
            await entered.wait()
            assert exposed(instance) and "Office" in instance.api_prompt
            assert ('"current": true' in instance.api_prompt) == (
                ctx.id == a.context.id
            )
            assert (
                await instance.async_call_tool(
                    llm.ToolInput(tool_name=name, tool_args={})
                )
            ).error
            assert not exposed(await api(core.Context(user_id="viewer")))
            assert not exposed(await api(core.Context(user_id="other", id=ctx.id)))
            assert (await instance.async_call_tool(tool("Bath"))).error
            assert (await instance.async_call_tool(tool("invalid"))).error
            assert not (await instance.async_call_tool(tool(user_input.text))).error
            response = intent.IntentResponse(language="en")
            response.async_set_speech("Done")
            return conversation.ConversationResult(response=response)

        monkeypatch.setattr(
            assist_pipeline,
            "async_get_pipeline",
            lambda *_: SimpleNamespace(
                conversation_engine="conversation.example", conversation_language="en"
            ),
        )
        monkeypatch.setattr(
            agent_manager,
            "async_get_agent",
            lambda *_: SimpleNamespace(async_process=respond),
        )
        replies = await asyncio.wait_for(
            asyncio.gather(
                converse(hass, a, "office", None),
                converse(hass, b, "ground floor", None),
            ),
            10,
        )
        assert replies == ["Done", "Done"]
        assert a.destination == {"floor": "up", "room": "desk"}
        assert b.destination == {"floor": "down"}
        assert not hass.data[PENDING]
        assert not exposed(await api(a.context))
        assert (await instances[a.context.id].async_call_tool(tool("roof"))).error
        assert a.destination == {"floor": "up", "room": "desk"}

        async def stalled(user_input):
            assert exposed(await api(user_input.context))
            raise TimeoutError()

        monkeypatch.setattr(
            agent_manager,
            "async_get_agent",
            lambda *_: SimpleNamespace(async_process=stalled),
        )
        with pytest.raises(TimeoutError):
            await converse(
                hass, Request(core.Context(user_id="viewer"), places), "hello", None
            )
        assert not hass.data[PENDING]
    finally:
        await asyncio.wait_for(hass.async_stop(force=True), 8)
