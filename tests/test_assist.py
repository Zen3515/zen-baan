"""Test Assist tool discovery, request isolation and navigation using real HA."""

import asyncio
import json
from dataclasses import replace
from types import SimpleNamespace

import pytest
from homeassistant import bootstrap, core, loader
from homeassistant.components import assist_pipeline, conversation
from homeassistant.components.conversation import agent_manager
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import intent, llm

from custom_components.zen_baan.assist import (
    PENDING,
    Ambiguous,
    Request,
    converse,
    destinations,
    handle_request,
    light_request,
    resolve,
)


@pytest.fixture
def places(tmp_path):
    folder = tmp_path / "sample"
    folder.mkdir()
    bath = {"name": "Bath", "aliases": ["ห้องน้ำ"]}
    (folder / "house.json").write_text(
        json.dumps(
            {
                "exterior": {"model": "outside.glb"},
                "floors": [
                    {
                        "id": "down",
                        "name": "Living",
                        "short_name": "1F",
                        "rooms": [dict(bath, id="wc")],
                    },
                    {
                        "id": "up",
                        "name": "Study",
                        "short_name": "2F",
                        "rooms": [
                            dict(bath, id="wash"),
                            {"id": "study", "name": "Study"},
                            {
                                "id": "desk",
                                "name": "Office",
                                "aliases": ["ห้องทำงาน", "My desk"],
                            },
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
        "room": "wc",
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


def test_thai_room_navigation(places, tmp_path):
    desk = {"floor": "up", "room": "desk"}
    for text in (
        "ห้องทำงาน",
        "ขอดูห้องทำงานหน่อยครับ",
        "ไปที่ ห้อง ทำ งาน",
        "พาไปดูห้องทำงานค่ะ",
        "room ห้องทำงาน on 2F Study",
        "show me ห้องทำงาน",
        "my desk",
    ):
        assert resolve(places, text) == desk
    with pytest.raises(Ambiguous, match="ชั้นไหน"):
        resolve(places, "ไปห้องน้ำ")
    for text in (
        "ห้องน้ำชั้นสอง",
        "ห้องน้ำที่ชั้นสอง",
        "ห้องน้ำ ชั้น 2",
        "ชั้นที่ ๒ ห้องน้ำ",
        "พาไปห้องน้ำชั้นสองให้หน่อยนะคะ",
    ):
        assert resolve(places, text) == {"floor": "up", "room": "wash"}
    for text in ("ปิดไฟห้องทำงาน", "ห้องน้ำชั้นห้า", "ทำงาน", "เปิดไฟห้องน้ำชั้นสอง"):
        assert resolve(places, text) is None
    custom = destinations(
        tmp_path,
        "sample",
        {"desk": ["ห้อง A", "ห้องส่วนตัว"], "wc": [], "absent": ["ไม่พบ"]},
    )
    assert resolve(custom, "ไปห้องA") == desk
    assert resolve(custom, "ห้องส่วนตัว") == desk
    assert resolve(custom, "ห้องทำงาน") is None
    assert resolve(custom, "Office") == desk
    assert resolve(custom, "ไม่พบ") is None
    assert resolve(custom, "ห้องน้ำ") == {"floor": "up", "room": "wash"}
    assert resolve(places, "ห้องส่วนตัว") is None
    assert resolve(places, "ห้องทำงาน") == desk
    conflict = destinations(
        tmp_path, "sample", {"desk": ["shared"], "study": ["shared"]}
    )
    with pytest.raises(Ambiguous, match="Which room"):
        resolve(conflict, "shared")


@pytest.mark.parametrize(
    "text",
    [
        "Turn on the light",
        "turn the lights on",
        "switch the lights on in this room",
        "turn the lights in here on",
        "เปิดไฟในห้องให้หน่อย",
        "lights on",
        "switch on all the lights",
        "please turn on the lights in here",
        "could you turn on this light please?",
        "เปิดไฟ",
        "เปิดไฟห้องนี้",
        "ช่วยเปิดไฟให้หน่อยครับ",
    ],
)
def test_implicit_on(text):
    assert light_request(text) is True


@pytest.mark.parametrize(
    "text", ["Turn off the lights", "lights off", "ปิดไฟ", "ปิดไฟในห้องนี้ด้วยค่ะ"]
)
def test_implicit_off(text):
    assert light_request(text) is False


@pytest.mark.parametrize(
    "text",
    [
        "Turn on the kitchen lights",
        "is the light on?",
        "open the lock",
        "turn on the fan",
        "เปิดไฟห้องครัว",
        "อย่าปิดไฟ",
    ],
)
def test_explicit_room_or_unrelated_command(text):
    assert light_request(text) is None


@pytest.mark.asyncio
async def test_local_requests_never_fall_through(places):
    request = Request(core.Context(user_id="viewer"), places, "up")

    async def ask(text, **msg):
        return await handle_request(None, None, request, msg, text)

    assert (await ask("go to the office", pipeline="llm"))["destination"] == {
        "floor": "up",
        "room": "desk",
    }
    assert "Which floor" in (await ask("bath"))["speech"]
    assert "Focus a room" in (await ask("turn on the lights"))["speech"]
    assert (
        "Try a floor"
        in (await ask("turn on the lights", navigation_only=True))["speech"]
    )
    request.room = "wc"
    with pytest.raises(ValueError, match="Stale"):
        await ask("turn on the light")
    request.room = "desk"
    assert "Link lights" in (await ask("lights on", focus={"lights": []}))["speech"]
    assert "เชื่อมโยงไฟ" in (await ask("เปิดไฟ", focus={"lights": []}))["speech"]


@pytest.mark.asyncio
async def test_room_shortcut_requires_exposure_and_control(places, monkeypatch):
    from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
    from homeassistant.components.homeassistant import exposed_entities

    def allowed(entity, permission):
        return (entity, permission) not in {
            ("light.denied", POLICY_READ),
            ("light.read_only", POLICY_CONTROL),
        }

    monkeypatch.setattr(
        exposed_entities,
        "async_should_expose",
        lambda hass, assistant, entity: (
            assistant == "conversation" and entity != "light.private"
        ),
    )
    user = SimpleNamespace(permissions=SimpleNamespace(check_entity=allowed))
    request = Request(core.Context(user_id="viewer"), places, "up", room="desk")
    focus = {"lights": ["light.denied", "light.read_only", "light.private"]}
    reply = await handle_request(None, user, request, {"focus": focus}, "lights on")
    assert "room_lights" not in reply
    focus["lights"].extend(["light.a", "light.a", "switch.b"])
    reply = await handle_request(None, user, request, {"focus": focus}, "ปิดไฟ")
    assert reply["room_lights"] == {
        "room": "desk",
        "floor": "up",
        "on": False,
        "entities": ["light.a", "switch.b"],
    }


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
        a = Request(
            core.Context(user_id="viewer"),
            destinations(tmp_path, "sample", {"desk": ["ออฟฟิศ"]}),
            "down",
        )
        b = Request(core.Context(user_id="viewer"), places)
        await handle_request(hass, None, a, {}, "Show me the second floor")
        assert a.destination == {"floor": "up"}
        a.destination = None
        a.room = "wc"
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
            if ctx == a.context:
                assert '"room": "Bath"' in user_input.extra_system_prompt
            else:
                assert user_input.extra_system_prompt is None
            instance = instances[ctx.id] = await api(ctx)
            await entered.wait()
            assert exposed(instance) and "Office" in instance.api_prompt
            assert ("ออฟฟิศ" in instance.api_prompt) == (ctx.id == a.context.id)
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
            assert ('"focused_room": "Bath"' in instance.api_prompt) == (
                ctx.id == a.context.id
            )
            target = "ออฟฟิศ" if ctx.id == a.context.id else "ground floor"
            assert not (await instance.async_call_tool(tool(target))).error
            response = intent.IntentResponse(language="en")
            response.async_set_speech("Done")
            return conversation.ConversationResult(response=response)

        ai = replace(
            assist_pipeline.async_get_pipeline(hass),
            conversation_engine="conversation.example",
            conversation_language="en",
            prefer_local_intents=False,
        )

        async def prepare(*args):
            pass

        monkeypatch.setattr(
            assist_pipeline,
            "async_get_pipeline",
            lambda _h, pipeline_id: ai if pipeline_id == "chosen" else None,
        )
        monkeypatch.setattr(
            conversation,
            "async_get_agent_info",
            lambda _h, agent_id: conversation.AgentInfo(agent_id, "Example", False),
        )
        monkeypatch.setattr(conversation, "async_prepare_agent", prepare)
        monkeypatch.setattr(
            agent_manager,
            "async_get_agent",
            lambda *_: SimpleNamespace(async_process=respond),
        )
        replies = await asyncio.wait_for(
            asyncio.gather(
                handle_request(
                    hass,
                    None,
                    a,
                    {"pipeline": "chosen", "focus": {"lights": []}},
                    "Show where I work",
                ),
                handle_request(
                    hass, None, b, {"pipeline": "chosen"}, "Take me back downstairs"
                ),
            ),
            10,
        )
        assert [reply["speech"] for reply in replies] == ["Done", "Done"]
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
        with pytest.raises(HomeAssistantError):
            await converse(
                hass, Request(core.Context(user_id="viewer"), places), "hello", "chosen"
            )
        assert not hass.data[PENDING]
    finally:
        await asyncio.wait_for(hass.async_stop(force=True), 8)
