"""Generate the voiceover with Chatterbox (free, local) from scenes.json.

  python scripts/make_vo.py                 # everything
  python scripts/make_vo.py switch          # only the sentence that scene belongs to

Writes public/audio/vo_<id>.wav. A sentence that runs over two scenes ("In this town," /
"vented plates are banned.") is spoken in one go and cut at its pause, so it sounds natural.
After changing the mayor line, run scripts/make_mouth.py to match his mouth to it.
"""
import json, os, re, subprocess, sys, tempfile

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")  # plain HTTPS download; works behind stricter proxies

from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from chatterbox.tts import ChatterboxTTS

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
TAIL = 0.15  # silence kept before the next scene, seconds
PACE = 0.93  # a touch slower than the model speaks, so every word lands
# Takes picked by transcribing several, by first scene of the sentence: seed. SEED=n auditions others.
TAKES = {"hook": 4, "pivot": 1, "switch": 1}

spec = json.loads((ROOT / "scenes.json").read_text())
only = set(sys.argv[1:])


def spoken(text: str) -> str:
    """Spell out what a TTS model misreads. The words stay those of scenes.json."""
    return re.sub(r"westcoastmoto\.net", "West Coast Moto dot net", text, flags=re.I)


def sentences():
    """Group the voiced scenes into whole sentences."""
    group = []
    for scene in spec["scenes"]:
        if scene.get("voiceover"):
            group.append(scene)
            if scene["voiceover"].rstrip()[-1] in ".!?":
                yield group
                group = []
    if group:
        yield group


def cut_at_pauses(a, sr, texts):
    """Split at the longest quiet stretch near where each text should end, judging by its length."""
    hop = sr // 100
    rms = np.sqrt((a[:len(a) // hop * hop].reshape(-1, hop) ** 2).mean(1))
    loud = np.flatnonzero(rms > rms.max() * 0.06)
    ends = np.cumsum([len(t) for t in texts]) / sum(map(len, texts))
    cuts = []
    for end in ends[:-1]:
        expected = loud[0] + end * (loud[-1] - loud[0])
        near = [(j - i, (i + j) // 2 * hop) for i, j in zip(loud[:-1], loud[1:]) if abs((i + j) / 2 - expected) < 0.16 * len(rms)]
        cuts.append(max(near)[1])
    return np.split(a, cuts)


def duration(path) -> float:
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))


torch.set_num_threads(os.cpu_count() or 4)
model = ChatterboxTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
OUT.mkdir(parents=True, exist_ok=True)

for group in sentences():
    if only and not only & {s["id"] for s in group}:
        continue
    torch.manual_seed(int(os.environ.get("SEED", TAKES.get(group[0]["id"], 1))))
    text = " ".join(spoken(s["voiceover"]) for s in group)
    whole = model.generate(text, exaggeration=0.55, cfg_weight=0.45).squeeze(0).cpu().numpy()
    for scene, part in zip(group, cut_at_pauses(whole, model.sr, [s["voiceover"] for s in group])):
        with tempfile.TemporaryDirectory() as tmp:
            raw, trimmed = Path(tmp) / "raw.wav", Path(tmp) / "trim.wav"
            sf.write(raw, part, model.sr)
            cut = "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-af",
                            f"{cut},areverse,{cut},areverse", trimmed], check=True)
            tempo = max(PACE, duration(trimmed) / (scene["duration"] - TAIL))
            final = OUT / f"vo_{scene['id']}.wav"
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", trimmed, "-af",
                            f"atempo={tempo:.4f},loudnorm=I=-15:TP=-1.5:LRA=7", "-ar", "48000", final], check=True)
            print(f"{scene['id']:8} natural {duration(trimmed):.2f}s  tempo x{tempo:.2f}  "
                  f"final {duration(final):.2f}s of {scene['duration']}s", flush=True)
