"""Make the voice clips the child hears (voice/*.mp3) and voice/manifest.json.

Reads the phrase list from tools/phrases.mjs on stdin. Only missing clips are made.
Uses a Hebrew neural voice through the edge-tts package.
"""
import asyncio, json, os, sys
import edge_tts

VOICE = os.environ.get("VOICE", "he-IL-HilaNeural")
OUT = os.path.join(os.path.dirname(__file__), "..", "voice")


async def make(item, sem):
    path = os.path.join(OUT, item["name"] + ".mp3")
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return True
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(item["text"], VOICE, rate="-8%").save(path)
                return True
            except Exception as e:  # network hiccup: try again
                print("retry", item["name"], e, file=sys.stderr)
                await asyncio.sleep(2 + attempt * 3)
    return False


async def main():
    items = json.load(sys.stdin)
    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(6)
    ok = await asyncio.gather(*(make(i, sem) for i in items))
    names = sorted(i["name"] for i, good in zip(items, ok) if good)
    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump(names, f)
    print(f"{len(names)} of {len(items)} clips ready")
    if len(names) < len(items):
        sys.exit(1)


asyncio.run(main())
