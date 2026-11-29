"""Extract the actual near parapet pixels for depth sorting with people crossing the arch."""
from pathlib import Path
from PIL import Image, ImageDraw

assets = Path(__file__).resolve().parents[2] / "assets"
bridge = Image.open(assets / "bridge.png").convert("RGBA")
mask = Image.new("L", bridge.size, 0)
draw = ImageDraw.Draw(mask)
def crown(x):
    return round(19 + 17 * (abs((x - 78) / 76) ** 1.8))

xs = range(3, 153)
draw.polygon([(x, crown(x) + 7) for x in xs] + [(152, 60), (3, 60)], fill=255)
for x in range(5, 153, 18):
    y = crown(x) + 8
    draw.rectangle((x - 2, y - 8, x + 2, y), fill=255)
    draw.rectangle((x - 3, y - 9, x + 2, y - 8), fill=255)
    if x + 16 <= 152:
        draw.line([(x + 2, y - 5), (x + 16, crown(x + 16) + 3)], fill=255, width=2)
        draw.line([(x + 2, y - 6), (x + 16, crown(x + 16) + 2)], fill=255)
front = Image.new("RGBA", bridge.size)
front.paste(bridge, mask=mask)
front.save(assets / "bridgeFront.png", optimize=True)
