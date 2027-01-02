# Zen Baan

[![License](https://img.shields.io/github/license/zen3515/zen-baan.svg?style=for-the-badge&color=yellow)](LICENSE)
[![Total GitHub release downloads](https://img.shields.io/github/downloads/zen3515/zen-baan/total?style=for-the-badge&logo=appveyor)][releases]

Turn your own floor models into a Home Assistant dashboard. Switch floors, toggle lights and connect gate, vehicle or other GLB animations to entities. Use 3D on WebGL 2 devices or fixed images on older tablets.

**[Open in Home Assistant Marketplace](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Zen3515&repository=zen-baan&category=integration)** · **[Install with HACS](https://github.com/Zen3515/zen-baan#home-assistant-20256-through-202610-with-hacs)** · **[Manual installation](https://github.com/Zen3515/zen-baan#manual-installation)**

**Install Zen Baan once per Home Assistant server.** The integration includes the dashboard card. You supply the house files and can use a different house on each card.

**[Zen Baan Studio](https://github.com/Zen3515/zen-baan-studio)** is the optional Blender extension for creating those files. Use it to define rooms, place lights and export each floor. If you already have a house package, you can skip Blender.

## Create your first 3D house

[**Follow the Blender walkthrough**](docs/modeling.md) · [**Download Courtyard, a fictional two-floor example**](examples/courtyard.zip)

Have an Insta360 walkthrough, Gaussian splat or point cloud? [Start a house with Codex](docs/modeling.md#build-from-a-walkthrough-with-codex) using [Studio’s AI house handoff](https://github.com/Zen3515/zen-baan-studio/tree/main/docs/ai-house).

![The fictional Courtyard home rendered by Zen Baan](docs/courtyard.png)

1. **Try the example.** Extract [Courtyard](examples/courtyard.zip) beside `configuration.yaml` after installing the integration. Use `house: courtyard`. Try room focus, the lights and the sliding gate.
2. **Build your home.** The [modeling guide](docs/modeling.md#build-a-room) walks through a first room with exact dimensions, then shows how to add floors, lights, appliances and animations. Zen Baan Studio runs in Blender and can bake lighting before export. [Already have a GLB?](docs/modeling.md#use-a-glb-directly)
3. **Connect the controls.** Put the exported folder under `/config/zen_baan/` and assign entities in the card editor. Each property can have its own card.

<!-- ha-marketplace:exclude-start -->
## Install the integration

[![Open Zen Baan in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Zen3515&repository=zen-baan&category=integration)

Choose **Integration**. Zen Baan registers the card automatically. Only the integration belongs in the Marketplace. [Zen Baan Studio](https://github.com/Zen3515/zen-baan-studio#install) installs in Blender.

### Home Assistant 2026.11 and newer

Home Assistant includes the [Marketplace](https://www.home-assistant.io/integrations/marketplace/). There is no separate HACS installation. Adding a repository by link requires a GitHub connection.

1. Sign in as an administrator and open **Settings → Marketplace → Add from link**. Connect GitHub if prompted.
2. Enter `https://github.com/Zen3515/zen-baan`. Choose **Integration** if asked for a type, then select **Add**.
3. Open **Zen Baan** and select **Install**. Continue through setup. Restart if Home Assistant asks.

Upgrading from HACS? The [built-in Marketplace](https://www.home-assistant.io/integrations/marketplace/#coming-from-hacs) migrates HACS-managed installations and update entities automatically. If Zen Baan is already installed, keep the existing setup and house files.

### Home Assistant 2025.6 through 2026.10 with HACS

In **HACS → ⋮ → Custom repositories**, enter `https://github.com/Zen3515/zen-baan`, choose **Integration**, and select **Add**. Open Zen Baan in HACS, download it and restart Home Assistant. See [HACS custom repositories](https://www.hacs.xyz/docs/faq/custom_repositories/).

### Manual installation

Download [**zen-baan-manual.zip**](https://github.com/Zen3515/zen-baan/releases/latest/download/zen-baan-manual.zip) and extract it beside `configuration.yaml`. This creates `custom_components/zen_baan/`. Marketplace and HACS use `zen_baan.zip` and extract it directly inside the component folder.

From a source checkout, you can also copy the entire [custom_components/zen_baan](custom_components/zen_baan) directory, including `www/`, into the Home Assistant configuration directory under `custom_components/`.

Check that `/config/custom_components/zen_baan/manifest.json` exists, then restart Home Assistant. When upgrading manually, replace just `custom_components/zen_baan/` and keep `/config/zen_baan/` intact.
<!-- ha-marketplace:exclude-end -->

## Enable Zen Baan

If setup hasn't opened yet, go to **Settings → Devices & services → Add integration → Zen Baan** and confirm. [Open the setup dialog](https://my.home-assistant.io/redirect/config_flow_start/?domain=zen_baan). Refresh the dashboard after setup. Zen Baan registers the card automatically. You can skip the dashboard Resources screen and YAML configuration for the integration.

## Create your house folder

Here `/config/` means **the directory containing `configuration.yaml`**. Its location on the host depends on your installation.

1. Check that `/config/zen_baan/` exists. Zen Baan creates this folder on setup. You can also create it yourself.
2. Create a subfolder for the house, for example `/config/zen_baan/home/`.
3. Put `house.json` and **all files it references** directly inside that folder. Include the GLB for each floor, any lighting maps, and any images for Lite mode. Keep the filenames and capitalization exactly as written in the JSON.

```text
/config/
├── configuration.yaml
├── custom_components/
│   └── zen_baan/             ← integration and card, managed by updates
└── zen_baan/                 ← your house data
    ├── home/
    │   ├── house.json
    │   ├── ground.glb
    │   └── upper.glb
    └── cabin/                ← optional second house
        ├── house.json
        └── plan.webp
```

If you already have a house package with `zen_baan/<name>/house.json` inside it, extract the package at `/config/`. Avoid a second `zen_baan/` layer. Keep its supplied `house.json` so its lighting and animations work.

**Starting with your own GLB files?** Save this as `/config/zen_baan/home/house.json` for the two models above. For one floor, remove the second entry. Adjust `elevation` to the vertical separation in your models' units.

```json
{
  "name": "My home",
  "floors": [
    { "id": "ground", "name": "Ground floor", "model": "ground.glb" },
    { "id": "upper", "name": "Upper floor", "model": "upper.glb", "elevation": 3 }
  ]
}
```

Use self-contained GLBs with embedded textures. For older tablets, add an `image` filename on every floor and place the matching WebP, PNG or JPEG alongside the models. Each home folder name uses 1–64 letters, digits, underscores or hyphens. See [a complete example](examples/house.json) and [model requirements](docs/card.md#add-another-house).

**Privacy.** Keep models and images outside the public `/config/www/` directory and outside the source repository. Anyone signed in to this Home Assistant server can read the installed house files. Back up `/config/zen_baan/` separately from the integration.

## Add the dashboard card

1. Edit a dashboard, choose **Add card → Zen Baan** and open **Home**.
2. Set **House folder** to just the folder name, such as `home` or `cabin`. Leave **Quality** on **Auto** and save.
3. Open **Rooms** and expand a floor and room to link lights, add [Assist aliases](docs/card.md#room-names-and-aliases) or open **Devices** for that room. Search by floor, room, alias or light. Use **Extra buttons** for a sensor, switch or shared air conditioner. In **Animations**, choose a floor, clip and entity, then select **Apply mapping** and **Save**. Unassigned light circuits run locally as previews.

Tap the [**Assist microphone**](docs/card.md#navigate-with-assist) to choose an assistant or chat. Hold until **Listening** appears, speak, then release. Zen Baan checks navigation first. Try “Show me the second floor” or a room alias. Focus a room and say “Turn on the light” or “เปิดไฟ” to control its linked lights exposed to Assist. Other requests go through your selected Home Assistant pipeline, which can operate devices. For AI navigation, choose a tool-capable agent with **Device control** enabled.

In **Edit card → Home**, turn off **Use Assist on hold** for navigation only, **Allow voice input** for text only or **Show Assist button** to hide Assist on this card. All three switches default to on.

For a shared dashboard, open **Home → Opening view**. Set a default for everyone, then choose a [starting view for each user](docs/card.md#opening-view-by-user). Everyone can still switch views.

To use the entire dashboard area, select **Panel** as the view type and add Zen Baan as the only card. Leave **Height** on **Auto** or remove the old pixel height from YAML. The card fills the space below the Home Assistant toolbar and follows the dashboard theme. Tap a room to zoom in and use larger buttons. Use the back arrow to return. Set **Room buttons → On focus** for a clear overview.

An overview bulb is lit when any of that room’s lights are on. Tap a lit bulb to turn off the room lights. In **Devices → Room → Turn on from overview**, select any lights you want an unlit bulb to turn on. Leave all unchecked to focus that room. In focus, individual controls appear over the selected room and in the bottom strip. Both show the same device state. Tap another room on the plan to switch focus without operating any lights.

An amber **!** on a light means that it is unlinked and only changes the illustration. On a room bulb it indicates at least one unlinked circuit. Map lights in **Rooms**.

Under **Devices → Room**, assign one or more **Cameras** to each room or outside area. Tap **Cameras** in the overview to choose an area or open it in a focused room to start there. Swipe across the picture or use the arrows to change feeds. Only the selected camera loads. An active stove shows its room name on that floor’s overview. Tap it to focus the kitchen. The badge disappears when you focus another room. [Camera and appliance setup](docs/card.md#devices)

For houses with [appliance and fan controls](docs/card.md#appliances-fans-and-pumps), use **Devices** to map washer and dishwasher status, power, independent water pumps, fan oscillation, air purifiers and optional RGB modes. The hob shows power status.

Use **Devices** to name cars and motorcycles and add tyre pressure by wheel, stove status and a TV with hold-for-details. **Animations** accepts a binary or percentage gate sensor with a separate optional toggle switch. A binary door contact also supports an [unlock-only lock](docs/card.md#unlock-only) for doors you lock by hand. Add a [latch problem sensor](docs/card.md#gate-latch-alert) to warn on every floor when the latch fails to engage. Tap a mapped vehicle in the overview or select its name under **Tyres** to see its wheel readings. Add EV charge and range or motorcycle sensors under **Vehicle details**. Only assigned readings appear. Gate switch commands require confirmation every time. **Home** uses the light’s own color and active effect. Sky transitions start an hour before local sunrise and sunset by default.

[Devices and example YAML](docs/card.md#devices) · [Upgrading from 0.3.1](docs/card.md#upgrade-from-031) · [Gate switch and sensor setup](docs/card.md#gate-and-vehicle-setup) · [Room setup and AC examples](docs/card.md#room-controls)

For a manual dashboard card, use the same folder name in `house`.

```yaml
type: custom:zen-baan-card
house: home
quality: auto
```

For a second property, add a sibling folder and a separate card with its own `house` value. Both use the same integration.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Card missing or “Custom element doesn't exist” | Check that Zen Baan is enabled under Devices & services. Restart if requested, then hard-refresh the dashboard. |
| Missing `house.json` | `house: home` reads `/config/zen_baan/home/house.json`. Check spelling, nested ZIP directories and Home Assistant's read permissions. |
| Floor or lighting map missing | Keep every referenced file beside `house.json`. Use simple filenames with lowercase extensions. Subdirectories, symlinks and external URLs are unsupported. |
| No 3D on a tablet | Supply a floor image for Lite. For 3D use a WebGL 2 browser and try Balanced. |
| Updated files still look old | Restart Home Assistant after replacing the integration. Remove any old manually registered Zen Baan module from dashboard resources if the integration is enabled. Reload the dashboard to clear the previous card and model cache. |

[Card and animation reference](docs/card.md) · [Example YAML](examples/card.yaml) · [Development](docs/development.md) · [Publishing](docs/publishing.md)

## License

The Zen Baan integration and dashboard card are licensed under [GPL-3.0-or-later](LICENSE). The bundled Three.js code retains its MIT license and copyright notice.

[releases]: https://github.com/Zen3515/zen-baan/releases
