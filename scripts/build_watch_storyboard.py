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

# Verify total word count (82 after splitting "London street")
assert len(raw_words) == 82, f"Expected 82 words, got {len(raw_words)}"

storyboard = {
    "title": "The Watch That Stopped a Bullet",
    "fps": 24,
    "duration": 33.0,
    "aspect": "9:16",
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
                "from": [-4.4, 3.3, 0.4],
                "to": [-4.0, 3.8, -0.5],
                "lookFrom": [-7.0, 3.8, -4.8],
                "lookTo": [-6.9, 3.9, -4.1],
                "fovFrom": 46,
                "fovTo": 40
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-7.4, 0.52, -6.2],
                    "to": [-7.0, 0.52, -4.6],
                    "forward": [0.38, 0, 0.92],
                    "action": "walk",
                    "expr": "neutral"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.4],
                    "to": [-9.1, 0.52, -4.4],
                    "forward": [0.72, 0, 0.69],
                    "action": "idle",
                    "expr": "neutral"
                },
                {
                    "archetype": "uncle",
                    "from": [-4.8, 0.52, -10.5],
                    "to": [-3.6, 0.52, -8.5],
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
                "from": [-1.8, 7.8, 3.2],
                "to": [-4.6, 5.2, 0.4],
                "lookFrom": [-6.8, 3.8, -4.2],
                "lookTo": [-6.7, 3.9, -3.6],
                "fovFrom": 48,
                "fovTo": 42
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-7.0, 0.52, -4.6],
                    "to": [-6.6, 0.52, -3.4],
                    "forward": [0.38, 0, 0.92],
                    "action": "walk",
                    "expr": "neutral"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.4],
                    "to": [-9.1, 0.52, -4.4],
                    "forward": [0.72, 0, 0.69],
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
                "from": [-4.4, 4.2, -1.2],
                "to": [-4.9, 4.4, -1.9],
                "lookFrom": [-6.6, 4.0, -3.4],
                "lookTo": [-6.6, 4.1, -3.4],
                "fovFrom": 42,
                "fovTo": 36,
                "roll": 0.085,
                "shake": 1.6
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.4],
                    "to": [-6.6, 0.52, -3.4],
                    "forward": [0.45, 0, 0.89],
                    "action": "idle",
                    "actionAt": 5.25,
                    "actionAfter": "hands_up",
                    "expr": "neutral",
                    "exprAt": 5.20,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.1, 0.52, -4.4],
                    "to": [-9.8, 0.52, -5.2],
                    "forward": [0.65, 0, 0.76],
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
                "from": [-10.8, 3.6, 0.2],
                "to": [-4.6, 4.2, -0.6],
                "lookFrom": [-7.4, 3.7, -4.2],
                "lookTo": [-6.6, 3.8, -3.6],
                "fovFrom": 48,
                "fovTo": 43,
                "shake": 1.5
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.4],
                    "to": [-6.6, 0.52, -3.4],
                    "forward": [0.35, 0, 0.94],
                    "action": "crouch_reach",
                    "expr": "shock"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.2, 0.52, -4.8],
                    "to": [-10.4, 0.52, -10.8],
                    "forward": [0.35, 0, 0.94],
                    "action": "run",
                    "expr": "shock"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.2, 0.52, -5.2],
                    "to": [-4.6, 0.52, -11.5],
                    "forward": [0.35, 0, 0.94],
                    "action": "run",
                    "expr": "shock"
                },
                {
                    "archetype": "uncle",
                    "from": [-8.0, 0.52, -6.2],
                    "to": [-9.4, 0.52, -12.0],
                    "forward": [0.35, 0, 0.94],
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
                "from": [-5.0, 4.1, -1.3],
                "to": [-5.4, 3.9, -2.0],
                "lookFrom": [-6.6, 3.9, -3.4],
                "lookTo": [-6.6, 3.8, -3.6],
                "fovFrom": 38,
                "fovTo": 32,
                "roll": -0.07,
                "shake": 1.8
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.6, 0.52, -3.4],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.42, 0, 0.91],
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
                "from": [-8.4, 3.0, -1.2],
                "to": [-8.0, 3.6, -1.8],
                "lookFrom": [-6.7, 3.8, -3.8],
                "lookTo": [-6.7, 3.9, -3.8],
                "fovFrom": 42,
                "fovTo": 36
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [-0.38, 0, 0.92],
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
                "from": [-5.2, 4.1, -1.5],
                "to": [-5.7, 4.1, -2.2],
                "lookFrom": [-6.7, 3.9, -3.8],
                "lookTo": [-6.7, 3.95, -3.8],
                "fovFrom": 40,
                "fovTo": 33
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.42, 0, 0.91],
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
                "from": [-5.7, 4.1, -2.2],
                "to": [-5.9, 4.2, -2.4],
                "lookFrom": [-6.7, 3.9, -3.8],
                "lookTo": [-6.7, 3.9, -3.8],
                "fovFrom": 34,
                "fovTo": 32
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.42, 0, 0.91],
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
                "from": [-4.4, 4.1, -1.2],
                "to": [-8.4, 4.4, -1.4],
                "lookFrom": [-6.9, 3.9, -4.0],
                "lookTo": [-6.9, 4.0, -4.0],
                "fovFrom": 44,
                "fovTo": 40
            },
            "actors": [
                {
                    "archetype": "detective",
                    "from": [-6.7, 0.52, -3.8],
                    "to": [-6.7, 0.52, -3.8],
                    "forward": [0.15, 0, 0.99],
                    "action": "hold_watch",
                    "expr": "happy"
                },
                {
                    "archetype": "vendor",
                    "from": [-9.0, 0.52, -4.5],
                    "to": [-9.0, 0.52, -4.5],
                    "forward": [0.58, 0, 0.81],
                    "action": "cheer",
                    "expr": "happy"
                },
                {
                    "archetype": "aunt_young",
                    "from": [-5.0, 0.52, -5.6],
                    "to": [-5.2, 0.52, -5.2],
                    "forward": [0.12, 0, 0.99],
                    "action": "idle",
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
                "from": [3.8, 4.3, 2.4],
                "to": [2.0, 4.6, 2.0],
                "lookFrom": [0.8, 3.9, -1.2],
                "lookTo": [0.6, 4.0, -1.4],
                "fovFrom": 44,
                "fovTo": 40
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.6, 0, -2.3],
                    "to": [1.6, 0, -2.3],
                    "forward": [-0.25, 0, 0.97],
                    "action": "inspect_magnifier",
                    "expr": "neutral"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.7, 0, -2.4],
                    "to": [-1.7, 0, -2.4],
                    "forward": [0.28, 0, 0.96],
                    "action": "hold_watch",
                    "expr": "neutral"
                },
                {
                    "archetype": "artist",
                    "from": [-4.6, 0, -4.5],
                    "to": [-4.6, 0, -4.5],
                    "forward": [0.42, 0, 0.91],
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
                "from": [-0.4, 4.6, 2.5],
                "to": [0.4, 4.4, 1.9],
                "lookFrom": [1.5, 4.0, -2.0],
                "lookTo": [1.5, 4.05, -2.0],
                "fovFrom": 38,
                "fovTo": 34
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.6, 0, -2.3],
                    "to": [1.6, 0, -2.3],
                    "forward": [-0.22, 0, 0.98],
                    "action": "inspect_magnifier",
                    "expr": "neutral",
                    "exprAt": 27.3,
                    "exprAfter": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.7, 0, -2.4],
                    "to": [-1.7, 0, -2.4],
                    "forward": [0.28, 0, 0.96],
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
                "from": [-0.3, 4.5, 4.8],
                "to": [0.3, 4.4, 4.1],
                "lookFrom": [0.0, 4.2, -2.2],
                "lookTo": [0.0, 4.25, -2.2],
                "fovFrom": 42,
                "fovTo": 38
            },
            "actors": [
                {
                    "archetype": "expert",
                    "from": [1.6, 0, -2.3],
                    "to": [1.6, 0, -2.3],
                    "forward": [-0.25, 0, 0.97],
                    "action": "idle",
                    "expr": "shock"
                },
                {
                    "archetype": "ref_guy",
                    "from": [-1.7, 0, -2.4],
                    "to": [-1.7, 0, -2.4],
                    "forward": [0.28, 0, 0.96],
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
                "from": [-2.0, 4.2, 5.6],
                "to": [2.0, 4.7, 4.8],
                "lookFrom": [0.0, 4.1, -1.8],
                "lookTo": [0.0, 4.15, -1.8],
                "fovFrom": 46,
                "fovTo": 42
            },
            "actors": [
                {
                    "archetype": "ref_guy",
                    "from": [-1.7, 0, -2.4],
                    "to": [-1.7, 0, -2.4],
                    "forward": [0.22, 0, 0.98],
                    "action": "cheer",
                    "expr": "happy"
                },
                {
                    "archetype": "expert",
                    "from": [1.6, 0, -2.3],
                    "to": [1.6, 0, -2.3],
                    "forward": [-0.22, 0, 0.98],
                    "action": "hold_watch",
                    "expr": "happy"
                },
                {
                    "archetype": "artist",
                    "from": [-4.4, 0, -4.4],
                    "to": [-4.4, 0, -4.4],
                    "forward": [0.38, 0, 0.92],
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
