#!/usr/bin/env python3
"""Generate Edge TTS narration MP3 and exact word-boundary timestamps."""
import asyncio
import json
import pathlib
import edge_tts

VOICE = "en-US-ChristopherNeural"
RATE = "+6%"
TEXT = (
    "In nineteen forty-four, a detective walked down a quiet London street. "
    "Suddenly, gunfire erupted from the alley, and everyone bolted for cover. "
    "One bullet struck straight into his chest. "
    "He staggered back, bracing for the worst, "
    "until he pulled out a shattered gold watch. "
    "The heavy brass case had stopped the lead slug cold, saving his life by millimeters. "
    "Decades later, museum experts examined the dented timepiece under magnification, "
    "and proved the wartime miracle was now worth two hundred fifty thousand dollars."
)

OUT_DIR = pathlib.Path(__file__).resolve().parent.parent / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)
MP3_PATH = OUT_DIR / "narration.mp3"
TIMINGS_PATH = OUT_DIR / "timings.json"


async def main():
    communicate = edge_tts.Communicate(TEXT, VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    with open(MP3_PATH, "wb") as audio_file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                words.append({
                    "word": chunk["text"],
                    "start": round(start_s, 4),
                    "end": round(start_s + dur_s, 4),
                })

    total_duration = round((words[-1]["end"] + 0.8) if words else 30.0, 3)
    payload = {
        "voice": VOICE,
        "rate": RATE,
        "text": TEXT,
        "duration": total_duration,
        "words": words,
    }
    TIMINGS_PATH.write_text(json.dumps(payload, indent=2))
    print(f"Saved {MP3_PATH} and {TIMINGS_PATH} ({len(words)} words, ~{total_duration}s)")


if __name__ == "__main__":
    asyncio.run(main())
