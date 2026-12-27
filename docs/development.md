# Development and testing

Use Node.js 22.8 or newer, npm, Python 3.14 for the pinned HA tests and a local Chrome installation. Set `CHROME_PATH` if necessary. The Python test dependencies are for an isolated test environment only.

```sh
npm ci
npm run build
npm test
npm run dev -- /path/to/house
npm run package
```

The package command creates `zen_baan.zip` for Marketplace and `zen-baan.zip` for manual installation. See [Publishing](publishing.md) for release names and tag handling.

The dev server uses simulated HA data and binds to loopback. Stop it before packaging. It serves one trusted local folder. The committed frontend bundle is required for a direct install. Rebuild after frontend changes.

### Export fixed views

```sh
npm run export:lite -- /path/to/house /path/to/new-output
npm run preview:lite -- /path/to/complete-house /path/to/new-preview.html
```

The exporter renders day, dusk, night, one illumination overlay per zone and optional vehicle variants from the current WebGL view. It leaves the input folder intact. Copy the generated WebPs and updated manifest alongside a copy of the original models and maps. The offline preview uses that complete folder and includes only images and a local simulation.

For vehicles defined under `floors[].vehicles`, optionally export Lite portraits after preparing the complete house. Run `node tools/export-vehicles.mjs /path/to/complete-house /path/to/new-portraits` after a build. Copy the generated WebPs and matching `house.json` alongside the other assets. The exporter adds the optional `inspection` entry with a portrait, wheel coordinates and parked bounds. The 3D view uses the GLB directly and reuses the existing renderer.

### Add an exterior

Add an optional top-level `exterior` object to the private `house.json`. Keep real floors in `floors` as usual. The viewer loads the exterior on first use, reusing the first floor's site, gate, vehicles and animations. Optional floor `short_name` values keep the selector compact on phones.

This example uses a building whose front faces north. Adapt the framing, node and material names and light circuit IDs to the model.

```json
{
  "exterior": {
    "model": "exterior.glb",
    "front_bearing": 0,
    "camera": { "target": [0, 2, 0], "span": [18, 14] },
    "roof": { "target": [0, 2, 0], "span": [14, 19], "focus": [0, 5, -1], "width": 11 },
    "hide": ["CutawayWalls", "Furniture"],
    "windows": { "Window_Living": ["living"] },
    "controls": ["living"],
    "solar": { "node": "SolarPreview", "count": 8, "watt_peak": 450 }
  }
}
```

- Author the shell in world coordinates after applying the ground model's scale and elevation. Use Y up, with +Z toward the gate. Set `front_bearing` to the real direction of +Z in degrees clockwise from north, in [0, 360). Leave the isometric camera independent of this measurement.
- Set `camera` and `roof` targets in XYZ and spans in projected width and height. Include the entire property and a small margin. The roof camera derives its rotation from the bearing. Supply `roof.focus` and `roof.width` together for a close-up.
- Optional `hide` names ground nodes to hide while the shell is visible. Keep moving objects outside those nodes. For a baked floor, `map` can supply a replacement shadow texture in the same ground atlas coordinates.
- Optional `windows` maps emissive-capable GLB material names to arrays of light circuit IDs across the floors. The brightest linked circuit drives each window.
- Optional `controls` lists floor light circuit IDs for the **House** view. Use the same IDs in `windows` to light the corresponding materials. Keep this list short for narrow screens.
- Optional `solar` identifies the parent node for the entire preview array. Model the actual shapes and placement in the GLB. Use `count` for the number of modules and optionally `watt_peak` for the rated watts of one module. The button shows `count × watt_peak / 1000` in kWp.

After building the frontend, generate both exterior views for Lite. The input folder must already contain the floor assets. Use a new output directory.

```sh
npm run export:exterior -- /path/to/house /path/to/new-exterior-output
```

Copy the exported WebPs and updated `house.json` alongside the models. Re-export after changing the shell, panel layout, cameras, bearing, lighting or gate and vehicle geometry. To check a two-floor fixture with a panel layout, a roof close-up and both Lite views, run `node tests/exterior.mjs /path/to/complete-house`. An optional second argument names a destination folder for screenshots.

### Private animation playground

```sh
npm run preview:editor -- /path/to/house /path/to/new-editor.html
node tests/editor.mjs /path/to/new-editor.html
```

Open the HTML in a modern browser with WebGL 2 and gzip decompression support. This private file embeds the house models, maps and images for offline testing. Keep it out of public repositories. The playground uses the actual animation editor with a simulated picker, gate, tracker and switch. Reload to reset. The integration ZIP excludes the playground and all house assets.

### Offline room preview

```sh
node tools/editor-preview.mjs /path/to/house /path/to/rooms.html --rooms
node tests/rooms.mjs /path/to/rooms.html
node tests/focus.mjs /path/to/rooms.html lite
node tests/focus.mjs /path/to/rooms.html balanced
node tests/touch.mjs /path/to/rooms.html lite
node tests/touch.mjs /path/to/rooms.html balanced
node tests/inspection.mjs /path/to/rooms.html
node tests/cameras.mjs /path/to/rooms.html
```

This private demonstration uses example states for lights, a shared air conditioner and the sun. Camera views are simulated with the floor model. Open **Display settings** to simulate the stove. The temporary HA test uses two local camera entities that serve the project's icon as a test frame. Its clock starts from a simulated time on every reload. The room tests expect the two-floor room fixture with adjacent air-conditioned rooms. To run the actual card in a temporary Home Assistant Panel view, use the integration test with `ZEN_BAAN_HOUSE` as described below.

### Verification

```sh
uv venv --python 3.14
uv pip install -r requirements-test.txt
.venv/bin/python -m pytest -q
ZEN_BAAN_FLEET=/path/to/five-vehicle-house npm test
npm run test:browser -- /path/to/house
ZEN_BAAN_HOUSE=/path/to/house .venv/bin/python -m pytest -q
```

The Python tests use a fresh loopback-only Home Assistant instance. Set `ZEN_BAAN_HOUSE` to exercise the dashboard against a virtual light in the real HA frontend. The browser tests use the private two-floor fixture, exercise WebGL through software rendering, force context loss and repeat without WebGL. Measure frame rates and thermal limits separately on the target devices.
