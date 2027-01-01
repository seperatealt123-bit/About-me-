"""Rebuild the mayor's lip-sync from public/audio/vo_mayor.wav. Run after changing that clip."""
import re
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, FPS = 48000, 30
raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", ROOT / "public/audio/vo_mayor.wav",
                               "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
a = np.frombuffer(raw, np.float32)
hop = SR // FPS
a = np.pad(a, (0, -len(a) % hop)).reshape(-1, hop)
rms = np.sqrt((a ** 2).mean(1))
m = np.clip(rms / np.percentile(rms, 95) - 0.06, 0, None) ** 0.8
for i in range(1, len(m)):
    m[i] = max(m[i], m[i - 1] * 0.55)
m = np.convolve(np.pad(m, 1, mode="edge"), [0.2, 0.6, 0.2], "valid")
m = m / m.max()
rows = [m[i:i + 20] for i in range(0, len(m), 20)]
body = "\n".join("  " + ", ".join(f"{v:.2f}".rstrip("0").rstrip(".") for v in r) + "," for r in rows)
f = ROOT / "src/scenes/mayor/motion.tsx"
f.write_text(re.sub(r"const MOUTH = \[.*?\];", f"const MOUTH = [\n{body}\n];", f.read_text(), flags=re.S))
print(f"{len(m)} frames of mouth movement")
