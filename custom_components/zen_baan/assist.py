"""Card-scoped Assist navigation. No persistent session or shared display state."""

import asyncio
import json
import re
from dataclasses import dataclass
from pathlib import Path

from homeassistant.components import websocket_api
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import HomeAssistantError

try:
    import probatio as vol
except ImportError:  # Older Home Assistant releases
    import voluptuous as vol

from .assets import DOMAIN, house_file

PENDING = "zen_baan.assist_requests"
FLOOR_WORDS = [
    ("first", "one", "หนึ่ง"),
    ("second", "two", "สอง"),
    ("third", "three", "สาม"),
    ("fourth", "four", "สี่"),
    ("fifth", "five", "ห้า"),
    ("sixth", "six", "หก"),
    ("seventh", "seven", "เจ็ด"),
    ("eighth", "eight", "แปด"),
    ("ninth", "nine", "เก้า"),
    ("tenth", "ten", "สิบ"),
]
PREFIX = re.compile(
    r"^(?:(?:please )?(?:show(?: me)?|go to|take me to|navigate to|focus on|"
    r"zoom (?:in )?on|switch to|open) |(?:ขอดู|แสดง|ไปที่|พาไป|ไป|ดู) *)?(?:the )?"
)


def normalize(value: str) -> str:
    """Keep Unicode names intact, treating punctuation as word boundaries."""
    return " ".join(re.sub(r"[,._?!-]", " ", value.casefold()).split())


@dataclass(frozen=True)
class Place:
    floor: str
    label: str
    aliases: set[str]
    rooms: dict[str, str]


def destinations(root: Path, house: str) -> list[Place]:
    """Read only view and room identifiers and labels from a valid house path."""
    path = house_file(root, house, "house.json")
    if not path:
        raise ValueError("Missing floor plan")
    home = json.loads(path.read_bytes())
    places = []
    for n, floor in enumerate(home["floors"], 1):
        name = floor.get("name") or floor["id"]
        short = floor.get("short_name") or ""
        # Respect explicit 0F / 1F numbering and storeys skipped by the author.
        match = re.fullmatch(r"(\d+)\s*f", short, re.IGNORECASE)
        number = int(match[1]) if match else n
        label = f"{short} {name}".strip() if short else f"Floor {number} {name}"
        aliases = {
            name,
            label,
            short,
            str(number),
            f"{number}f",
            f"{number} f",
            f"f{number}",
            f"floor {number}",
            f"{number} floor",
            f"ชั้น {number}",
            f"ชั้น{number}",
        }
        if 1 <= number <= len(FLOOR_WORDS):
            word, cardinal, thai = FLOOR_WORDS[number - 1]
            suffix = {1: "st", 2: "nd", 3: "rd"}.get(number, "th")
            aliases.update(
                (
                    word,
                    f"{word} floor",
                    f"{number}{suffix} floor",
                    f"floor {cardinal}",
                    f"floor number {cardinal}",
                    f"ชั้น{thai}",
                    f"ชั้นที่{thai}",
                )
            )
        if n == 1:
            aliases.update(("ground floor", "ground", "ชั้นล่าง"))
        if normalize(name) == "terrace":
            aliases.add("roof terrace")
        places.append(
            Place(
                floor["id"],
                label,
                {normalize(a) for a in aliases if a},
                {r["id"]: r.get("name") or r["id"] for r in floor.get("rooms", [])},
            )
        )
    if home.get("exterior"):
        places.extend(
            (
                Place(
                    "@house",
                    "House",
                    {"house", "whole house", "exterior", "outside"},
                    {},
                ),
                Place("@roof", "Roof", {"roof", "roof view"}, {}),
            )
        )
    return places


class Ambiguous(ValueError):
    """A room name needs a floor qualifier."""


def resolve(
    places: list[Place], target: str, current: str | None = None
) -> dict[str, str] | None:
    """Match complete view names, never arbitrary actions, URLs or partial text."""
    query = PREFIX.sub("", normalize(target)).removesuffix(" please")
    up = ("next floor", "up one floor", "go up one floor", "upstairs", "go upstairs")
    down = (
        "previous floor",
        "down one floor",
        "go down one floor",
        "downstairs",
        "go downstairs",
    )
    if query in up or query in down:
        floors = [p.floor for p in places if not p.floor.startswith("@")]
        if current in floors:
            step = 1 if query in up else -1
            index = floors.index(current) + step
            if 0 <= index < len(floors):
                return {"floor": floors[index]}
        return None
    matches = [p for p in places if query in p.aliases]
    if len(matches) == 1:
        return {"floor": matches[0].floor}
    room, _, qualifier = query.removeprefix("room ").partition(" on ")
    qualifier = qualifier.removeprefix("the ")
    rooms = [
        (p, key)
        for p in places
        if not qualifier or qualifier in p.aliases
        for key, name in p.rooms.items()
        if normalize(name) == room
    ]
    if len(rooms) == 1:
        place, key = rooms[0]
        return {"floor": place.floor, "room": key}
    if rooms or matches:
        choices = [p.label for p in matches] or [
            f"Show {p.rooms[key]} on {p.label}" for p, key in rooms
        ]
        raise Ambiguous("Which floor? Try " + " or ".join(choices) + ".")
    return None


@dataclass
class Request:
    context: Context
    places: list[Place]
    current: str | None = None
    destination: dict[str, str] | None = None

    def navigate(self, text: str) -> str | None:
        """Return a local reply, or None if the request did not match a view."""
        try:
            self.destination = resolve(self.places, text, self.current)
        except Ambiguous as err:
            return str(err)
        return "" if self.destination else None


async def converse(
    hass: HomeAssistant, request: Request, text: str, pipeline_id: str | None
):
    """Bind the tool only while this authenticated Assist turn is running."""
    from homeassistant.components import assist_pipeline, conversation

    pipeline = assist_pipeline.async_get_pipeline(hass, pipeline_id)
    agent = pipeline.conversation_engine
    # The built-in agent does not call LLM tools.
    builtin = agent in (None, "homeassistant", conversation.HOME_ASSISTANT_AGENT)
    if builtin and (reply := request.navigate(text)) is not None:
        return reply

    pending = hass.data[PENDING]
    context = request.context
    pending[context.id] = request
    try:
        result = await conversation.async_converse(
            hass,
            text,
            conversation_id=None,
            context=context,
            language=pipeline.conversation_language,
            agent_id=agent,
        )
        return result.response.speech.get("plain", {}).get("speech", "")
    finally:
        pending.pop(context.id, None)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "zen_baan/assist",
        vol.Required("house"): vol.All(str, vol.Length(min=1, max=64)),
        vol.Required("text"): vol.All(str, vol.Length(min=1, max=1024)),
        vol.Optional("navigation_only"): bool,
        vol.Optional("current"): vol.All(str, vol.Length(min=1, max=128)),
        vol.Optional("pipeline"): vol.All(str, vol.Length(min=1, max=128)),
    }
)
@websocket_api.async_response
async def websocket_assist(hass: HomeAssistant, connection, msg: dict) -> None:
    """Send a view change only in the reply to the originating WebSocket message."""
    view, _ = hass.data[DOMAIN]
    text = msg["text"].strip()
    if not view.enabled or "assist_pipeline" not in hass.config.components:
        connection.send_error(
            msg["id"], "not_loaded", "Assist or Zen Baan is disabled."
        )
        return
    try:
        places = await hass.async_add_executor_job(
            destinations, view.root, msg["house"]
        )
        if not places or not text or not view.enabled:
            raise ValueError
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        connection.send_error(
            msg["id"], "invalid_request", "Check the house and request."
        )
        return
    request = Request(connection.context(msg), places, msg.get("current"))
    # A held mic can only move this view. Even unrecognized transcripts
    # must never be submitted to a conversation agent or trigger a service.
    if msg.get("navigation_only"):
        speech = request.navigate(text)
        if speech is None:
            speech = "Try a floor number or a room name."
    else:
        try:
            async with asyncio.timeout(60):
                speech = await converse(hass, request, text, msg.get("pipeline"))
        except TimeoutError:
            connection.send_error(msg["id"], "timeout", "Assist timed out. Try again.")
            return
        except (HomeAssistantError, ValueError):
            connection.send_error(
                msg["id"], "assist_failed", "Check your selected assistant."
            )
            return
    if not view.enabled:
        connection.send_error(msg["id"], "not_loaded", "Zen Baan is disabled.")
        return
    connection.send_result(
        msg["id"], {"speech": speech, "destination": request.destination}
    )
