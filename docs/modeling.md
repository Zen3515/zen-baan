# Build a 3D house for Zen Baan

Start with **one room, one light, one floor**. Check the result in the dashboard before modeling the rest. Blender handles the geometry and optional lighting bake. Home Assistant handles the entity IDs and actions.

![Courtyard, a fictional cutaway home shown in the Zen Baan card](courtyard.png)

## Choose a starting point

| What you have | Where to start |
| --- | --- |
| No model yet | [Try Courtyard](#try-courtyard), then [build a room](#build-a-room) |
| A Blender scene | [Organize the floors](#organize-the-floors) |
| A finished GLB | [Use a GLB directly](#use-a-glb-directly) |
| 360° video, Gaussian splat or point cloud | [Build from a walkthrough with Codex](#build-from-a-walkthrough-with-codex) |

## Build from a walkthrough with Codex

Use [Studio’s AI house handoff](https://github.com/Zen3515/zen-baan-studio/tree/main/docs/ai-house) or open `zen_baan_studio/docs/ai-house/README.md` in your local Studio checkout. Give a new chat the private capture folder and both repository paths. Include the original stitched videos, the successful scan revision with camera poses and one measured span when available.

The handoff asks Codex to recover aligned plans, check them against room and ceiling views, write the Blender model, run Studio and test the packaged house. A usable existing reconstruction lets you skip training. The card loads the resulting lightweight GLBs and optional Lite images. Keep the scan, editable model and the project’s `HOUSE.md` private for future changes.

## Try Courtyard

1. Download [the Courtyard example ZIP](../examples/courtyard.zip). This original two-floor example has four areas, six light circuits, a TV, a hob and an animated front gate. The ZIP contains one house and no integration code.
2. [Install Zen Baan](../README.md#install-the-integration) once. Extract the example beside `configuration.yaml`. The file should be `/config/zen_baan/courtyard/house.json`. Use a different folder if you already have a house named `courtyard`.
3. In the dashboard editor, add **Zen Baan** and set **Home → House folder** to `courtyard`. Select **Panel** as the view type for a full dashboard. You can also add this card in YAML.

```yaml
type: custom:zen-baan-card
house: courtyard
quality: auto
```

Tap the living room floor, then **Reading light**. The amber **!** indicates a local preview. Choose night in Display settings to see the change clearly. Try the upper floor and the gate. The gate asks for confirmation even in preview. The TV and stove indicators appear once you map their entities under **Devices**.

## Build a room

### Install the Blender tool

Use Blender 5.0 or newer with its glTF 2.0 exporter enabled. [Zen Baan Studio](https://github.com/Zen3515/zen-baan-studio) is the separate Blender extension. See the [Studio installation options](https://github.com/Zen3515/zen-baan-studio#install) or build it from the Studio repository.

```sh
blender --background --factory-startup --command extension build --source-dir zen_baan_studio --output-dir .
```

In Blender, open **Edit → Preferences → Get Extensions → ▾ → Install from Disk**. Select the built `zen_baan_studio-<version>.zip`. In the 3D Viewport press **N** and open **Zen Baan**. The source archive and the Courtyard house ZIP are different files from the Blender extension ZIP.

To inspect the example, choose **Open Starter House** in a fresh file. This creates an editable scene. In the Outliner, hide `ZB_Floor_upper` with the eye icon to work on the ground floor. Show both floors before export. To follow the tutorial below, start with a new empty file instead.

### Make a cutaway

1. Work in **Object Mode**. Use one Blender unit per metre, set **Scene Properties → Units → Unit Scale** to `1` and keep Blender's Z axis vertical.
2. In **Zen Baan** set **House name** to `Reading nook` and **Folder ID** to `nook`. Choose **Add Floor**, enter `ground` and leave **Base Z** at `0`. This creates `ZB_Floor_ground`.
3. Select that collection in the Outliner. Add cubes with **Shift+A → Mesh → Cube**. In **N → Item** enter the dimensions and locations below. If you already have objects, select them and use **M** to move them into the floor collection.

| Object | Dimensions X, Y, Z in metres | Location X, Y, Z |
| --- | --- | --- |
| Floor slab | 4, 3, 0.12 | 0, 0, −0.06 |
| Rear wall | 4, 0.12, 2.4 | 0, 1.44, 1.2 |
| Left wall | 0.12, 3, 2.4 | −1.94, 0, 1.2 |
| Low front wall | 4, 0.12, 0.4 | 0, −1.44, 0.2 |
| Seat | 1.4, 0.7, 0.45 | −0.7, 0.65, 0.225 |
| Seat back | 1.4, 0.15, 0.5 | −0.7, 0.925, 0.7 |

The slab top sits at Z = 0. The default camera looks from +X, −Y and above. Keep near walls low, omit the ceiling and roof, and leave walkways visible. Use **Ctrl+A → Scale** before beveling static objects. A small bevel catches light. Set colors in the **Principled BSDF → Base Color** input. Viewport display colors alone may export gray.

### Add an interactive room and light

1. Reset the cursor to the origin with **Shift+S → Cursor to World Origin**. Select the ground collection. In **Zen Baan** choose **Room**, enter `den` and confirm. The default Cube Empty covers 4 × 3 metres. It is a tap area and adds no visible walls.
2. Press **Numpad 7** for top view. Move and scale the room box to the interior if needed. Room boxes are axis aligned. Keep their footprints separate. A room may also describe a balcony, garden or carport.
3. Choose **Light**, enter `reading`, and set the marker location to `(0, 0, 2.25)`. Use **Display name** to show `Reading light`. One marker represents one controllable circuit. Add a second marker with its own ID for a second switch.
4. Leave **Room ID** blank for automatic assignment by position. If there is any ambiguity, enter `den`. Set color, range and intensity in the panel. An ordinary Blender point light needs the **Light** role or the naming convention below.
5. Choose **Check Layout**, then **Export House** and select an existing **parent** folder. Studio creates `nook/house.json` and `nook/ground.glb`. It declines to overwrite a previous export. Use a new staging folder each time.

Copy the whole `nook` folder into `/config/zen_baan/`. Create another card with `house: nook`. In **Home**, map **Reading light** to a test light. Check the button and its illumination in the room. You can change that entity later without exporting again.

## Organize the floors

Use one top-level collection per floor. Nested collections can hold furniture. The labels below are examples of Blender names, including their capitalization.

```text
ZB_Floor_ground                 Base Z = 0
├── Architecture                ordinary meshes
├── ZB_Room_den                 Cube Empty
├── ZB_Light_reading            light marker
├── ZB_TV_main                  screen marker
└── ZB_Gate_front               animated object, Action = Front_Open
ZB_Floor_upper                  Base Z = 3
├── Architecture upstairs
├── ZB_Room_bedroom
└── ZB_Light_bedside
```

Build the upper floor above the first, with its walking surface at Z = 3 in this example. Set its **Base Z** to the same number. Align both floors in X and Y. Studio localizes the GLB and records the elevation, so the card applies the height once. The previous floor appears blurred beneath the upper floor. Keep objects and their parents on the same floor.

### Name or assign an object

Studio recognizes the prefixes below. For an existing object you can instead select it, set its **Role** and supply an **ID** where required. Ordinary furniture needs no prefix. Use stable lower-case IDs starting with a letter, up to 48 letters, numbers and underscores. Give each room a unique ID throughout the house and each circuit a unique ID throughout the house. Rename the display label when you want a different caption.

| Example | What to create in Blender | What you map in the card |
| --- | --- | --- |
| `ZB_Room_den` | Cube Empty covering the walkable area | Room controls, cameras and shared AC |
| `ZB_Light_reading` | Light marker at the source | Light, switch or input boolean |
| `ZB_TV_main` | Empty just in front of the screen. Set width and height. Its face points toward −Y before Z rotation. | TV power and optional media player |
| `ZB_Stove_hob` | Empty about 5 mm above the horizontal hob. Set width and depth. | Whole-appliance power sensor |
| `ZB_Gate_front` | Rigid animated mesh or parent with the Gate role and an assigned Action | Primary gate sensor and optional switch |
| `ZB_Vehicle_car` | Animated vehicle root with an assigned Action | Primary presence entity |

**Current Studio limits.** Use one TV and one stove marker per room and one primary gate and vehicle per house. For a second TV or stove, model distinct, non-overlapping areas. For an additional animated gate use a named Action and an **Object** mapping. That mapping does not include the primary gate's confirmation and sensor workflow. Studio reports duplicate dedicated slots during validation.

### Mark the gate latch

To show the [latch warning](card.md#gate-latch-alert) at the lock, add `latch` inside the gate floor’s existing `gate` object in the exported `house.json`. Use the centre of the lock at each end of the animation. Supply floor coordinates in metres as `[x, y, z]` with Y up, before adding the floor elevation.

```json
{ "latch": { "closed": [1.2, 0.1, 0.05], "open": [1.2, 2.0, 0.05] } }
```

Replace the sample points with your own. The 3D card attaches the closed point to `gate.node` in its initial pose and follows the animation. Lite uses the corresponding point for the displayed image and needs the exported camera. Houses without latch coordinates still show the text warning.

### Animate a gate

Select the gate panel or a parent Empty holding its parts. At frame 1 put it in the closed position and keyframe **Location**. At frame 49 slide it open and keyframe **Location** again. At 24 fps that is two seconds. Name the Action `Front_Open` in the Action Editor. Select the gate root and choose **Gate → Action → Front_Open** in the sidebar. Scrub the timeline, return to the first frame and export. The card can play the clip backward to close. Test locally before assigning a physical control. See [animation mappings](card.md#edit-animations-visually).

## Choose lighting and tablet support

| Choice | What it does |
| --- | --- |
| Standard export | Keeps ordinary glTF materials and embedded textures. Uses dynamic point lights. Start here for imported models. |
| **Bake sunlight and shadows** | For rigid, solid-color meshes. Samples visibility on vertices and the floor and exports a matching PNG per floor. Room lights and sun phase still respond to HA. Bake again when geometry moves. |
| Lite images | Fixed views for older tablets. Render them from the exported house with the integration tools. The example ZIP already includes them. |

![The same house at night, with the gate open and the kitchen status active](courtyard-night.png)

To prepare Lite from the integration repository, install its Node dependencies and a local Chrome browser. Use separate, new output directories. Set `CHROME_PATH` to your Chromium executable if necessary.

```sh
npm ci
node tools/export-lite.mjs /path/to/export/nook /path/to/nook-images
```

Copy the **contents** of `nook-images/` into a copy of `nook/`, taking the new `house.json` and keeping the original GLBs and any bake PNGs. Studio's packaging script can also combine them. Every referenced file must sit directly beside `house.json`. Test with **Quality → Lite**. See [development instructions](development.md#export-fixed-views).

To try the result before installing it, generate a standalone preview from the combined folder. Open the HTML in a browser and test the room controls. It simulates changes locally. Keep the file private because it includes the floor images.

```sh
node tools/preview.mjs /path/to/combined/nook /path/to/nook-preview.html
```

## Use a GLB directly

For a quick 3D preview you can skip Studio. In Blender use **File → Export → glTF 2.0**, choose **GLB**, enable **+Y Up**, embed textures and leave Draco compression off. Use one file per floor with its walking surface at local Z = 0 before conversion. Place `ground.glb` beside this `house.json`.

```json
{
  "name": "Reading nook",
  "floors": [{ "id": "ground", "name": "Ground floor", "model": "ground.glb" }]
}
```

This displays the model. For interaction, supply [room bounds, camera and light positions](card.md#room-controls) or use Studio. In manual manifests Blender `(X, Y, Z)` becomes `[X, Z − base, −Y]` for floor-relative markers. Camera targets use world coordinates. The GLB filename is arbitrary when it matches the manifest.

## Before sharing a house

Keep personal floor plans out of public repositories. Anyone signed in to a Home Assistant server can access house files installed on that server. Back up existing house folders before replacing them. Use a separate card for each house. Changing the house folder in the existing visual editor clears its mappings.
