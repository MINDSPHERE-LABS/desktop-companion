# Rive Animation Integration Guide

This guide explains how to export, structure, and integrate your Rive animation files into the PET companion.

## 1. Directory Structure

Place all exported raw Rive files (ending in `.riv`) inside the character folder directory:

```text
public/
└── assets/
    └── pets/
        └── leaf/                # Character folder
            ├── leaf.riv         # Main Rive file
            ├── manifest.json    # Character configuration manifest
            ├── sounds/          # Click/sleep SFX wav files
            └── thumbnails/      # Preview images
```

---

## 2. Rive State Machine Configuration

The Rive file must include an active State Machine named **"State Machine 1"** configured on the Artboard. 

Our engine updates this State Machine by modifying its inputs.

### 2.1 Required Input Parameters

Configure the following inputs in your Rive State Machine:

| Input Name (System Key) | Type | Range / Value | Description |
| :--- | :--- | :--- | :--- |
| `look_x` | Number (Float) | `-1.0` to `1.0` | Horizontal eye/head direction (`-1` looks left, `1` looks right) |
| `look_y` | Number (Float) | `-1.0` to `1.0` | Vertical eye/head direction (`-1` looks up, `1` looks down) |
| `happiness` | Number (Float) | `0.0` to `1.0` | Emotional happiness parameter |
| `is_sleeping` | Boolean | `true` / `false` | Sets pet into sleeping state animation loop |
| `is_walking` | Boolean | `true` / `false` | Sets pet into walking/waddling animation loop |
| `is_dragged` | Boolean | `true` / `false` | Sets pet into flailing/dragged animation loop |

---

## 3. Dynamic Manifest Mapping

If your Rive designer names variables differently (e.g. they use `lookX` instead of `look_x`), you **do not need to change the code**. 

Open `manifest.json` for that pet and edit the `"parameters"` dictionary:

```json
  "parameters": {
    "lookX": "custom_rive_look_x_input",
    "lookY": "custom_rive_look_y_input",
    "happy": "custom_rive_happiness_input",
    "sleep": "custom_rive_is_sleeping_input",
    "walk": "custom_rive_is_walking_input",
    "drag": "custom_rive_is_dragged_input"
  }
```

The `AnimationController` reads these keys dynamically, keeping the implementation decoupled.

---

## 4. Animation Blending Best Practices

To make the pet feel organic:
1. **Additive Layering**: Overlay eye-blink layers and look-at layers additively over your main base body layers (Idle, Walk, Sleep).
2. **Smooth Transitions**: Set interpolation times (e.g., 200ms) on transitions between Walk and Idle to prevent rigid posture shifts.
3. **Head Motion Limits**: Clamp head rotation bones using Rive's IK constraints so that look coordinates do not bend the mesh unnaturally.
