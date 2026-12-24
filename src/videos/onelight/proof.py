# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""Builds `proof.json` + `plates.jpg`: every fact StudioDropOneLight puts in front of the light.

Run from the repo root after editing choreo.ts:  uv run src/videos/onelight/proof.py
Needs `out/gl00m-studio_drop.mp4`, `out/studio_drop_arsenal_v{1,2}.mp4` and their `out/overview_*`.
"""
import hashlib, json, re, subprocess, wave
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
PW, PH = 640, 360
DROP, ARSENAL = "gl00m-studio_drop.mp4", "studio_drop_arsenal_v2.mp4"
# (video, frame) of each plate, in atlas order. The last three carry the determinism + critic beats.
PLATES = [
    (DROP, 75), (ARSENAL, 60), (DROP, 330), (ARSENAL, 540), (DROP, 375), (ARSENAL, 600),
    (DROP, 720), (ARSENAL, 285), (DROP, 465), (ARSENAL, 740), (DROP, 825), (ARSENAL, 480),
    (ARSENAL, 330), ("studio_drop_arsenal_v1.mp4", 1049), (ARSENAL, 1049),
]


def grab(video: str, frame: int) -> Image.Image:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{frame / 60:.4f}", "-i", str(ROOT / "out" / video),
         "-frames:v", "1", "-vf", f"scale={PW}:{PH}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        check=True, capture_output=True).stdout
    return Image.frombytes("L", (PW, PH), raw)


def energy() -> list[float]:
    """RMS of the track over each of the 1,050 video frames, normalised to its peak."""
    with wave.open(str(ROOT / "public/audio/studio_drop_v2.wav")) as w:
        assert w.getsampwidth() == 2
        rate, ch = w.getframerate(), w.getnchannels()
        pcm = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, ch).mean(1) / 32768
    step = rate / 60
    rms = [float(np.sqrt((pcm[int(i * step):int((i + 1) * step)] ** 2).mean())) if int(i * step) < len(pcm) else 0.0
           for i in range(1050)]
    peak = max(rms)
    return [round(r / peak, 3) for r in rms]


def contrast(video: str) -> list[float]:
    """Luma spread of every frame of a render, normalised to its peak. A blank frame has none."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(ROOT / "out" / video), "-vf", "scale=160:90",
         "-f", "rawvideo", "-pix_fmt", "gray", "-"], check=True, capture_output=True).stdout
    spread = np.frombuffer(raw, "u1").reshape(-1, 160 * 90).std(axis=1)
    return [round(float(v), 3) for v in spread / spread.max()]


def render_twice(comp: str, frame: int) -> list[str]:
    """Two independent renders of one frame; sha256 of the decoded RGB pixels of each."""
    shas = []
    for i in range(2):
        png = f"/tmp/onelight_det_{i}.png"
        subprocess.run(["pnpm", "exec", "remotion", "still", "src/index.ts", comp, png, f"--frame={frame}",
                        "--gl=angle", "--log=error"], cwd=ROOT, check=True, capture_output=True)
        shas.append(hashlib.sha256(Image.open(png).convert("RGB").tobytes()).hexdigest())
    return shas


atlas = Image.new("L", (PW * 5, PH * 3))
for i, (video, frame) in enumerate(PLATES):
    atlas.paste(grab(video, frame), ((i % 5) * PW, (i // 5) * PH))
atlas.save(HERE / "plates.jpg", quality=90)

choreo = (HERE / "choreo.ts").read_text()
excerpt = re.search(r"// proof:start\n(.*?)\s*// proof:end", choreo, re.S).group(1).split("\n")
first = choreo[: choreo.index("// proof:start")].count("\n") + 2
strip = contrast("studio_drop_arsenal_v1.mp4")
critic = [json.loads((ROOT / f"out/overview_arsenal_{v}/overview.json").read_text()) for v in ("v1", "v2")]



def write(shas: list[str]) -> None:
    (HERE / "proof.json").write_text(json.dumps({
        "code": {"file": "choreo.ts", "firstLine": first, "lines": excerpt},
        "stream": re.sub(r"\s+", "", choreo + (HERE / "glsl.ts").read_text()).encode("ascii", "ignore").decode()[:128 * 45],
        "energy": energy(),
        "strip": strip,
        "determinism": {"comp": "StudioDropArsenal", "frame": 330, "sha256": shas},
        "critic": [{"video": c["video"], "blank": [[b["from_s"], b["to_s"]] for b in c["blank_stretches"]]} for c in critic],
    }, indent=1) + "\n")


# The bundle imports proof.json, so it has to exist before the frame can be rendered and hashed.
write(["", ""])
shas = render_twice("StudioDropArsenal", 330)
assert shas[0] == shas[1], shas
write(shas)
print("proof ok:", len(excerpt), "code lines, sha256", shas[0][:16])
