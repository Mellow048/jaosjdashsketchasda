#!/usr/bin/env python3
"""Build reworked storyboards/watch_stopped_bullet.json matching the directed index.html template."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TIMINGS = json.loads((ROOT / "audio" / "timings.json").read_text())

raw_words = TIMINGS["words"]
assert len(raw_words) == 75, f"Expected 75 words, got {len(raw_words)}"


def take_words(start_idx, count, overrides=None):
    overrides = overrides or {}
    out = []
    for i in range(start_idx, start_idx + count):
        w = dict(raw_words[i])
        if i in overrides:
            w["word"] = overrides[i]
        out.append(w)
    return out


storyboard = {
    "title": "The Watch That Stopped a Bullet",
    "fps": 24,
    "duration": 29.2,
    "aspect": "9:16",
    "brollSubject": "watch",
    "labProp": "watch",
    "scenes": {
        "atelier": { "preset": "atelier", "fx": "none" },
        "street": { "preset": "street", "fx": "none" },
        "art_lab": { "preset": "art_lab", "fx": "none" }
    },
    "beats": [
        # --- SCENE 1: ATELIER (Monochrome Graphite 3-Cut Hook + Doorway Exit) ---
        {
            "start": 0.0,
            "end": 1.55,
            "scene": "atelier",
            "atelierProp": "watch",
            "label": "1944 · Detective's Study",
            "wordTimings": take_words(0, 4),
            "highlight": "forty-four",
            "mood": "neutral",
            "colorProgress": 0.0,
            "camera": {
                "from": [2.2, 5.1, 2.4],
                "to": [1.1, 4.9, 1.7],
                "lookFrom": [-1.2, 4.1, -1.6],
                "lookTo": [-1.2, 4.2, -1.7],
                "fovFrom": 44,
                "fovTo": 39
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-1.5, 0, -2.3],
                    "to": [-1.5, 0, -2.3],
                    "forward": [0.55, 0, 0.84],
                    "action": "inspect_table",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 1.55,
            "end": 3.25,
            "scene": "atelier",
            "atelierProp": "watch",
            "label": "Pocketing the Gold Watch",
            "wordTimings": take_words(4, 6),
            "highlight": "watch",
            "mood": "neutral",
            "colorProgress": 0.0,
            "camera": {
                "from": [-3.9, 4.0, 2.9],
                "to": [-2.6, 4.3, 2.4],
                "lookFrom": [-1.3, 4.1, -1.8],
                "lookTo": [-1.2, 4.1, -1.8],
                "fovFrom": 45,
                "fovTo": 41
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-1.5, 0, -2.3],
                    "to": [-1.5, 0, -2.3],
                    "forward": [-0.52, 0, 0.85],
                    "prevAction": "inspect_table",
                    "action": "hold_watch",
                    "blendDur": 0.42,
                    "expr": "neutral"
                },
                {
                    "archetype": "artist",
                    "from": [5.2, 0, -4.6],
                    "to": [5.2, 0, -4.6],
                    "forward": [-0.40, 0, 0.92],
                    "action": "idle",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 3.25,
            "end": 5.30,
            "scene": "atelier",
            "label": "Stepping Into 1944 London",
            "wordTimings": take_words(10, 6, {15: "London."}),
            "highlight": "London.",
            "mood": "neutral",
            "colorProgress": 0.0,
            "doorOpen": [0.0, 1.55],
            "camera": {
                "from": [0.2, 4.4, 8.2],
                "to": [2.0, 4.3, 6.8],
                "lookFrom": [-0.2, 3.8, 2.0],
                "lookTo": [4.2, 3.8, 1.2],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-0.8, 0, 2.4],
                    "to": [4.5, 0, 1.15],
                    "forward": [0.85, 0, 0.52],
                    "prevAction": "hold_watch",
                    "action": "walk_hold",
                    "blendDur": 0.35,
                    "expr": "neutral"
                }
            ]
        },

        # --- SCENE 2: STREET (Ambush + Paint-Drop Color Splash + Sunlit Celebration) ---
        {
            "start": 5.30,
            "end": 7.55,
            "scene": "street",
            "label": "London · Gunfire Erupts",
            "wordTimings": take_words(16, 3, {16: "Suddenly,", 18: "erupted,"}),
            "highlight": "gunfire",
            "mood": "fear",
            "colorProgress": 0.0,
            "flashAt": 6.38,
            "camera": {
                "from": [-1.2, 7.6, 4.8],
                "to": [-3.4, 5.1, 2.4],
                "lookFrom": [-7.4, 4.1, -4.4],
                "lookTo": [-6.8, 4.2, -4.2],
                "fovFrom": 48,
                "fovTo": 44,
                "shake": 1.35
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.4],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [-0.55, 0, 0.84],
                    "action": "walk",
                    "actionAt": 6.22,
                    "actionAfter": "hands_up",
                    "blendDur": 0.28,
                    "expr": "neutral",
                    "exprAt": 6.18,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.8],
                    "to": [-9.3, 0.52, -5.0],
                    "forward": [0.68, 0, 0.73],
                    "action": "idle",
                    "actionAt": 6.22,
                    "actionAfter": "hands_up",
                    "expr": "neutral",
                    "exprAt": 6.20,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "uncle",
                    "from": [-4.8, 0.52, -8.8],
                    "to": [-4.4, 0.52, -9.8],
                    "forward": [0.40, 0, 0.92],
                    "action": "walk",
                    "actionAt": 6.30,
                    "actionAfter": "run",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 7.55,
            "end": 9.75,
            "scene": "street",
            "label": "Crowd Bolts for Cover",
            "wordTimings": take_words(19, 5, {23: "cover."}),
            "highlight": "bolted",
            "mood": "fear",
            "colorProgress": 0.0,
            "camera": {
                "from": [-10.4, 4.1, 2.8],
                "to": [-4.8, 4.4, 1.8],
                "lookFrom": [-7.4, 3.8, -4.8],
                "lookTo": [-6.6, 3.9, -4.2],
                "fovFrom": 50,
                "fovTo": 46,
                "shake": 1.3
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.2],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [0.55, 0, 0.84],
                    "prevAction": "hands_up",
                    "action": "crouch_reach",
                    "blendDur": 0.35,
                    "expr": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.2, 0.52, -5.0],
                    "to": [-10.2, 0.52, -10.8],
                    "forward": [0.45, 0, 0.89],
                    "action": "run",
                    "expr": "shock"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.2, 0.52, -5.6],
                    "to": [-4.6, 0.52, -11.4],
                    "forward": [0.45, 0, 0.89],
                    "action": "run",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 9.75,
            "end": 11.65,
            "scene": "street",
            "label": "Direct Hit · Struck in Chest",
            "wordTimings": take_words(24, 5, {28: "chest,"}),
            "highlight": "chest,",
            "mood": "fear",
            "colorProgress": 0.0,
            "flashAt": 10.20,
            "camera": {
                "from": [-2.2, 3.9, 1.6],
                "to": [-2.9, 4.2, 0.8],
                "lookFrom": [-6.4, 4.2, -4.2],
                "lookTo": [-6.4, 4.3, -4.2],
                "fovFrom": 43,
                "fovTo": 39,
                "roll": -0.06,
                "shake": 1.5
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.2],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [-0.58, 0, 0.81],
                    "prevAction": "crouch_reach",
                    "action": "stagger_chest",
                    "blendDur": 0.30,
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 11.65,
            "end": 14.30,
            "scene": "street",
            "label": "Color Splash · Shattered Gold Watch!",
            "wordTimings": take_words(29, 8, {36: "WATCH!"}),
            "highlight": "WATCH!",
            "mood": "positive",
            "splashStart": 12.82,
            "camera": {
                "from": [-9.6, 4.2, 1.8],
                "to": [-8.0, 4.4, 1.4],
                "lookFrom": [-6.4, 4.2, -4.2],
                "lookTo": [-6.4, 4.3, -4.2],
                "fovFrom": 43,
                "fovTo": 39
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.2],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [-0.32, 0, 0.95],
                    "action": "stagger_chest",
                    "actionAt": 11.95,
                    "actionAfter": "hold_watch",
                    "blendDur": 0.45,
                    "expr": "sad",
                    "exprAt": 12.75,
                    "exprAfter": "shock"
                }
            ]
        },
        {
            "start": 14.30,
            "end": 17.15,
            "scene": "street",
            "label": "Sunlit 3D Watch · Stopped Cold",
            "wordTimings": take_words(37, 10, {46: "cold,"}),
            "highlight": "stopped",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-2.6, 4.4, 1.4],
                "to": [-3.8, 4.5, 1.1],
                "lookFrom": [-6.9, 4.2, -4.3],
                "lookTo": [-6.9, 4.3, -4.3],
                "fovFrom": 42,
                "fovTo": 38
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.2],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [-0.55, 0, 0.84],
                    "action": "hold_watch",
                    "expr": "shock",
                    "exprAt": 16.0,
                    "exprAfter": "happy"
                },
                {
                    "archetype": "vendor",
                    "from": [-8.9, 0.52, -4.8],
                    "to": [-8.9, 0.52, -4.8],
                    "forward": [0.68, 0, 0.73],
                    "action": "admire_painting",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 17.15,
            "end": 19.65,
            "scene": "street",
            "label": "Saved by Millimeters",
            "wordTimings": take_words(47, 5, {51: "millimeters."}),
            "highlight": "millimeters.",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-9.6, 3.8, 2.6],
                "to": [-3.6, 4.4, 2.4],
                "lookFrom": [-7.0, 4.0, -4.4],
                "lookTo": [-6.9, 4.1, -4.4],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.4, 0.52, -4.2],
                    "to": [-6.4, 0.52, -4.2],
                    "forward": [-0.48, 0, 0.88],
                    "action": "hold_watch",
                    "expr": "happy"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.0, 0.52, -4.8],
                    "to": [-9.0, 0.52, -4.8],
                    "forward": [0.68, 0, 0.73],
                    "action": "cheer",
                    "expr": "happy"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-4.8, 0.52, -5.8],
                    "to": [-5.0, 0.52, -5.4],
                    "forward": [-0.40, 0, 0.92],
                    "action": "cheer",
                    "expr": "happy"
                }
            ]
        },

        # --- SCENE 3: ART LAB (5-Cut camera_rig.js Choreography + 3D Pocket Watch on Cushion!) ---
        {
            "start": 19.65,
            "end": 21.85,
            "scene": "art_lab",
            "labProp": "watch",
            "label": "Lab Cut 1 · Restoration Table",
            "wordTimings": take_words(52, 4, {53: "later,"}),
            "highlight": "Decades",
            "mood": "positive",
            "colorProgress": 1.0,
            "calendarRange": [1944, 2024],
            "camera": {
                "from": [-3.6, 5.2, 5.4],
                "to": [-2.2, 5.0, 4.6],
                "lookFrom": [0.4, 3.9, -1.2],
                "lookTo": [0.5, 4.0, -1.4],
                "fovFrom": 46,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "ref_guy",
                    "from": [-1.4, 0, -2.3],
                    "to": [-1.4, 0, -2.3],
                    "forward": [0.35, 0, 0.94],
                    "action": "idle",
                    "expr": "neutral"
                },
                {
                    "archetype": "expert",
                    "from": [1.4, 0, -2.2],
                    "to": [1.4, 0, -2.2],
                    "forward": [-0.35, 0, 0.94],
                    "action": "inspect_magnifier",
                    "expr": "neutral"
                },
                {
                    "archetype": "artist",
                    "from": [-4.2, 0, -4.4],
                    "to": [-4.2, 0, -4.4],
                    "forward": [0.45, 0, 0.89],
                    "action": "idle",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 21.85,
            "end": 24.20,
            "scene": "art_lab",
            "labProp": "watch",
            "label": "Lab Cut 2 · Magnifier Inspection",
            "wordTimings": take_words(56, 6, {61: "magnification,"}),
            "highlight": "magnification,",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-0.8, 4.8, 3.4],
                "to": [0.2, 4.6, 2.7],
                "lookFrom": [1.3, 4.1, -1.8],
                "lookTo": [1.3, 4.15, -1.8],
                "fovFrom": 41,
                "fovTo": 38
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.4, 0, -2.2],
                    "to": [1.4, 0, -2.2],
                    "forward": [-0.32, 0, 0.95],
                    "action": "inspect_magnifier",
                    "expr": "neutral",
                    "exprAt": 23.4,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.4, 0, -2.3],
                    "to": [-1.4, 0, -2.3],
                    "forward": [0.35, 0, 0.94],
                    "action": "idle",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 24.20,
            "end": 26.05,
            "scene": "art_lab",
            "labProp": "watch",
            "label": "Lab Cut 3 · 3D Pocket Watch & 2024",
            "wordTimings": take_words(62, 6),
            "highlight": "miracle",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [2.8, 4.4, 2.8],
                "to": [1.8, 4.5, 2.2],
                "lookFrom": [0.5, 3.6, -0.2],
                "lookTo": [0.3, 3.6, -0.1],
                "fovFrom": 38,
                "fovTo": 35
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.4, 0, -2.2],
                    "to": [1.4, 0, -2.2],
                    "forward": [-0.35, 0, 0.94],
                    "action": "inspect_magnifier",
                    "expr": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.4, 0, -2.3],
                    "to": [-1.4, 0, -2.3],
                    "forward": [0.35, 0, 0.94],
                    "action": "idle",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 26.05,
            "end": 27.15,
            "scene": "art_lab",
            "labProp": "watch",
            "label": "Lab Cut 4 · Double Shock (:O)",
            "wordTimings": take_words(68, 3),
            "highlight": "worth",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-0.3, 4.7, 5.8],
                "to": [0.3, 4.6, 5.2],
                "lookFrom": [0.0, 4.2, -2.2],
                "lookTo": [0.0, 4.2, -2.2],
                "fovFrom": 44,
                "fovTo": 42
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.1, 0, -2.2],
                    "to": [1.1, 0, -2.2],
                    "forward": [-0.28, 0, 0.96],
                    "prevAction": "inspect_magnifier",
                    "action": "idle",
                    "blendDur": 0.30,
                    "expr": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.1, 0, -2.3],
                    "to": [-1.1, 0, -2.3],
                    "forward": [0.28, 0, 0.96],
                    "prevAction": "idle",
                    "action": "hands_up",
                    "blendDur": 0.30,
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 27.15,
            "end": 29.20,
            "scene": "art_lab",
            "labProp": "watch",
            "label": "Lab Cut 5 · $250,000 Climax!",
            "wordTimings": take_words(71, 4, {74: "DOLLARS!"}),
            "highlight": "DOLLARS!",
            "mood": "positive",
            "colorProgress": 1.0,
            "valuationFrom": 18000,
            "valuationTo": 250000,
            "camera": {
                "from": [-2.2, 4.4, 6.4],
                "to": [2.2, 4.9, 5.4],
                "lookFrom": [0.0, 4.0, -1.8],
                "lookTo": [0.0, 4.1, -1.8],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "ref_guy",
                    "from": [-1.1, 0, -2.3],
                    "to": [-1.1, 0, -2.3],
                    "forward": [0.28, 0, 0.96],
                    "prevAction": "hands_up",
                    "action": "cheer",
                    "blendDur": 0.35,
                    "expr": "happy"
                },
                {
                    "archetype": "expert",
                    "from": [1.1, 0, -2.2],
                    "to": [1.1, 0, -2.2],
                    "forward": [-0.28, 0, 0.96],
                    "prevAction": "idle",
                    "action": "hold_watch",
                    "blendDur": 0.35,
                    "expr": "happy"
                },
                {
                    "archetype": "artist",
                    "from": [-3.4, 0, -4.4],
                    "to": [-3.4, 0, -4.4],
                    "forward": [0.35, 0, 0.94],
                    "action": "cheer",
                    "expr": "happy"
                }
            ]
        }
    ]
}

out_path = ROOT / "storyboards" / "watch_stopped_bullet.json"
out_path.parent.mkdir(parents=True, exist_ok=True)
out_path.write_text(json.dumps(storyboard, indent=2))
print(f"Wrote {out_path} ({len(storyboard['beats'])} beats, {storyboard['duration']}s)")
