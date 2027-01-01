"""Generate the voiceover with Chatterbox (free, local) from scenes.json.

  python scripts/make_vo.py                 # every scene
  python scripts/make_vo.py hook            # one scene (test a line first)
  TOWN="Springfield" python scripts/make_vo.py mayor

Writes public/audio/vo_<id>.wav. Each clip is trimmed of silence and, only if
it would run past its scene, sped up just enough to fit. If [TOWN] has not been
filled in, the placeholder is spoken as "town". After changing the mayor line, run
scripts/make_mouth.py to match his mouth to it.
"""
import json, os, re, subprocess, sys, tempfile

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")  # plain HTTPS download; works behind stricter proxies

from pathlib import Path

import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
TAIL = 0.15  # silence kept before the next scene, seconds
# Takes picked by transcribing each one: (seed, exaggeration, cfg_weight). Short lines
# are hit and miss ("banned" can come out as "bound"), so set SEED=n to audition others.
TAKES = {"hook": (3, 0.5, 0.5), "mayor": (3, 0.5, 0.5), "stamp": (6, 0.5, 0.5), "pivot": (2, 0.5, 0.5)}
DEFAULT_TAKE = (7, 0.6, 0.4)

spec = json.loads((ROOT / "scenes.json").read_text())
only = set(sys.argv[1:])
town = os.environ.get("TOWN", "town")


def spoken(text: str) -> str:
    """Spell out what a TTS model misreads. The words stay those of scenes.json."""
    text = text.replace("[TOWN]", town)
    return re.sub(r"westcoastmoto\.net", "West Coast Moto dot net", text, flags=re.I)


def duration(path) -> float:
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))


torch.set_num_threads(os.cpu_count() or 4)
model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
OUT.mkdir(parents=True, exist_ok=True)

for scene in spec["scenes"]:
    if not scene.get("voiceover") or (only and scene["id"] not in only):
        continue
    seed, exaggeration, cfg = TAKES.get(scene["id"], DEFAULT_TAKE)
    torch.manual_seed(int(os.environ.get("SEED", seed)))
    wav = model.generate(spoken(scene["voiceover"]), exaggeration=exaggeration, cfg_weight=cfg)
    with tempfile.TemporaryDirectory() as tmp:
        raw, trimmed = Path(tmp) / "raw.wav", Path(tmp) / "trim.wav"
        sf.write(raw, wav.squeeze(0).cpu().numpy(), model.sr)
        cut = "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af",
                        f"{cut},areverse,{cut},areverse", trimmed], check=True)
        room = scene["duration"] - TAIL
        tempo = max(1.0, duration(trimmed) / room)
        final = OUT / f"vo_{scene['id']}.wav"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", trimmed, "-af",
                        f"atempo={tempo:.4f},loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "48000", final], check=True)
        print(f"{scene['id']:8} natural {duration(trimmed):.2f}s  tempo x{tempo:.2f}  "
              f"final {duration(final):.2f}s of {scene['duration']}s", flush=True)
