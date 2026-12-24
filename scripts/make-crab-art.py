#!/usr/bin/env python3
"""Writes pet-crab-art.js for a personal build.

usage: make-crab-art.py <ripped_animations.json>

The crab and its animations belong to Anthropic. The output is for the owner's
own machine: it is git-ignored and listed only in electron-builder.personal.yml.
Without it the app keeps the whale.
"""
import json
import pathlib
import sys

# name: (column the body stands on, loop). A loop is [first, end): the frames
# that repeat without the crab going back to standing in between.
USE = {
    "LookingAround": (12, None), "Thinking": (12, None), "Laptop": (12, (17, 32)), "Book": (16, (6, 101)),
    "HoldUp": (12, (2, 25)), "ConfettiHappy": (20, (9, 21)), "Facepalm": (12, (6, 31)), "VSCodeSleep": (12, (10, 44)),
    "Jumping": (12, None), "Waving": (12, None), "Snowboarding": (19, None), "Coffee": (12, None), "Fishing": (15, None),
    "Skateboard": (12, None), "Headphones": (16, None), "Bubble": (12, None), "Juggling": (13, None), "Kite": (12, None),
    "Heart": (12, None), "BreakDancing": (16, None), "Hula": (15, None), "Soccer": (17, None), "Astronaut": (21, None),
    "Bike": (16, None), "Scooter": (17, None), "HulaHoop": (16, None), "Rainbow": (20, None), "Flipping": (12, None),
    "Shades": (15, None), "Snowman": (12, None), "Gift": (12, None), "IceSkating": (21, None), "Rose": (12, None),
    "Meditating": (12, None),
}

data = json.loads(pathlib.Path(sys.argv[1]).expanduser().read_text(encoding="utf-8"))
out = {}
for name, (x, loop) in USE.items():
    e = data[name]
    assert len(e["base"]) == e["w"] * e["h"], name
    assert all(c[0] == "#" and len(c) == 7 for c in e["palette"]), name
    out[name] = {"w": e["w"], "h": e["h"], "x": x, "fps": e["fps"], "colors": e["palette"], "base": e["base"], "deltas": e["deltas"]}
    if loop:
        out[name]["loop"] = loop
# the z's are pale blue, lost on the cream page; its twin in the CLI has them grey
out["VSCodeSleep"]["colors"] = [("#8b8b8b" if c == "#cbd5e1" else c) for c in out["VSCodeSleep"]["colors"]]
target = pathlib.Path(__file__).resolve().parent.parent / "pet-crab-art.js"
target.write_text("// Artwork (c) Anthropic. For this machine only: never commit or publish.\nwindow.__dsCrabArt = " + json.dumps(out, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"{len(out)} animations, {target.stat().st_size // 1024} KB -> {target.name}")
