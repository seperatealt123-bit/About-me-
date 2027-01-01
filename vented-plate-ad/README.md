# WCM Vented Plate Ad

20-second, 30 fps, fully 3D ad built with Remotion and three.js. One composition, `VentedPlateAd`,
plays the scenes in `scenes.json` at the timings written there.

```bash
npm install
npx remotion render VentedPlateAd out/wcm-vented-plate-ad.mp4
npx remotion render VentedPlateAd out/wcm-vented-plate-ad-square.mp4 --width=1080 --height=1080
```

The square version is the same composition with only the size changed.

## Before posting

- Replace `[TOWN]` in the mayor scene's `onScreenText` with the real town, and keep the line to what
  the town actually passed. Then re-voice it: `TOWN="Name" python scripts/make_vo.py mayor` followed
  by `python3 scripts/make_mouth.py` (matches the mayor's mouth to the new clip).
- If there is no real ban, change the hook, mayor and stamp lines so they don't claim one.

## Changing things

| What | Where |
|---|---|
| Words on screen, timings | `scenes.json` (the render stops with a reason if the timings don't add up) |
| A scene's 3D world | `src/scenes/` |
| Headline position and size, sound effect cues | `src/VentedPlateAd.tsx` |
| Voice | `scripts/make_vo.py` (Chatterbox, free and local: `pip install chatterbox-tts "setuptools<80"`) |
| Sound effects | drop `.wav` or `.mp3` files into `public/audio/sfx/` named as in `scenes.json`; missing ones are skipped |

To use real footage or a photo for a scene instead of the 3D version, put the file at the `asset` path
from `scenes.json` under `public/` and name the scene when rendering. A missing file shows as a grey
card with its name:

```bash
npx remotion render VentedPlateAd out/ad.mp4 --props='{"useAsset":["mayor"]}'
```

Preview a few frames without a full render: `scripts/preview.sh out/preview.png 40 150 250`
(add `--square` after the file name for 1:1).
