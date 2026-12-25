# Acoustic Locator Card

A standalone Home Assistant Lovelace card for visualizing acoustic events from user-selected Home Assistant entities. It supports a user-supplied map image, live direction and distance, camera positions, an event list, and a heatmap overlay.

**This repository contains only the generic card code.** It does not contain a Home Assistant integration, a server address, MQTT credentials, entity IDs, device identifiers, camera details, a floor plan, or any user-specific configuration.

## Install with HACS

1. Open **HACS** in Home Assistant.
2. Open the menu and choose **Custom repositories**.
3. Add this public GitHub repository and select the **Dashboard** category.
4. Install **Acoustic Locator Card**.
5. Refresh the browser. HACS normally registers the resource automatically.

If you need to add the resource manually, use:

- URL: `/hacsfiles/lovelace-acoustic-locator-card/acoustic-locator-card.js`
- Type: **JavaScript Module**

## Add the card

In a dashboard, choose **Add card** and select **Acoustic Locator Card**. The card has a visual editor. Select the Home Assistant entities that represent your MQTT data, then upload your own map image in the map section.

The uploaded image is compressed in the browser and saved in that card's Home Assistant dashboard configuration. It is **not** sent to GitHub and is **not** included in this repository or HACS releases. The selected entity IDs and all other card settings are also stored in the local Home Assistant dashboard configuration, not in this repository.

### Optional YAML example

```yaml
type: custom:acoustic-locator-card
title: Acoustic Locator
refresh_interval: 5
events_limit: 30
show_cameras: true
meters_per_pixel: 0.1
home_x_pct: 50
home_y_pct: 50
entities:
  detected: binary_sensor.acoustic_detected
  direction: sensor.acoustic_direction
  azimuth: sensor.acoustic_azimuth
  distance: sensor.acoustic_distance
  sound: sensor.acoustic_sound_type
  confidence: sensor.acoustic_sound_confidence
  method: sensor.acoustic_method
  reference: sensor.acoustic_reference_camera
  mqtt_status: sensor.acoustic_mqtt_status
  ai_status: sensor.acoustic_ai_status
  latest_event: sensor.acoustic_latest_event
  events: sensor.acoustic_event_history
  heatmap: sensor.acoustic_heatmap
  cameras: sensor.acoustic_camera_positions
events_attribute: events
heatmap_attribute: cells
cameras_attribute: cameras
```

The example entity IDs are placeholders only. Select the actual entities exposed by your own Home Assistant instance in the visual editor.

## Expected data

The card reads Home Assistant entity states and attributes. It does not connect to a server, broker, IP address, MQTT topic, or external endpoint directly.

- **Live values:** map the direction, azimuth, distance, sound class, confidence, method, detected state, MQTT status, AI status, and reference-camera fields to the appropriate entities.
- **Event history:** select an entity whose state is a JSON array, or whose configured `events_attribute` attribute contains an array of event objects. Supported container keys include `events`, `history`, `items`, or `data`.
- **Heatmap:** select an entity whose state or `heatmap_attribute` attribute contains an array of cells, or an object containing `cells`, `points`, or a `periods` object. Each cell should contain `x` and `y` in metres relative to the house (positive X east, positive Y north), and may contain `count` and `category`.
- **Camera positions:** select an entity whose state or `cameras_attribute` attribute contains an array of objects with `name` and `position: [x, y, z]`, with X east and Y north in metres relative to the house.

The map scale is configured in metres per image pixel. Click the map preview in the visual editor to place the home marker (H). The image upload is resized to a maximum dimension of 1800 pixels and converted to WebP before being stored in the dashboard configuration.

## Important MQTT limitation

A Lovelace card can only display the data that Home Assistant exposes. A latest-event MQTT sensor is not, by itself, a full event log. Likewise, heatmap rendering requires an MQTT/HA entity that publishes heatmap cells. If your producer currently publishes only the current state, direction, distance, AI label and confidence, those values can be shown immediately, but the full event history and heatmap need corresponding history/heatmap entities to be published or created separately.

The card filters every event present in the selected history entity; it cannot retrieve older events that the source entity does not expose.

## Privacy

This project intentionally includes no personal identity, owner name, contact address, private IP address, MQTT broker address, username, password, camera URL, camera name, map image, or entity ID specific to an installation. Configuration is created in the user's Home Assistant dashboard UI and is not sent to this repository.

## Troubleshooting

- **Card not found:** confirm HACS installed the Dashboard repository and refresh the browser cache.
- **Entity selector empty:** make sure the relevant MQTT integration/entities have loaded in Home Assistant.
- **Map not visible:** upload the image through the card editor and save the dashboard.
- **No event rows:** check that the selected history entity exposes a JSON array in its state or configured attribute.
- **No heatmap:** check that the selected heatmap entity exposes `cells` or `points` and that the coordinates use metres relative to H.

## Development

The distributable file is `dist/acoustic-locator-card.js`. The card has no external JavaScript dependencies.
