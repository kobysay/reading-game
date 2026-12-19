"""Make the voice clips the child hears (voice/*.mp3) and voice/manifest.json.

Reads the phrase list from tools/phrases.mjs on stdin. Each item may carry `say`, the text
with niqqud from tools/niqqud.tsv. voice/spoken.json remembers what each clip says, so a clip
is made again when its spoken text changes. Clips no longer in the list are removed.
Uses a Hebrew neural voice through the edge-tts package.
"""
import asyncio, json, os, re, sys
import edge_tts

VOICE = os.environ.get("VOICE", "he-IL-HilaNeural")
OUT = os.path.join(os.path.dirname(__file__), "..", "voice")
RATE = os.environ.get("RATE", "-5%")

# Words that a voice may read the wrong way without niqqud (mostly commands to the child,
# which look like past-tense verbs). Only the spoken text changes; clip names stay the same.
SAY_AS = {
    "קרא": "קְרָא", "קראי": "קִרְאִי", "לחץ": "לְחַץ", "לחצי": "לַחֲצִי", "לחצו": "לַחֲצוּ",
    "בחר": "בְּחַר", "בחרי": "בַּחֲרִי", "נסה": "נַסֵּה", "נסי": "נַסִּי", "נסו": "נַסּוּ",
    "ואמור": "וֶאֱמֹר", "ואמרי": "וְאִמְרִי", "שמע": "שְׁמַע", "שמעי": "שִׁמְעִי",
    "חלק": "חַלֵּק", "חלקי": "חַלְּקִי", "בקשו": "בַּקְּשׁוּ", "פתחו": "פִּתְחוּ",
    "תגיד": "תַּגִּיד", "תגידי": "תַּגִּידִי", "ותגידו": "וְתַגִּידוּ", "נשמע": "נִשְׁמַע",
    "בוא": "בּוֹא", "בואי": "בּוֹאִי", "השתדרג": "הִשְׁתַּדְרֵג", "גדל": "גָּדַל",
    "אחריי": "אַחֲרַי", "שמעתי": "שָׁמַעְתִּי", "מקשיב": "מַקְשִׁיב", "מקשיבה": "מַקְשִׁיבָה",
    "המשפט": "הַמִּשְׁפָּט", "הצליל": "הַצְּלִיל", "צלילים": "צְלִילִים", "מילה": "מִלָּה",
    "המילה": "הַמִּלָּה", "סיפור": "סִפּוּר", "יהלומים": "יַהֲלוֹמִים", "שלב": "שָׁלָב",
    "השלב": "הַשָּׁלָב", "בשלב": "בַּשָּׁלָב", "דף": "דַּף", "קריאה": "קְרִיאָה", "בקול": "בְּקוֹל",
    "תרצה": "תִּרְצֶה", "תרצי": "תִּרְצִי", "לזכות": "לִזְכּוֹת", "ממלכת": "מַמְלֶכֶת",
    "הפיה": "הַפֵּיָה", "כשתסיים": "כְּשֶׁתְּסַיֵּם", "כשתסיימי": "כְּשֶׁתְּסַיְּמִי",
    "ניסיון": "נִסָּיוֹן", "מתוך": "מִתּוֹךְ", "להקליט": "לְהַקְלִיט", "הקראה": "הַקְרָאָה",
}
WORD = re.compile(r"[\u05D0-\u05EA]+")


def spoken(text):
    return WORD.sub(lambda m: SAY_AS.get(m.group(0), m.group(0)), text)


def to_say(item):
    return item.get("say") or spoken(item["text"])


async def make(item, sem, done):
    path = os.path.join(OUT, item["name"] + ".mp3")
    key = VOICE + "|" + RATE + "|" + to_say(item)
    if os.path.exists(path) and os.path.getsize(path) > 0 and done.get(item["name"]) == key:
        return True
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(to_say(item), VOICE, rate=RATE).save(path)
                done[item["name"]] = key
                return True
            except Exception as e:  # network hiccup: try again
                print("retry", item["name"], e, file=sys.stderr)
                await asyncio.sleep(2 + attempt * 3)
    return False


async def main():
    items = json.load(sys.stdin)
    os.makedirs(OUT, exist_ok=True)
    spoken_path = os.path.join(OUT, "spoken.json")
    done = json.load(open(spoken_path)) if os.path.exists(spoken_path) else {}
    sem = asyncio.Semaphore(6)
    ok = await asyncio.gather(*(make(i, sem, done) for i in items))
    names = sorted(i["name"] for i, good in zip(items, ok) if good)
    keep = {i["name"] for i in items}
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f[:-4] not in keep:
            os.remove(os.path.join(OUT, f))
    done = {k: v for k, v in sorted(done.items()) if k in keep}
    with open(spoken_path, "w") as f:
        json.dump(done, f, ensure_ascii=False, indent=0)
    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump(names, f)
    print(f"{len(names)} of {len(items)} clips ready")
    if len(names) < len(items):
        sys.exit(1)


asyncio.run(main())
