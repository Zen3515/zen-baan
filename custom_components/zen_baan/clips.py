"""Read glTF 2 animation metadata without loading geometry or following URIs."""

import json
import math
from pathlib import Path
from struct import Struct

_HEADER = Struct("<4sIII4s")
_MAX_JSON = 16 * 1024 * 1024


def _item(items: list, index: int) -> dict:
    if type(index) is not int or not 0 <= index < len(items):
        raise ValueError("Invalid glTF index")
    return items[index]


def read_clips(path: Path) -> list[dict]:
    """Return the clip names used by GLTFLoader, with duration and affected nodes."""
    with path.open("rb") as stream:
        header = stream.read(_HEADER.size)
        if len(header) != _HEADER.size:
            raise ValueError("Missing GLB header")
        magic, version, total, length, chunk = _HEADER.unpack(header)
        if (
            magic != b"glTF"
            or version != 2
            or chunk != b"JSON"
            or length > _MAX_JSON
            or length + _HEADER.size > total
            or total != path.stat().st_size
        ):
            raise ValueError("Invalid GLB header or oversized manifest")
        doc = json.loads(stream.read(length))

    nodes = doc.get("nodes", [])
    accessors = doc.get("accessors", [])
    results = []
    names = set()
    for i, animation in enumerate(doc.get("animations", [])):
        name = animation.get("name") or f"animation_{i}"
        if not isinstance(name, str) or name in names:
            raise ValueError("Animation names must be unique strings")
        names.add(name)
        targets = {}
        duration = 0.0
        for channel in animation["channels"]:
            target = channel["target"]
            if "node" not in target:
                continue
            index = target["node"]
            node = _item(nodes, index)
            sampler = _item(animation["samplers"], channel["sampler"])
            times = _item(accessors, sampler["input"])
            end = times["max"][0]
            if not math.isfinite(end) or end < 0:
                raise ValueError("Invalid animation time")
            duration = max(duration, end)
            targets[index] = node.get("name") or f"Node {index}"
        if targets:
            results.append(
                {
                    "name": name,
                    "duration": round(duration, 6),
                    "nodes": [
                        {"index": index, "name": label}
                        for index, label in targets.items()
                    ],
                }
            )
    return results


if __name__ == "__main__":
    # Also used by the loopback development server.
    import sys

    print(json.dumps(read_clips(Path(sys.argv[1]))))
