"""Cuts the painter's seal, 徐桑榆, and stamps it into all four paintings (art/**/seal.webp).

White characters on cinnabar (白文), read from the right: 徐, then 桑 over 榆.
The small seal forms (小篆) follow the Shuowen Jiezi (說文解字), Chen Changzhi's edition of 1873.
Run: pip install pillow && python3 tools/seal.py
"""
from pathlib import Path
from random import Random
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SIZE, UP = 512, 3                       # finished pixels, and how much larger it is cut
ART = Path(__file__).resolve().parent.parent / 'art'
RED = {'ink': '#be281a', '': '#c5301d', 'shadow': '#cc2a1a', 'dun': '#b93a24'}  # the red of the kasaya in each painting

# Strokes as points in a unit square, x right and y down. Smooth curves are run through them.
XU = [  # 彳 and 余
    [(.27, .00), (.29, .07), (.20, .14), (.03, .22)],
    [(.24, .24), (.25, .30), (.17, .38), (.02, .47)],
    [(.22, .35), (.15, .47), (.14, .62), (.17, .82), (.23, 1)],
    [(.69, .00), (.62, .10), (.52, .18), (.40, .25)], [(.69, .00), (.77, .10), (.87, .18), (1, .25)],
    [(.53, .29), (.86, .29)], [(.695, .29), (.695, 1)],
    [(.46, .38), (.48, .48), (.58, .53), (.695, .54), (.81, .53), (.92, .48), (.94, .38)],
    [(.56, .64), (.55, .78), (.51, .90), (.43, .99)], [(.83, .64), (.84, .78), (.89, .90), (.99, .99)],
]
def hand(x, y, w, h):  # 又: three fingers reaching left from one arm
    return [[(x + u * w, y + v * h) for u, v in s] for s in (
        [(.00, .20), (.10, .06), (.45, .03), (.80, .04), (.90, .16), (.91, .50), (1, 1)],
        [(.00, .52), (.12, .40), (.45, .37), (.91, .37)],
        [(.04, .88), (.16, .75), (.45, .71), (.92, .70)])]
def tree(x, y, w, h):  # 木: branches up, roots down
    return [[(x + u * w, y + v * h) for u, v in s] for s in (
        [(.5, 0), (.5, 1)], [(.03, .04), (.06, .23), (.22, .36), (.5, .39), (.78, .36), (.94, .23), (.97, .04)],
        [(.00, .98), (.05, .78), (.22, .64), (.5, .60), (.78, .64), (.95, .78), (1, .98)])]
SANG = hand(.24, .00, .50, .30) + hand(.00, .32, .44, .29) + hand(.54, .32, .44, .29) + tree(.16, .63, .68, .37)
YU = tree(.00, .02, .33, .98) + [  # 木 and 俞
    [(.71, .00), (.64, .10), (.55, .17), (.44, .22)], [(.71, .00), (.79, .10), (.88, .17), (1, .22)],
    [(.60, .24), (.83, .24)],
    [(.68, .34), (.54, .35), (.52, .46), (.52, .74), (.51, .88), (.46, .99)],
    [(.68, .34), (.71, .42), (.71, .84), (.68, .97), (.60, .99)], [(.52, .53), (.71, .53)], [(.52, .71), (.71, .71)],
    [(.85, .34), (.81, .48), (.82, .68), (.88, .98)], [(1, .34), (.95, .46), (.96, .62), (1, .82)],
]
PLACES = [(XU, 278, 44, 192, 424, 17), (SANG, 42, 44, 200, 200, 13), (YU, 42, 268, 200, 200, 13)]  # x, y, width, height, blade


def smooth(p, n=24):
    if len(p) < 3: return p
    q, out = [p[0], *p, p[-1]], []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out + [p[-1]]


def noise(r, cell, n):  # soft random field, 0..255
    m = n // cell + 2
    im = Image.new('L', (m, m)); im.putdata([r.randrange(256) for _ in range(m * m)])
    return im.resize((n, n), Image.BICUBIC)


def cut():
    n, r = SIZE * UP, Random(498)
    stone = Image.new('L', (n, n)); d = ImageDraw.Draw(stone)
    d.rounded_rectangle([8 * UP, 8 * UP, n - 8 * UP, n - 8 * UP], 20 * UP, fill=255)
    for strokes, x, y, w, h, blade in PLACES:
        rad = blade * UP / 2
        for s in strokes:
            for (ax, ay), (bx, by) in zip(*(lambda c: (c, c[1:]))(smooth([((x + u * w) * UP, (y + v * h) * UP) for u, v in s]))):
                for k in range(8):
                    cx, cy = ax + (bx - ax) * k / 8, ay + (by - ay) * k / 8
                    d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=0)
                if abs(bx - ax) + abs(by - ay) > rad: d.line([ax, ay, bx, by], fill=0, width=round(rad * 2))
                d.ellipse([bx - rad, by - rad, bx + rad, by + rad], fill=0)
    # a knife leaves slightly uneven edges: soften, nudge with noise, harden again
    soft = stone.filter(ImageFilter.GaussianBlur(3 * UP))
    rough = Image.blend(noise(r, 9 * UP, n), noise(r, 26 * UP, n), .5)
    edge = ImageChops.add(soft, rough.point(lambda v: v * .30), offset=-38).point(lambda v: max(0, min(255, (v - 118) * 14)))
    paste = noise(r, 5 * UP, n).point(lambda v: 255 if v > 34 else 175 + v * 2)  # seal paste never prints quite solid
    return ImageChops.multiply(edge, paste).resize((SIZE, SIZE), Image.LANCZOS)


if __name__ == '__main__':
    mask = cut()
    for folder, red in RED.items():
        im = Image.new('RGBA', mask.size, red); im.putalpha(mask)
        out = ART / folder / 'seal.webp'; im.save(out, quality=88, method=6); print(out.relative_to(ART.parent), out.stat().st_size // 1024, 'KB')
