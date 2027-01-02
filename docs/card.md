# Dashboard and model reference

[Install Zen Baan and add a house](../README.md)

## Using the card

- **Floors** switch locally in each card. The card remembers the camera per floor while mounted. In 3D, drag to orbit, pinch or scroll to zoom, and use reset to restore the overview. The previous floor is blurred below the active floor where configured.
- **Lights** use HA's reported state and brightness. The footer scrolls horizontally. An amber **!** marks unlinked lights you can preview locally. Unavailable linked lights stay visible and disabled. The supported actions are `turn_on` and `turn_off` on `light`, `switch` and `input_boolean` entities. Choose switches that actually control lighting.
- **Display settings → Hide unlinked buttons** hides preview light controls on both floors, including the map and bottom strip. Turn on a preview light first and it stays lit while hidden. Room buttons then affect linked lights only. Switch this setting off to show the preview controls again. The browser remembers the setting and which hidden lights are on for this user and house when local storage is available. Linking a light gives Home Assistant control of its state.
- **Lighting** follows [Home Assistant’s Sun integration](https://www.home-assistant.io/integrations/sun/) and the location configured in HA. The card reads `sun.sun` directly. Under **Home → Display & sun settings**, optional timestamp sensor overrides can replace `next_rising` or `next_setting`. Check HA’s location and the device clock if the times look wrong.
- **Sunrise and sunset lead time** defaults to 60 minutes. In 3D, the sky blends from night through warm morning light to daylight at sunrise. It warms over the last hour before sunset, then darkens as elevation drops to −6°. Lite picks the nearest day, twilight or night image. Set `sun_transition: 0` to use the original horizon and elevation logic. Missing event times fall back to the same logic. Baked shadow directions stay fixed.
- **Countdown** shows the next actual dawn, sunrise, sunset or dusk supplied by HA. The visual lead time never modifies these events. The bar estimates phase start from the previous day. A manual sky selection hides the countdown. Use **Display → Lighting → Follow sun** to resume. No services run when time or floors change.
- **Gate and car** are read-only by default. A cover can report a percentage via `current_position`. A binary open sensor can report on or off. A vehicle tracker or person reports home or away. For a binary presence sensor, on means parked at home. Unknown readings display as unknown. One primary vehicle gets the dedicated Drive preview button and Lite images. Additional 3D vehicles can use Object mappings with separate trackers.
- **Drive out / Return** are local previews, available when neither the gate nor the vehicle is bound. In 3D, the gate opens, the car moves and the gate closes. In live mode, each visual follows its own sensor. A tracker does not imply an open gate. These are illustrations and do not establish physical clearance.

## Navigate with Assist

Choose **Edit card → Home** and save the dashboard after changing these switches. They apply to this card for everyone who opens it. All three default to on.

| Setting | When turned off | YAML |
| --- | --- | --- |
| Show Assist button | Hides Assist and stops active voice input. Re-enabling it restores your voice preference. | `show_assist: false` |
| Allow voice input | Replaces the microphone with a chat button. You can type and use suggestions. Both hold-to-talk and the microphone inside chat are disabled. | `assist_voice: false` |
| Use Assist on hold | Limits a long press to navigation. Chat can still control devices. | `assist_fallback: false` |

These settings leave Home Assistant’s own Assist button and other cards unchanged. Use the microphone beside **Display settings** on the card.

- **Hold to talk.** Wait for **Listening**, say “Show me the second floor” and release. The indicator shows the focused room and assistant. Slide away or press Escape before releasing to cancel. On a keyboard, focus the microphone and hold Space.
- **Tap to chat.** Pick an assistant, then type a request or tap a suggestion. The microphone inside chat uses the selected Home Assistant speech provider, which may be cloud-based. Tap it to start and again to stop. Recording ends automatically after 12 seconds. The card uses the preferred assistant until you select another one or reload.
- Try “Next floor”, “Go upstairs” or “Go to the office”. For rooms with the same name, include the floor, as in “Show Bath on the fourth floor”. If your model includes an exterior, try “Show the whole house” or “Show the roof”.

### How requests are handled

Hold-to-talk and chat share these steps when **Use Assist on hold** is on.

1. Zen Baan checks the transcript locally for a complete floor, room or alias match. An ambiguous name prompts you to clarify. Neither case calls an AI agent.
2. For simple light commands like “Turn on the light”, “Switch the lights off”, “เปิดไฟ” and “ปิดไฟห้องนี้”, the focused room supplies the targets. Without a focused room, the card asks you to select one. The local shortcut never sends a whole-house command or retries through an agent.
3. Other requests, including those naming a different room, enter the intent stage of the [selected Assist pipeline](https://developers.home-assistant.io/docs/voice/pipelines/). Home Assistant handles its sentence triggers, local intent preference and conversation agent. For LLM fallback, tap the mic and choose an assistant configured with an LLM. The built-in agent works without an LLM.

**Room light setup.** Link individual light circuits under **Edit card → Rooms**. [Expose those entities to Assist](https://www.home-assistant.io/voice_control/assist_expose_devices/) in Home Assistant. The user needs read and control access. Light circuits linked to a switch or toggle helper also work. Unlinked previews, unavailable lights, read-only controls and groups that report a member list are skipped. With `room_lights` configured, “on” uses the room’s preferred lights. Otherwise “on” uses all eligible lights in that room. “Off” covers every eligible light in the room. The card checks the current room and bindings again before sending individual commands.

**Other device commands.** The card supplies the focused room, its aliases and a matching Home Assistant area when the exposed lights identify one. For an LLM this is guidance. The assistant keeps its usual device permissions. Name the target explicitly for requests outside the local shortcuts. Once a request has reached Home Assistant, cancelling a reply cannot undo device actions.

### Room names and aliases

Open **Edit card → Rooms**, expand a floor and room, then enter a name under **Assist aliases**. Tap **+**, press Enter or paste several names separated by commas. Remove a name with **×**. Save the dashboard. The original room name and entity assignments stay the same. Search the editor by alias, room, floor, light name or linked light entity.

For example, add `ห้องทำงาน` to Office. Say “ขอดูห้องทำงานหน่อยครับ” or type “ห้องทำงาน”. If two floors use `ห้องน้ำ`, include the floor in the request, as in “ห้องน้ำชั้นสอง” or “ชั้น 2 ห้องน้ำ”. With voice, select an assistant that transcribes the language you speak. The local matcher uses complete names. AI agents can use the same aliases through the navigation tool.

Each room in `house.json` can provide an optional `aliases` list. The card’s `room_aliases` overrides that list for a given room ID. An empty list disables the house aliases for that room. **Restore** returns to the house list. Each room accepts up to 12 names of 64 characters each. Changing the house folder clears custom aliases. Keep private names out of shared examples.

```yaml
room_aliases:
  office: [ห้องทำงาน, ออฟฟิศ]
  bathroom: [ห้องน้ำ]
```

### Local speech setup

Open Home Assistant over HTTPS or localhost and allow microphone access.

**Android Companion app.** Tap the toolbar microphone to open chat. Tap the text field to bring up the keyboard. For hold-to-talk, choose an assistant with a local Wyoming speech-to-text service such as Whisper. The card skips the browser speech pack check in the app because it can cause Android WebView to restart. If the permission prompt interrupted your first recording, hold the microphone again.

**Supported browsers.** The card checks for an [on-device speech pack](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API#on-device_speech_recognition) in the assistant’s language. Where supported, tap the toolbar microphone and choose **Install** to download a pack. With on-device recognition, audio stays in the browser and only the transcript goes to your Home Assistant server for matching.

If on-device recognition is unavailable, the shortcut can use the selected assistant’s [Wyoming](https://www.home-assistant.io/integrations/wyoming/) speech-to-text service. For local transcription, configure a self-hosted service such as Whisper in Home Assistant. Audio then goes to that service via Home Assistant. Without either option, the card shows setup guidance. There is no automatic fallback to cloud speech.

### Conversation agents

**Built-in Home Assistant agent.** Simple floor and room requests work locally. No extra entity, YAML, or AI provider is required. If Assist is enabled on the card but its button is missing, check that the [Assist pipeline integration](https://www.home-assistant.io/integrations/assist_pipeline/) is enabled and refresh the dashboard.

**AI conversation agents.** Use an agent that supports tool calls and enable Home Assistant's **Device control** API for that agent. On Home Assistant versions with the [LLM tools platform](https://contributors.home-assistant.io/core/internals/llm-api/), Zen Baan offers the agent `zen_baan__navigate` for each request submitted through the card. The tool only selects an existing view or room. The selected agent retains its usual Home Assistant permissions for other requests.

Only the requesting card receives the destination. The global Assist button, other tabs and other cards have no navigation target, even for the same signed-in user. Closing the dialog discards a pending view change. Each submission starts a fresh request, so include the room and floor together when clarifying.

Local transcription keeps the audio on your device or Wyoming service. If the request reaches an AI agent, that provider may receive the transcript and room context. The navigation tool shares floor labels, room names, aliases and the current view. It does not send model files, images, device bindings or browser identifiers.


## House and roof views

If the house includes an exterior, the selector adds **House** and **Roof** alongside the floors. In **House**, orbit the assembled building in 3D and use the existing gate and vehicle controls. Mapped windows respond to the room lights. Select a floor to return to its cutaway and room controls. Changing views leaves Home Assistant entities alone.

**Roof** looks straight down with north at the top. The arrow marks north and the gate label shows the front bearing clockwise from north. In 3D, drag to pan or pinch to zoom. On models with a close-up, use **Focus roof** and **Full plot** in either 3D or Lite.

**House** can also show outdoor light buttons supplied by your model. Map them under their original floor in **Rooms**. A button shares its state with the same circuit on the floor. Hiding unlinked buttons leaves the lights in their current state.

**Preview solar** shows the optional panel layout supplied with the model. It starts off and follows you between House and Roof until you reload the card. If the model includes a module rating, the button shows the array’s total DC nameplate capacity in kWp. The layout is illustrative. Confirm roof dimensions, clearances and shading with your installer. The card does not estimate actual output.

The exterior files belong in your [private house folder](development.md#add-an-exterior).

### Opening view by user

Edit the card and expand **Home → Opening view**. Choose **Default for everyone** and then select a starting view beside any account under **By user**. Save the card. Choose **Use default** to clear a personal choice. **Automatic** opens the first floor in the model. Houses with an exterior also offer **House** and **Roof**.

For example, the family tablet can start on the ground floor while a resident's phone opens upstairs. Sign the tablet into a separate account if you want it to start somewhere different from your phone. Open the editor as an administrator to list active accounts. Only the editor requests that list, when you expand **Opening view**.

The card uses the signed-in Home Assistant user ID. Each card has its own choices. The starting view applies when the card opens or the account changes. Sensor updates leave the selected view alone. These settings do not restrict which floors anyone can see.

The visual editor writes the IDs for you. For YAML, replace the example keys with actual Home Assistant user IDs. Use the floor IDs from your model. Keep quotes around `'@house'` and `'@roof'`.

```yaml
default_floor: ground
user_floors:
  '0123456789abcdef0123456789abcdef': upper
  'fedcba9876543210fedcba9876543210': '@house'
```

An account with no personal choice uses the shared default. The same applies if its selected floor was removed from the model. Changing the house folder in the editor clears both the shared and personal opening views.

## Room controls

Choose **Panel** for an edge-to-edge single-card dashboard. Keep the default height for automatic resizing. Other view types use a 540 px card by default. The background respects dark mode even in daylight.

Open **Rooms** directly or choose **Rooms & lights** on **Home**. Each floor and room shows the number of linked lights out of its total. Expand one to change the assignments. Look under **Other lights** for circuits without a room, or **Floor lights** if the floor has no rooms. Unassigned lights remain local previews. **Devices** inside a room opens that room’s device settings.

Each mapped circuit gets a button. To override its tap action, use the same entity and room in **Extra buttons**. To add a sensor, fan, button or AC, use **Add button** inside a room. Choose an entity, tap action and one or more rooms, then **Add button → Save**. Open **Rooms → Extra buttons** to edit saved entries. A single AC assigned to multiple rooms has one device state and one target temperature.

```yaml
type: custom:zen-baan-card
house: home
entities:
  living: light.ceiling
controls:
  - entity: climate.downstairs
    rooms: [living, dining]
    name: Downstairs AC
    action: climate
  - entity: sensor.temperature
    rooms: [living]
    action: more-info
  - entity: switch.reading_lamp
    rooms: [living]
    action: toggle
```

Room IDs come from `house.json`. An extra light button controls the entity. Map that entity under **Rooms** as well to illuminate an existing circuit in the model.

| Tap action | Supported entities |
| --- | --- |
| `climate` | Climate entities. Adjust a single target in device steps and select the unit’s reported HVAC modes. For range controls, fan speed or other features open **More details**. |
| `toggle` | Lights, switches, fans and input booleans |
| `press` | Buttons and input buttons |
| `activate` | Scenes |
| `more-info` | Open the standard Home Assistant entity dialog |
| `none` | Display state only |

Each overview bulb shows whether any circuit in the room is on. Tap a lit bulb to turn off the controllable lights in that room. Only lights participate. AC, sensors, gate controls and devices configured as read-only are left alone. When the room is dark, only the lights checked under **Devices → Room → Turn on from overview** turn on. Leave all unchecked to focus the room without turning anything on. To enter a lit room without changing its lights, tap the surrounding floor or choose it from **Rooms**. In focus, the same individual controls appear over the selected room and in the scrollable strip below the plan. Tap either copy to use its configured action. With many controls or a narrow view, swipe the row to see more. The strip stays available if the room is panned out of view. Tap the floor of another room to switch focus. If a button appears under your finger during the transition, it takes a new press on that button to activate it. Unlinked circuits stay available for previews in focus and in the bottom controls. The back arrow restores the previous camera. Escape dismisses an open panel or exits focus.

The 3D renderer reuses up to two floor models per mounted card. The lower storey stays blurred below the upper one. Lite enlarges the fixed image instead. Reduced motion skips the camera animation and floor fade.

### Add room geometry

Add these fields to the corresponding floor object. Bounds use `[minimum X, minimum Z, maximum X, maximum Z]` in scaled scene units. The optional anchor uses `[X, height above the floor, Z]`. Use unique room IDs across all floors. Link a circuit to its room with `room`. For Lite use a matching orthographic camera and export images with the same framing.

```json
{
  "id": "ground",
  "model": "ground.glb",
  "camera": { "target": [0, 0.2, 0], "span": [12, 8] },
  "rooms": [
    { "id": "living", "name": "Living room", "bounds": [-4, -2, 0, 2], "anchor": [-2, 0.4, 0] },
    { "id": "dining", "name": "Dining room", "bounds": [0, -2, 4, 2] }
  ],
  "zones": [
    { "id": "living", "name": "Ceiling", "room": "living", "at": [-2, 2.5, 0] }
  ]
}
```

## Gate and vehicle setup

1. Open **Animations** and select **Gate**. Keep `Gate_Open` as the forward clip, `Gate_Close` as the return clip and **Follow position** as the trigger. Existing binary mappings still work. Leave synchronization on.
2. Select the **Gate position sensor**. Use a `binary_sensor` with `on` for open and `off` for closed, or a `sensor` with values from 0 to 100. Check **100% means closed** for a reversed percentage sensor. A value of 72 then displays as 28% open. Leave the checkbox clear when 100% means open. Invalid and out-of-range readings are unknown. With only this sensor, the card reports position without sending commands.
3. For a relay-operated gate, select a **Gate toggle switch**. For a door that only unlocks, use [Unlock only](#unlock-only) below. Tapping the gate asks **Open the gate?** or **Close the gate?**. For a partially open gate the card shows the percentage and asks before toggling. Cancel, Escape or a tap outside dismisses the prompt. It also expires after 30 seconds or if the sensor or switch changes. Confirming sends one [Home Assistant switch toggle](https://www.home-assistant.io/integrations/switch/). Use this option for a switch where a change of state triggers the gate. There is no automatic second pulse or retry. Only binary sensors use **Sensor timeout**.
4. Choose **Apply mapping** and save the card. For a percentage sensor, leave **Smooth position updates** enabled. Timing fields are optional. If you know the full opening and closing times, you can enter them to set the initial pace. Leave closing blank to reuse the opening time.
5. Select **Vehicle**. For the SUV, use `SUV_Drive_Out` and `SUV_Reverse_In`. Pick **Away / home** and a presence entity. A binary presence sensor reports `on` for parked and `off` for away. A device tracker reports `home` for parked. Apply the mapping and save the card.

### Unlock only

For a door you close and lock by hand, keep its existing **Gate** mapping, floor and clips. Use **Follow position** or **On / off** with synchronization enabled.

1. Under **Gate position sensor**, select the [binary contact](https://www.home-assistant.io/integrations/binary_sensor/). By default, `on` means open. Check **On means closed** if the raw state is `on` when closed.
2. Clear **Gate toggle switch** if assigned. In **Door lock · unlock only**, select the separate `lock.*` entity. Check the editor's door and lock readings against the physical door.
3. Select **Apply mapping** and save. A closed door and a lock reporting `locked` enable **Closed · Unlock**. Tap it and confirm **Unlock door**. The card sends one [`lock.unlock`](https://www.home-assistant.io/integrations/lock/) request. It never sends a lock, open or toggle command to that lock.

The contact alone drives the illustration. A service response or lock state change cannot open the illustrated door. The button waits for the contact to report open. A failure or timeout shows a warning without retrying. An open door, a disconnected dashboard, an unavailable sensor or a lock outside the locked state disables unlocking. Closing and locking by hand send no commands. Leave both actuator fields empty for read-only status.

For YAML, merge these example fields into the existing `id: gate` item in `animations`. Use your own entity IDs and remove any `gate_switch` field.

```yaml
entity: binary_sensor.front_door
gate_lock: lock.front_door
on_means_closed: false
```

If the card uses the house's default clips without an `animations` list, assign the contact to `entities.gate` and the lock to `entities.gate_lock`. Set `on_means_closed` at card level if needed.

### Gate latch alert

If the door can close without the latch fully engaging, select **Animations → Gate → Gate latch problem**. Pick a separate `binary_sensor.*` that reports `on` for a fault. Use **Apply mapping** and save the card. Keep synchronization enabled with **Follow position** or **On / off**.

When the sensor is on, **Gate latch not fully engaged** stays visible across floors, even with a closed contact. In homes with a [latch position](modeling.md#mark-the-gate-latch), a red warning triangle follows the lock in the gate and house views. Tap the triangle or the alert to inspect the sensor in Home Assistant. An `off` reading clears both. Missing, unknown or unavailable readings and a disconnected dashboard show a grey **Gate latch sensor unavailable** message without the triangle. Leave the field blank to hide both messages.

The alert is read-only. **On means closed** applies only to the door contact. Changes to the latch reading dismiss a pending confirmation and never send a command. The warning appears in the card only.

For YAML, add `gate_latch_problem: binary_sensor.gate_latch_problem` to the existing `id: gate` animation, substituting your sensor ID. With the default house clips and no `animations` list, use `entities.gate_latch_problem` instead.

### Smooth gate motion

**Percentage sensors.** The badge shows the latest valid measurement. Confirming a toggle sends one switch command. The button is disabled while Home Assistant handles that request. The gate stays at its measured position until the sensor changes. A successful switch call says only that the request succeeded. If Home Assistant rejects the command, the card shows an error.

The 3D gate follows the same path whether you use the dashboard or a physical remote. With **Smooth position updates** enabled, it moves linearly toward each new reading and adjusts to the sensor’s reporting interval. If the readings stop at 42%, it stops at 42%. It can trail the sensor by about one reporting interval. A new sample retargets the movement from the current visible position. A partial stop or a long trip never triggers a confirmation timeout. Existing `gate_timeout` values are ignored for percentage sensors.

Turning smoothing off uses the configured travel time or clip speed to approach each reading. Sliding gates compensate for acceleration baked into the clip in both modes. Rotation-only gates keep their original curve. Reduced motion applies readings immediately. Lite shows fixed open or closed images with the actual percentage on the badge.

**Binary sensors with a toggle switch.** After a confirmed command the illustration starts immediately and displays **Opening…** or **Closing…**. A second command is blocked until the sensor confirms the change, the request fails or the timeout expires. If the sensor does not confirm, the card returns to the reported state and displays a warning. Enter the full trip times for the best match. Automatic timeout is five seconds beyond the longer configured trip, with a minimum of 15 seconds. You can override this with a value from 3 to 180 seconds.

An unavailable gate sensor or switch disables the command. Vehicle presence changes never operate the physical gate.

If no gate sensor or actuator is assigned, tap the gate status and confirm for a local preview. Gate lighting is separate. The gate bulb only affects the lanterns in a model with a separate lighting circuit. Lite shows the open or closed image when the house includes those assets.

For a card without a custom `animations` list, these example fields go under the card. Replace all example device IDs with your own before use. Merge existing `entities` mappings. If you already have an `animations` list, use the visual editor instead. It stores the gate sensor as `entity`, the command switch as `gate_switch`, and inversion as `invert_position` on the gate rule. For a binary sensor, put `gate_timeout` on that rule too. The three timing and smoothing fields below also go on that rule when using `animations`.

```yaml
entities:
  gate: sensor.front_gate_position
  gate_switch: switch.front_gate_toggle
  vehicle: binary_sensor.suv_present
  porch: light.front_door
  main_strip: light.upstairs_bedroom_cove
  main_flower: light.bedside_flowerpot
invert_position: true
gate_open_seconds: 12
gate_close_seconds: 15
gate_smoothing: true
```

## RGB and tunable white lights

Tap a linked light for power. Hold its button for half a second, or press **Shift+Enter** with the button focused, to open the Home Assistant light dialog without switching power. This works on individual light buttons in the floor controls, on the map and in the room dock. Home Assistant shows the brightness, white temperature, color and effects supported by that entity. A switch or an unlinked preview has no light dialog.

For a tunable white fixture, enable **Follow RGB color** in Studio so 3D and Lite use a dynamic tint. A house profile can also mark the zone with `"color_temp": true` alongside `"rgb": true` to omit the rainbow setting for a white-only light. The card uses the reported Kelvin temperature or legacy mired value for the white tint. The tint is an approximation. Power and brightness follow the linked light.

Use **Rooms** to map a single RGB `light.*` entity. The glow waits for Home Assistant to confirm power and report a color or effect. If the light reports white mode, the glow uses white. The fixture, its light and its indicator use the reported `rgb_color`, with `hs_color` as a fallback. When the [light entity](https://contributors.home-assistant.io/core/entities/light/) reports a running `effect`, the card shows a rainbow loop. An available `effect_list` alone never starts the loop. Off, none, solid, static and similar steady effects show the actual color. If the device silently cycles colors without reporting an effect, the display follows whatever color updates HA receives. Reduced motion uses a steady color.

### Upgrade from 0.3.1

Keep the same card, house folder, floor IDs, circuit IDs, controls, animation mappings and Panel view. New mappings start empty. Existing `light_modes` mappings are accepted as read-only fallback signals for integrations without an `effect` attribute. An explicit static or running effect takes priority. The separate Rainbow button is gone. Old unlit room bulbs still focus their room until you choose a light. No conversion script or automatic dashboard write is needed. An older house manifest supports the new controls. Add the optional fixture geometry below for screen and cooktop highlights.

### Upgrade from 0.4.0

Existing single-light choices remain selected. No dashboard rewrite is needed. Keep your current GLBs. Optional [vehicle portraits](development.md#export-fixed-views) allow Lite to show each vehicle from a fixed camera. Without them, the pressure list still opens a wheel diagram.

### Upgrade from 0.4.1

Update the integration and restart Home Assistant. Refresh the dashboard on each device. Your house files, light selections and other mappings are unchanged. Cameras start unassigned.

## Devices

Open **Devices** in the visual editor. Select a room or outdoor area to assign cameras, overview lights, a stove or a TV. Choose a vehicle, enter an optional display name and select wheel sensors and optional vehicle details. Renaming changes the tyre heading and associated animation badge without changing clips, model node IDs or entity mappings. Save the card once the mappings are complete.

- **Turn on from overview** accepts one or more circuits or extra lights. Without a selection, an unlit bulb only focuses the room. A lit room bulb turns off active controllable lights. The bulb beside the room selector performs the same action in focus. Tap the room itself to focus without operating anything. In 3D, taps use the visible model surface, with a floor-plane fallback. Lite uses room bounds projected onto the fixed camera.
- **Unlinked lights** carry an amber **!** in the lower strip and focused controls. The overview room bulb and room switch carry it if any circuit is unlinked. A tap on an unlinked bulb changes the rendering locally. A linked entity that is unavailable stays disabled. Link a circuit in **Home** to remove the badge.
- **Stove** accepts a binary sensor, switch, input boolean or instantaneous power reading. Any positive reading counts as on. Use an on/off sensor if standby power stays above zero. Avoid accumulated energy readings such as kWh. If the model defines any `fixtures.stove` positions, the stove field and indicators appear only for rooms with a stove. Models without these positions still support manual assignment. The floor overview shows the room name with **Stove on** and a reading when available in W or kW. The indicator stays visible in that room and disappears in other rooms and on other floors. Tap to focus that room, then tap again for Home Assistant details. The cooktop glows on a model with a stove surface. Heat marks show the whole stove is on. They do not identify individual burners or surface temperature. The card never sends a cooking command. Off clears the indicator. A missing sensor shows **Stove unknown**.
- **Cameras** accepts multiple `camera.*` entities per room. Select the first camera, then **Add entity** to include more. A camera may appear in multiple areas. The viewer uses names from Home Assistant and the order configured for that room. Only mapped areas appear.
- **Viewing cameras**. Tap **Cameras** in the overview to pick a room or area, or open it while focused on a mapped room to go there directly. The count shows distinct cameras across the house in overview and cameras for that room in focus. Swipe horizontally on the picture, press the arrow keys or select a name to change cameras. The area selector also reaches other floors. **Camera details** opens Home Assistant. Close or press Escape to restore the prior floor and focus.
- **Playback** uses Home Assistant’s [Picture entity card](https://www.home-assistant.io/dashboards/picture-entity/) with live mode requested. Actual streaming depends on the camera and Home Assistant setup. Choose **Snapshot** to use stills instead. Outside Lovelace a snapshot can be refreshed manually. Only the active feed is mounted. Switching, hiding or closing the viewer disconnects the previous feed. Camera mappings contain entity IDs only. Leave credentials and stream addresses in the camera integration.
- **TV** accepts a power sensor or a media player. For separate devices, set **TV · power status** to the sensor and **TV · hold for details** to the media player. A media player alone provides both. When the power reading is missing, unknown or unavailable, or the dashboard disconnects, the TV turns grey and its screen stops glowing. The focused control shows **N/A** until a valid reading returns. The overview icon focuses the room. A TV with a model position but no linked entity has a local preview button in room focus. For a linked TV, tap the focused button for the state entity. Hold for half a second or use Shift+Enter for the player’s [Home Assistant details](https://www.home-assistant.io/dashboards/actions/). Neither gesture toggles power.
- **Tyres** appears on floors with mapped vehicle sensors. The diagram shows the front at the top. Cars have FL, FR, RL and RR selectors. Motorcycles and scooters have Front and Rear. Link at least one wheel or vehicle sensor to enable a vehicle. The button reads **Vehicles** if any of the visible vehicles has no wheel pressure sensors. Tap a reading for details. Unmapped wheels stay blank, unavailable readings show a dash and zero stays zero. Readings keep their units. The display rounds pressure to one decimal place for cars and up to two for motorcycles.
- **Individual vehicle view** opens when you select a name or diagram under **Tyres** or tap a mapped vehicle in the floor overview. Drag to rotate the model in 3D. Dashed lines indicate wheels on the far side. Use the arrows to change vehicles, the tyre button to return to the list and the back arrow to return to the house. The view shows the parked model even when the vehicle is away.

- **Vehicle details** accepts read-only sensors. Battery and estimated range appear only on the selected car. For a motorcycle, the engine, handlebar and temperature readings follow the model as it rotates. Add two child nodes named after the vehicle with the suffixes `_EngineL` and `_EngineR` at the centers of the left and right engine covers for a precise pointer. The Lite vehicle exporter stores the projected point in `inspection.engine`. Older models use the space between the wheels. Add front or rear tyre temperature and TPMS sensor battery percentages independently. Use the individual view for these readings. No entity IDs are inferred from vehicle names.
- **Distance and speed** use km and km/h. The card converts miles, mph and m/s when Home Assistant reports those units. Supply percent sensors for battery and throttle, volts for the engine battery and rpm for engine speed. Temperatures retain °C or °F. The fuel rate uses the original sensor unit. Missing and unavailable detail readings stay hidden. Zero remains visible.

For YAML, merge the relevant card fields, replacing example IDs. Each vehicle key is its case-sensitive GLB node name from `vehicles` or `vehicle.node`. Each room accepts one circuit ID, an additional `light.*` control or a list of those values.

```yaml
sun_transition: 60
room_lights:
  living: [living_spots, living_strip]
cameras:
  living: [camera.sofa, camera.tv_wall]
  kitchen: [camera.cooktop, camera.dining_side]
  carport: [camera.driveway, camera.front_gate]
devices:
  kitchen:
    stove: binary_sensor.stove_on
  living:
    tv: binary_sensor.tv_on
    media_player: media_player.living_tv
tyres:
  SUV:
    fl: sensor.suv_fl
    fr: sensor.suv_fr
    rl: sensor.suv_rl
    rr: sensor.suv_rr
  SilverSedan:
    fl: sensor.silver_fl
  Motorbike:
    front: sensor.bike_front
    rear: sensor.bike_rear
vehicle_sensors:
  SUV:
    battery: sensor.traction_battery
    range: sensor.range_remaining
  Motorbike:
    speed: sensor.wheel_speed
    rpm: sensor.engine_rpm
    throttle: sensor.throttle
    coolant: sensor.water_temperature
    intake: sensor.inlet_air_temperature
    gear: sensor.gear
    voltage: sensor.ecu_battery_voltage
    fuel_rate: sensor.engine_fuel_rate
    front_temp: sensor.front_tyre_temperature
    front_battery: sensor.front_tpms_battery
    rear_temp: sensor.rear_tyre_temperature
    rear_battery: sensor.rear_tpms_battery
vehicle_names:
  Motorbike: Touring bike
  SUV: Family car
```

In room focus, the light buttons stay together at the center. TV, stove, washer, dishwasher, tower fan and purifier controls follow their model positions. Swing sits beside the fan button. If space is tight, a line connects a displaced control to its appliance. The bottom strip keeps all visible controls available when you zoom in or pan away.

For model authors, a room can include `"fixtures": {"tv": [x, y, z]}` in floor-relative scaled coordinates and `"surfaces": {"tv": [width, height, yawDegrees]}`. A TV faces +Z at yaw zero. A `stove` surface lies horizontally, with height representing depth. Position each surface just above the screen or hob. Without these fields the controls use the room center. Geometry never supplies entity IDs or selects a service. Mark two-wheel vehicles with `"wheels": 2`.

### Appliances, fans and pumps

Tap a supported hob, dishwasher or washer on the floor or its control to open a dedicated view. The **Appliances** shortcut opens the device in the focused room or the first one on the current floor when available. Select another device using the buttons at the top. **Locate** focuses its room, **Details** opens the linked entity, and supported power changes still require confirmation.

Optional room metadata such as `"appliance_images": {"washer": "washer.webp"}` uses a local WebP image for the appliance. Place it next to the house manifest. The card falls back to a built-in illustration if a picture is missing.

The appliance dialog follows your Home Assistant theme. Changing the house lighting between day, dusk and night leaves the dialog colors unchanged.

**Devices** shows fields for the selected room based on its `house.json` geometry. Keep Home Assistant entity IDs in the card. Use the same room and circuit IDs you exported.

| Feature | Room data in the house | Card mapping and behavior |
| --- | --- | --- |
| Washer or dishwasher | `fixtures.washer` or `fixtures.dishwasher` at the display | Use a switch or input boolean for confirmed power commands. A sensor or binary sensor shows status only. Optional `_cycle` and `_remaining` sensors show progress. Power alone never sends a cycle selection. |
| Three-zone induction hob | `"hob_layout": "induction_3"` on a room with a stove surface | The stove entity reports overall power. Individual heating zones have no controls. |
| Water pump | `"water_pump": true` | Choose a dedicated `switch.*` or `input_boolean.*` under **Devices → Room → Water pump**. Light groups leave pumps unchanged. For a toggle helper, the card shows the helper’s state. Your Home Assistant automation controls the physical pump. |
| Tower fan and purifier | `"air_devices": {"tower": "FanBody", "purifier": "AirFilter"}` | Map separate fan or switch entities. Swing follows the fan’s `oscillating` attribute or a dedicated switch. The movable tower node rotates about its local Y axis while powered and swinging. |
| RGB effects | A zone with `"rgb": true` and a room ID | Set the light in **Rooms**. For lights without an effect attribute, select the optional mode signal in **Devices**. Each RGB circuit has its own setting. |

For example, these card fields connect two rooms and a light circuit.

```yaml
entities:
  reading_strip: light.reading_strip
devices:
  utility:
    washer: switch.washer
    washer_cycle: sensor.laundry_phase
    washer_remaining: sensor.laundry_minutes
    water_pump: switch.utility_pump
  study:
    tower_fan: fan.study
    purifier: fan.filter
fan_speeds:
  study: [30, 60, 100]
light_modes:
  reading_strip: binary_sensor.reading_effect
```

In **Devices**, select a room with a tower fan. Choose a `fan.*` entity under **Tower fan · power and speed**. For fans with percentage control, tapping **Speed** sends the next percentage to that fan. The button shows the reported value and waits for feedback before accepting another tap. Hold it for the native fan controls. Power and swing stay separate. Speed is disabled while power is off. A dedicated power switch supports on/off only.

Enter **Fan speed cycle (%)** in tap order, such as `30, 60, 100`. The next tap after 100 returns to 30. Use at least two different whole numbers from 1 to 100. Clear the field for 25, 50, 75 and 100. The editor shows how these map to the fan’s supported levels and skips duplicates. After an external change to a value outside the list, the next tap chooses the next higher saved speed, or the first when there is none.

Optional fields for hand-authored models and post-export scripts follow the same coordinate conventions as the rest of the manifest.

- A room’s `fixture_hide` maps a fixture key to GLB name prefixes. For example, `"fixture_hide": {"washer": ["Upper shelf"]}` hides the shelf only during that appliance’s close-up.
- Use `fixtures.tower_fan` and `fixtures.purifier` for positions in both 3D and Lite. Each is an `[x, y, z]` point relative to the floor. In 3D the card can also locate the named `air_devices` objects automatically. Controls without a position stay in the center row.
- For LED dots on the tower and purifier, add `"indicators": {"tower": [[0, 1, 0, 0.01]]}` inside `air_devices`. Each entry is local X, Y, Z and radius in model units.
- A floor’s `"ambient_clips": ["FishLoop"]` repeats named GLB clips in 3D without an entity. Explicit animation bindings take precedence over background motion. For a powered ceiling fan, bind the rotor clip to its entity in **Animations** and choose a loop. Lite uses fixed images.

### Standalone purifier, soundbar and adjustable desk

In **Devices**, choose the floor and room. These fields appear when the room in `house.json` includes the matching geometry. Merge the keys you use into the existing room mapping.

```yaml
devices:
  study:
    purifier: fan.study_filter
    soundbar: media_player.study_audio
    desk_up: button.study_step_up
    desk_down: button.study_step_down
    desk_sit: button.study_sitting_preset
    desk_stand: button.study_standing_preset
    desk_height: sensor.study_height
```

- A purifier can work on its own. Set `"air_devices": {"purifier": "AirFilter"}` with the GLB node name and add `fixtures.purifier` for the control location. Tap to toggle a fan or switch.
- Set `fixtures.soundbar` under the TV. Tap its control to open the soundbar’s Home Assistant media controls. It has its own `media_player` entity, independent of the TV.
- For a room with `"water_pump": true`, set `fixtures.water_pump` to a floor-relative `[x, y, z]` point to place the pump button there in room focus. Omit the point to keep the button in the center row.
- Set `fixtures.desk` at the desk. Each direction or preset uses a distinct `button` or `input_button`. One tap sends one press. Use step buttons for Up and Down. A helper needs an automation to move the desk. Leave unsupported actions blank.
- With no desk mappings the panel simulates movement locally. Once mapped, only configured commands are offered. An optional height sensor accepts mm, cm, m or in. Height alone gives a read-only panel. The live display follows measurements even if commands come from another controller.
- For movement in 3D, group the desktop and moving parts in one GLB node and add `"desk_lift": {"node": "DeskLift", "seated_cm": 70, "standing_cm": 110, "units_per_meter": 1}` to the room. Export the node in its seated position with parent Y pointing up. Match these example values to the model. Travel is clamped visually. Lite keeps the controls and readout with a fixed image.

## Edit animations visually

1. In dashboard edit mode, open the Zen Baan card editor. On **Home**, enter a house folder such as `home`. Choose **Animations** and a floor.
2. Select an existing mapping or choose **+** for a new one. Give it a name. **Gate** and **Vehicle** use their dedicated dashboard badges. Use **Object** for any other animation.
3. Choose a forward clip. For the return trip, choose a second clip affecting the same objects, or leave **Play backward** selected. **Show model** lets you tap an animated object, orbit the model, play either direction, or drag the timeline. The editor preview runs locally and never issues device commands.
4. Pick an entity, trigger and speed. Keep **Synchronize with entity state** checked to follow Home Assistant. Clear it to retain the entity assignment while using a local preview. Leave **Allow device control** off for a read-only display.
5. Click **Apply mapping** before switching mappings or floors. Finally click **Save** in Home Assistant. Changes belong to this card and leave the house files untouched.

| Trigger | Playback |
| --- | --- |
| Follow position | Reads `current_position`, `percentage` or a numeric state from 0 to 100. Falls back to open/closed or on/off. |
| On / off | Runs forward when active and returns when inactive. |
| Away / home | Drives out when a tracker leaves home and returns when it arrives. An on/off presence sensor counts on as home. |
| Match a state | Runs forward when the raw HA state equals the entered text, such as `cleaning`. Uses the return direction for other known states. |
| Loop while on | Repeats the forward clip while active and resets when inactive. Reduced motion disables looping. |

**Example with a gate and five vehicles.** Clip names depend on your model. Pair `Gate_Open` with `Gate_Close` for a cover and `SUV_Drive_Out` with `SUV_Reverse_In` for a tracker. Alternatively, use `Departure` and `Return` as one vehicle mapping for a coordinated sequence. They animate both the gate and the SUV. The editor flags shared objects and requires explicit confirmation to replace conflicting mappings. The upper model currently has no animation clips.

### Five-vehicle GLB

Install the matching lighting map and house manifest with the GLB. Zen Baan supports animated `Away` vertex alpha, moving contact shadows and vehicle lighting in the baked lighting profile. On models with `LampOff` tracks, the white headlights and red taillights switch on during trips and fade with the vehicle. No extra entity mappings are needed. Each vehicle keeps its own state. The 3D preview fades the vehicle out after its last edge crosses the gate. Returning vehicles fade in while moving.

- For five independent trackers, keep one gate mapping, the SUV as **Vehicle**, and add the other four as **Object** mappings with the **Away / home** trigger. Select the vehicle-only clips in [the mapping example](../examples/five-vehicles.yaml). Replace the sample entity IDs with your own. Each live entity drives its own pose. Map the real gate separately.
- For one coordinated scene, pair `All_Departures` with `All_Returns`. This opens the gate once, sends the five vehicles through one at a time and closes the gate. The individual `*_Departure` and `*_Return` clips also animate the gate. Use one coordinated mapping at a time because they share tracks.
- The standalone house viewer includes individual trip buttons and a queue. On the dashboard, the primary vehicle has the dedicated Drive button. Lite keeps its fixed parked/away images for the primary vehicle. Additional mappings show their status without 3D motion.

**Device control** is optional for synchronized covers, lights, switches, fans and input booleans. Enabling it makes the dashboard badge open Home Assistant's own entity dialog. Playing, scrubbing or selecting an animation never calls a service. Trackers and sensors remain read-only.

**Lite** supports choosing clips and mapping entities. The authenticated server reads the model’s JSON metadata, so browsing names does not download any geometry. 3D playback, scrubbing and picking require WebGL 2 with Auto, Balanced or Ultra selected. Lite shows status and any available fixed images.

### YAML and migration

See the [two-entity example](../examples/animations.yaml). Omit `animations` to inherit the gate and vehicle defaults from `house.json` and their bindings from `entities`. The first applied edit moves those two bindings into the card’s complete `animations` list and retains the light and sun bindings. An empty list removes all animation mappings. Each ID must be unique across the card. The special IDs are `gate` and `vehicle`. Use any other simple ID for a custom object. Available modes are `position`, `binary`, `presence`, `match` with `on_state`, and `loop`. Speeds are 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3 or 4 times the clip speed.

## Card options

| Key | Default | Meaning |
| --- | --- | --- |
| `house` | Required | Folder name, up to 64 letters, digits, underscores or hyphens |
| `title` | Home name | Card heading |
| `default_floor` | First floor in file | Floor ID, or `'@house'` / `'@roof'` for houses with an exterior |
| `user_floors` | Empty | Home Assistant user IDs mapped to starting views for this card |
| `quality` | `auto` | `auto`, `ultra`, `balanced` or `lite` |
| `lighting` | `auto` | `auto`, `day`, `dusk` or `night` |
| `blur` | 10 | 0–24 CSS pixels. Zero hides the 3D underlay |
| `height` | `auto` | Fill a Panel view, force `fullscreen`, or specify 320–1600 pixels |
| `markers` | `show` | Use `focus` to show buttons only in room focus |
| `controls` | Empty | Room entities, tap actions, optional names and room IDs |
| `accent` | `"#276356"` | Six-digit hex, quoted in YAML |
| `animations` | House defaults | Complete per-card list of clip mappings |
| `entities` | Empty | Circuit IDs and optional `gate`, `gate_switch`, `gate_lock`, `gate_latch_problem`, `vehicle` and `sun` mapped to HA entity IDs |
| `gate_open_seconds` | Clip speed | Full travel from closed to open, 0.5 to 120 seconds |
| `gate_close_seconds` | Opening time if set, otherwise return clip speed | Full travel from open to closed, 0.5 to 120 seconds |
| `gate_smoothing` | true | Smooth percentage updates in 3D |
| `gate_timeout` | Automatic | Binary gate confirmation only. Percentage sensors ignore this setting |
| `light_modes` | Empty | Legacy fallback for lights without effect data |
| `sun_transition` | 60 | Minutes before sunrise and sunset, 0–180 |
| `sunrise_entity`, `sunset_entity` | Automatic | Optional next-event timestamp sensors |
| `room_lights` | Empty | Per-room light or list to turn on when dark. Empty focuses the room |
| `devices` | Empty | TV, TV details and stove entities by room |
| `cameras` | Empty | Ordered lists of Home Assistant camera IDs by room or outdoor area |
| `tyres` | Empty | Per-vehicle pressure sensors, with `fl`, `fr`, `rl`, `rr` for cars or `front`, `rear` for bikes |
| `vehicle_sensors` | Empty | Optional read-only vehicle details keyed by the same node as the tyre mappings |
| `vehicle_names` | Empty | Custom vehicle labels by node name, up to 64 characters |
| `on_means_closed` | false | Reverse a binary gate contact. With custom animations set this on the gate rule |
| `invert_position` | false | 100% means closed on a numeric gate sensor. With custom animations set this on the gate rule |

The display menu changes the current view. Save defaults in the card editor. Changing the house in the editor clears its entity bindings.

### Graphics

| Mode | Intended use | Behavior |
| --- | --- | --- |
| Ultra | Fast GPUs | WebGL 2, antialiasing, up to 3.5 million main view pixels |
| Balanced | Integrated GPUs and phones | WebGL 2, up to one million pixels, about 30 redraws per second during motion |
| Lite | Older tablets and low-memory browsers | Fixed images and light overlays, no GLB or Three.js download. Vehicle switches between parked and away where images exist. Gate status remains available. |

Auto uses WebGL availability, reported CPU cores and memory, data saver and mobile hints. It cannot identify every GPU. In 3D the card reduces resolution after slow frames, pauses while hidden and avoids continuous drawing at rest. A 3D load failure or lost WebGL context falls back to a floor image when available. For an older wall panel, set `quality: lite` explicitly. The device still needs a browser that can run the Home Assistant frontend and decode your image format.

## Add another house

The [Blender walkthrough](modeling.md) includes a furnished starter house, exact measurements for a first room, naming conventions and the steps to bake, export and install a house.

Start with [examples/house.json](../examples/house.json). Supply your own files. An image-only home can contain one `house.json` and a `plan.webp` beside it.

```json
{
  "name": "Cabin",
  "floors": [
    {
      "id": "main",
      "name": "Main floor",
      "image": "plan.webp",
      "zones": [{ "id": "desk", "name": "Desk", "pin": [60, 42] }]
    }
  ]
}
```

- Order floors bottom to top. Use unique IDs for floors and unique zone IDs across the whole house. Reserve `sun`, `sky`, `vehicle`, `gate`, `gate_switch`, `gate_lock` and `gate_latch_problem`. Keep files directly inside the house folder. Filenames use letters, digits, underscores and hyphens with a single lowercase extension.
- Use `model` for an ordinary self-contained Y-up GLB with embedded textures. No external URLs or extra compression decoders are loaded. Align X and Z origins. `elevation` adds world Y after `scale`. `camera.target` takes world XYZ, `camera.span` takes width and height in world units. Optional azimuth and elevation angles use degrees. List duplicate node names in `hide_below` to hide them when that floor becomes the background.
- Standard GLBs use their existing materials. A zone's `at` position sets a point light in scaled world units relative to the floor elevation. Optional `radius`, `intensity` and `color` control its appearance. Some models use a specialized `bake` profile with vertex sunlight, irradiance maps, material finishes, light positions and bounds. Ordinary imports work without that optional data and have different lighting.
- For animation, export uniquely named glTF clips with standard time bounds. The editor discovers these directly. Optionally set house defaults in `gate.clip` and `vehicle.clip`. The first pose represents closed or parked. The last represents open or away. Use non-overlapping tracks. The `seconds` field sets playback duration for house defaults. Explicit card mappings use each clip’s duration and the selected speed unless a gate travel time overrides them.
- For tablet support include `image` on every floor. Add aligned `night`, `dusk`, a zone's `overlay` and optional `pin` in image percentages. Images can be WebP, PNG or JPEG. Lite blends the room illumination over the base, with blur baked into the upper view. The Lite export is an approximation of live 3D.

### Stair lights shared between floors

Map the light once in **Rooms** on the floor where the stairs start. The next floor can display a second button for that circuit. Both buttons use the same brightness, availability and preview state.

In a baked model, add a `flight` to the lower floor's light zone. Its `node` names the GLB group containing the steps and railing. Place samples above the treads along the climb and at each turn. Each sample contains X, floor-relative height, Z, radius and gain in that order. Ordinary zone spots can still illuminate the surrounding landing. The stair group receives light only from its own circuit, so lights in rooms beneath it do not shine through the steps.

```json
{
  "id": "steps",
  "name": "Stairs",
  "room": "hall",
  "flight": {
    "node": "Flight",
    "spots": [[1, 1.2, -1, 2, 1.2], [1, 2.1, -2, 2, 1.2], [1, 3, -3, 2, 1.2]]
  }
}
```

Add a `light_links` entry on the next floor. Its `node` is the copy of the same flight in that model. The card adjusts the heights for the difference in floor elevations. Keep the circuit ID unique in `zones`. Rebuild Lite to generate a separate overlay for each view.

```json
{
  "light_links": [
    { "id": "steps", "node": "Arrival", "room": "landing", "overlay": "upper-night-steps.webp" }
  ]
}
```

A room may set `"focus": {"target": [1, 1.2, -2], "span": 6, "direction": [1, 1.6, 0.4]}` to frame high steps. The target is relative to the floor. The direction points from the target toward the camera. Lite zooms toward that target and keeps its rendered angle.
