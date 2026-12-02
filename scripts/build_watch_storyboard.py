#!/usr/bin/env python3
"""Build storyboards/watch_stopped_bullet.json aligned to Edge TTS word boundaries."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TIMINGS = json.loads((ROOT / "audio" / "timings.json").read_text())

# Expand multi-word boundary items (e.g., "London street") cleanly into single words
raw_words = []
for item in TIMINGS["words"]:
    parts = item["word"].split()
    if len(parts) == 1:
        raw_words.append(item)
    else:
        span = (item["end"] - item["start"]) / len(parts)
        for i, p in enumerate(parts):
            raw_words.append({
                "word": p,
                "start": round(item["start"] + i * span, 4),
                "end": round(item["start"] + (i + 1) * span, 4),
            })

def take_words(start_idx, count, overrides=None):
    overrides = overrides or {}
    out = []
    for i in range(start_idx, start_idx + count):
        w = dict(raw_words[i])
        if i in overrides:
            w["word"] = overrides[i]
        out.append(w)
    return out

assert len(raw_words) == 82, f"Expected 82 words, got {len(raw_words)}"

# Note on 9:16 vertical frustum math:
# Character height = 5.75m (street y=0.52 -> feet 0.52, head top 6.27, face ~5.1, chest ~3.9).
# At fov=44, 1080x1920 vertical half-height at distance D is ~0.40*D, horizontal half-width is ~0.225*D.
# Keep D >= 5.8m for MCU (headroom >= 6.8) and D >= 8.0m for full-body / multi-actor framing!

storyboard = {
    "title": "The Watch That Stopped a Bullet",
    "fps": 24,
    "duration": 33.0,
    "aspect": "9:16",
    "brollSubject": "watch",
    "scenes": {
        "street": { "preset": "street", "fx": "none" },
        "art_lab": { "preset": "art_lab", "fx": "none" }
    },
    "beats": [
        {
            "start": 0.0,
            "end": 2.13,
            "scene": "street",
            "label": "1944 · Quiet London Street",
            "wordTimings": take_words(0, 5),
            "highlight": "detective",
            "mood": "neutral",
            "colorProgress": 0.0,
            "camera": {
                "from": [-3.0, 3.8, 3.6],
                "to": [-2.8, 4.1, 2.2],
                "lookFrom": [-7.1, 3.9, -5.2],
                "lookTo": [-6.9, 4.0, -4.4],
                "fovFrom": 46,
                "fovTo": 43
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-7.3, 0.52, -5.8],
                    "to": [-6.9, 0.52, -4.4],
                    "forward": [0.42, 0, 0.91],
                    "action": "walk",
                    "expr": "neutral"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.8],
                    "to": [-9.1, 0.52, -4.8],
                    "forward": [0.70, 0, 0.71],
                    "action": "idle",
                    "expr": "neutral"
                },
                {
                    "archetype": "uncle",
                    "from": [-4.8, 0.52, -10.5],
                    "to": [-3.8, 0.52, -8.8],
                    "forward": [0.25, 0, 0.97],
                    "action": "walk",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 2.13,
            "end": 4.45,
            "scene": "street",
            "label": "1944 · Street Skyline",
            "wordTimings": take_words(5, 6, {10: "street."}),
            "highlight": "London",
            "mood": "neutral",
            "colorProgress": 0.0,
            "camera": {
                "from": [-1.4, 7.6, 4.2],
                "to": [-3.2, 5.4, 2.4],
                "lookFrom": [-7.0, 3.8, -4.6],
                "lookTo": [-6.8, 4.0, -4.0],
                "fovFrom": 48,
                "fovTo": 44
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.9, 0.52, -4.4],
                    "to": [-6.6, 0.52, -3.5],
                    "forward": [0.42, 0, 0.91],
                    "action": "walk",
                    "expr": "neutral"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.8],
                    "to": [-9.1, 0.52, -4.8],
                    "forward": [0.70, 0, 0.71],
                    "action": "idle",
                    "expr": "neutral"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.2, 0.52, -8.8],
                    "to": [-5.0, 0.52, -6.8],
                    "forward": [0.22, 0, 0.97],
                    "action": "walk",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 4.45,
            "end": 7.20,
            "scene": "street",
            "label": "Ambush · Gunfire Erupts",
            "wordTimings": take_words(11, 6, {11: "Suddenly,", 16: "alley,"}),
            "highlight": "gunfire",
            "mood": "fear",
            "colorProgress": 0.0,
            "flashAt": 5.38,
            "camera": {
                "from": [-2.8, 4.5, 2.2],
                "to": [-3.4, 4.6, 1.4],
                "lookFrom": [-6.6, 4.4, -3.5],
                "lookTo": [-6.6, 4.5, -3.5],
                "fovFrom": 44,
                "fovTo": 40,
                "roll": 0.075,
                "shake": 1.4
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.5],
                    "to": [-6.6, 0.52, -3.5],
                    "forward": [0.48, 0, 0.88],
                    "action": "idle",
                    "actionAt": 5.25,
                    "actionAfter": "hands_up",
                    "expr": "neutral",
                    "exprAt": 5.20,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.8],
                    "to": [-9.8, 0.52, -5.8],
                    "forward": [0.60, 0, 0.80],
                    "action": "run",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 7.20,
            "end": 9.45,
            "scene": "street",
            "label": "Chaos · Crowd Bolts for Cover",
            "wordTimings": take_words(17, 5, {21: "cover."}),
            "highlight": "bolted",
            "mood": "fear",
            "colorProgress": 0.0,
            "camera": {
                "from": [-2.4, 4.8, 4.2],
                "to": [-4.2, 4.4, 2.8],
                "lookFrom": [-7.4, 3.8, -5.0],
                "lookTo": [-6.8, 3.9, -4.2],
                "fovFrom": 50,
                "fovTo": 46,
                "shake": 1.3
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.5],
                    "to": [-6.6, 0.52, -3.5],
                    "forward": [0.45, 0, 0.89],
                    "action": "crouch_reach",
                    "expr": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.0, 0.52, -4.8],
                    "to": [-10.0, 0.52, -10.5],
                    "forward": [0.40, 0, 0.92],
                    "action": "run",
                    "expr": "shock"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.4, 0.52, -5.2],
                    "to": [-4.8, 0.52, -11.2],
                    "forward": [0.35, 0, 0.94],
                    "action": "run",
                    "expr": "shock"
                },
                {
                    "archetype": "uncle",
                    "from": [-8.0, 0.52, -6.2],
                    "to": [-9.2, 0.52, -11.8],
                    "forward": [0.38, 0, 0.92],
                    "action": "run",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 9.45,
            "end": 12.20,
            "scene": "street",
            "label": "Direct Hit · Struck in Chest",
            "wordTimings": take_words(22, 7, {28: "chest."}),
            "highlight": "chest.",
            "mood": "fear",
            "colorProgress": 0.0,
            "flashAt": 9.88,
            "camera": {
                "from": [-3.0, 4.4, 1.8],
                "to": [-3.6, 4.3, 1.0],
                "lookFrom": [-6.6, 4.3, -3.6],
                "lookTo": [-6.7, 4.3, -3.8],
                "fovFrom": 42,
                "fovTo": 38,
                "roll": -0.06,
                "shake": 1.6
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.5],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.48, 0, 0.88],
                    "action": "stagger_chest",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 12.20,
            "end": 15.00,
            "scene": "street",
            "label": "Bracing for the Worst",
            "wordTimings": take_words(29, 7, {31: "back,", 35: "worst,"}),
            "highlight": "worst,",
            "mood": "sadness",
            "colorProgress": 0.0,
            "camera": {
                "from": [-3.6, 3.6, 1.8],
                "to": [-3.2, 4.2, 1.0],
                "lookFrom": [-6.7, 4.3, -3.8],
                "lookTo": [-6.7, 4.4, -3.8],
                "fovFrom": 43,
                "fovTo": 39
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.52, 0, 0.85],
                    "action": "stagger_chest",
                    "expr": "sad"
                }
            ]
        },
        {
            "start": 15.00,
            "end": 17.80,
            "scene": "street",
            "label": "The Reveal · Shattered Gold Watch",
            "wordTimings": take_words(36, 8, {43: "WATCH."}),
            "highlight": "WATCH.",
            "mood": "positive",
            "splashStart": 16.35,
            "camera": {
                "from": [-2.8, 4.4, 1.4],
                "to": [-3.4, 4.4, 0.8],
                "lookFrom": [-6.7, 4.3, -3.8],
                "lookTo": [-6.7, 4.4, -3.8],
                "fovFrom": 42,
                "fovTo": 38
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.52, 0, 0.85],
                    "action": "stagger_chest",
                    "actionAt": 15.50,
                    "actionAfter": "hold_watch",
                    "expr": "sad",
                    "exprAt": 16.30,
                    "exprAfter": "shock"
                }
            ]
        },
        {
            "start": 17.80,
            "end": 20.80,
            "scene": "street",
            "label": "Macro · Brass Case Stopped the Bullet",
            "wordTimings": take_words(44, 10, {53: "cold,"}),
            "highlight": "stopped",
            "mood": "positive",
            "colorProgress": 1.0,
            "broll": "watch",
            "brollLabel": "1944 · Bullet-Dented Brass Pocket Watch",
            "camera": {
                "from": [-3.4, 4.4, 0.8],
                "to": [-3.6, 4.4, 0.6],
                "lookFrom": [-6.7, 4.4, -3.8],
                "lookTo": [-6.7, 4.4, -3.8],
                "fovFrom": 38,
                "fovTo": 36
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.52, 0, 0.85],
                    "action": "hold_watch",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 20.80,
            "end": 23.30,
            "scene": "street",
            "label": "Saved by Millimeters",
            "wordTimings": take_words(54, 5, {58: "millimeters."}),
            "highlight": "millimeters.",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-2.0, 4.6, 3.2],
                "to": [-3.6, 4.8, 2.8],
                "lookFrom": [-7.0, 4.0, -4.4],
                "lookTo": [-7.0, 4.1, -4.4],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.42, 0, 0.91],
                    "action": "hold_watch",
                    "expr": "happy"
                },
                {
                    "archetype": "vendor",
                    "from": [-8.9, 0.52, -4.6],
                    "to": [-8.9, 0.52, -4.6],
                    "forward": [0.65, 0, 0.76],
                    "action": "cheer",
                    "expr": "happy"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.2, 0.52, -5.6],
                    "to": [-5.4, 0.52, -5.2],
                    "forward": [0.35, 0, 0.94],
                    "action": "cheer",
                    "expr": "happy"
                }
            ]
        },
        {
            "start": 23.30,
            "end": 25.85,
            "scene": "art_lab",
            "label": "Decades Later · Museum Lab",
            "wordTimings": take_words(59, 5, {60: "later,"}),
            "highlight": "Decades",
            "mood": "positive",
            "colorProgress": 1.0,
            "calendarRange": [1944, 2024],
            "camera": {
                "from": [2.2, 5.2, 5.4],
                "to": [1.4, 5.0, 4.6],
                "lookFrom": [0.8, 4.1, -1.2],
                "lookTo": [0.5, 4.2, -1.4],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.1, 0, -2.2],
                    "to": [1.1, 0, -2.2],
                    "forward": [-0.15, 0, 0.99],
                    "action": "inspect_magnifier",
                    "expr": "neutral"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.2, 0, -2.3],
                    "to": [-1.2, 0, -2.3],
                    "forward": [0.22, 0, 0.98],
                    "action": "hold_watch",
                    "expr": "neutral"
                },
                {
                    "archetype": "artist",
                    "from": [-3.4, 0, -4.6],
                    "to": [-3.4, 0, -4.6],
                    "forward": [0.35, 0, 0.94],
                    "action": "idle",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 25.85,
            "end": 28.05,
            "scene": "art_lab",
            "label": "Lab · Under Magnification",
            "wordTimings": take_words(64, 5, {68: "magnification,"}),
            "highlight": "magnification,",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-0.2, 4.8, 3.6],
                "to": [0.4, 4.7, 3.0],
                "lookFrom": [1.1, 4.2, -2.0],
                "lookTo": [1.1, 4.25, -2.0],
                "fovFrom": 42,
                "fovTo": 38
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.1, 0, -2.2],
                    "to": [1.1, 0, -2.2],
                    "forward": [-0.12, 0, 0.99],
                    "action": "inspect_magnifier",
                    "expr": "neutral",
                    "exprAt": 27.3,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.2, 0, -2.3],
                    "to": [-1.2, 0, -2.3],
                    "forward": [0.22, 0, 0.98],
                    "action": "hold_watch",
                    "expr": "neutral"
                }
            ]
        },
        {
            "start": 28.05,
            "end": 30.25,
            "scene": "art_lab",
            "label": "Shock · Wartime Miracle Proven",
            "wordTimings": take_words(69, 8),
            "highlight": "miracle",
            "mood": "positive",
            "colorProgress": 1.0,
            "camera": {
                "from": [-0.4, 4.8, 6.4],
                "to": [0.4, 4.7, 5.6],
                "lookFrom": [0.0, 4.1, -2.2],
                "lookTo": [0.0, 4.15, -2.2],
                "fovFrom": 46,
                "fovTo": 43
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.0, 0, -2.2],
                    "to": [1.0, 0, -2.2],
                    "forward": [-0.15, 0, 0.99],
                    "action": "idle",
                    "expr": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.0, 0, -2.3],
                    "to": [-1.0, 0, -2.3],
                    "forward": [0.18, 0, 0.98],
                    "action": "hands_up",
                    "expr": "shock"
                }
            ]
        },
        {
            "start": 30.25,
            "end": 33.00,
            "scene": "art_lab",
            "label": "Climax · $250,000 Valuation",
            "wordTimings": take_words(77, 5, {81: "DOLLARS!"}),
            "highlight": "DOLLARS!",
            "mood": "positive",
            "colorProgress": 1.0,
            "valuationFrom": 15000,
            "valuationTo": 250000,
            "camera": {
                "from": [-1.6, 4.6, 6.8],
                "to": [1.6, 4.9, 6.2],
                "lookFrom": [0.0, 4.0, -2.0],
                "lookTo": [0.0, 4.1, -2.0],
                "fovFrom": 48,
                "fovTo": 45
            },
            "actors": [
                {
                    "archetype": "ref_guy",
                    "from": [-1.0, 0, -2.3],
                    "to": [-1.0, 0, -2.3],
                    "forward": [0.15, 0, 0.99],
                    "action": "cheer",
                    "expr": "happy"
                },
                {
                    "archetype": "expert",
                    "from": [1.0, 0, -2.2],
                    "to": [1.0, 0, -2.2],
                    "forward": [-0.15, 0, 0.99],
                    "action": "hold_watch",
                    "expr": "happy"
                },
                {
                    "archetype": "artist",
                    "from": [-3.0, 0, -4.5],
                    "to": [-3.0, 0, -4.5],
                    "forward": [0.30, 0, 0.95],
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
