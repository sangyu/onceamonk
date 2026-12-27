"""Carves a small display font in the manner of the Shiping Gong inscription (始平公造像记, Longmen, 498 CE).

Every stroke is a knife-cut polygon: slab ends, spurred corners, a triangular foot on 捺, wedge dots.
Strokes are drawn on a 100 x 100 grid, y down, joined, chipped along the edge, and written out as a font.
    pip install fonttools shapely brotli
    python3 carve.py
"""
import math, random, os, sys
from shapely.geometry import Polygon, MultiPolygon, Point
from shapely.ops import unary_union
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__))
HEAVY = 1.07
def P_(pts): 
    g = Polygon(pts); return g if g.is_valid else g.buffer(0)

def local(x0, y0, x1, y1):
    L = math.hypot(x1 - x0, y1 - y0) or 1; ux, uy = (x1 - x0) / L, (y1 - y0) / L
    return L, lambda s, t: (x0 + ux * s + uy * t, y0 + uy * s - ux * t)          # t: to the left of travel (up, for a stroke going right)

def H(x0, y0, x1, y1, w=11, end=True, pt=False):
    w *= HEAVY
    L, f = local(x0, y0, x1, y1)
    a = [(-.62*w, .10*w), (.05*w, .30*w)] if pt else [(-.62*w, .78*w), (.55*w, .46*w)]
    b = [(L-1.3*w, .42*w), (L-.60*w, .60*w), (L+.22*w, 1.02*w), (L+.26*w, .62*w), (L-.42*w, -.56*w)] if end else [(L, .46*w), (L, -.46*w)]
    return P_([f(*p) for p in a + [(L*.5, .33*w)] + b + [(L*.55, -.36*w), (.60*w, -.46*w), (.10*w, -.62*w)]])
def V(x0, y0, x1, y1, w=12, pt=False, top=True):
    w *= HEAVY
    L, f = local(x0, y0, x1, y1)                                                  # going down: t>0 is the right side
    a = [(-.58*w, -.78*w), (-.04*w, .10*w), (.14*w, .64*w), (.85*w, .43*w)] if top else [(0, -.46*w), (0, .46*w)]
    b = [(L-1.2*w, .42*w), (L+.35*w, .02*w), (L-1.0*w, -.44*w)] if pt else [(L-.22*w, .56*w), (L+.34*w, -.46*w), (L-.05*w, -.57*w)]
    return P_([f(*p) for p in a + [(L*.5, .39*w)] + b + [(L*.5, -.40*w), (.55*w, -.46*w)]])
def ZH(x0, y0, x1, y1, x2, y2, wh=10, wv=11, hook=False, foot=True):             # 横折 with a square shoulder
    sh = P_([(x1-1.2*wv, y1-.42*wh), (x1-.10*wv, y1-.92*wh), (x1+.70*wv, y1-.28*wh), (x1+.62*wv, y1+.25*wh), (x1+.44*wv, y1+1.0*wh), (x1-.46*wv, y1+1.0*wh), (x1-1.2*wv, y1+.44*wh)])
    g = [H(x0, y0, x1, y1, wh, end=False), sh, V(x1, y1, x2, y2, wv, top=False)]
    if hook: g.append(K(x2, y2, wv))
    return unary_union(g)
def K(x, y, w):                                                                    # flat triangular hook to the left
    return P_([(x+.50*w, y-1.0*w), (x+.52*w, y+.10*w), (x+.05*w, y+.38*w), (x-.55*w, y+.22*w), (x-1.62*w, y-.42*w), (x-1.50*w, y-.62*w), (x-.42*w, y-.58*w)])
def spine(pts, n=28):
    p = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i-1:i+3]
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2*b[j] + (c[j]-a[j])*t + (2*a[j]-5*b[j]+4*c[j]-d[j])*t*t + (3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0, 1)))
    out.append(pts[-1]); return out
def swept(pts, half):                                                              # half(t) -> (left, right) half widths
    S = spine(pts); n = len(S); D = [0]
    for i in range(1, n): D.append(D[-1] + math.dist(S[i], S[i-1]))
    A, B = [], []
    for i in range(n):
        q, r = S[max(0, i-1)], S[min(n-1, i+1)]; m = math.dist(q, r) or 1; ux, uy = (r[0]-q[0])/m, (r[1]-q[1])/m; l, rr = half(D[i] / D[-1])
        A.append((S[i][0] + uy*l, S[i][1] - ux*l)); B.append((S[i][0] - uy*rr, S[i][1] + ux*rr))
    return S, A, B
def P(pts, w=11, cut=True):                                                       # 撇: slab head, keeps its weight, sliced to a tip that lifts
    S, A, B = swept(pts, lambda t: ((.46 + .06*t)*w, (.46 + .02*t)*w)); n = len(S); k = int(n * .80)
    (x0, y0), (x1, y1) = S[0], S[-1]; head = [(x0-.72*w, y0-.30*w), (x0-.10*w, y0-.28*w), (x0+.62*w, y0+.02*w)] if cut else []
    # travelling down-left, A is the lower right side? choose by position
    lower = A if A[k][1] > B[k][1] else B; upper = B if lower is A else A
    q = S[-6]; m = math.dist(q, S[-1]) or 1; dx, dy = (x1-q[0])/m, (y1-q[1])/m; nx, ny = (dy, -dx) if (dy*(upper[k][0]-S[k][0]) - dx*(upper[k][1]-S[k][1])) > 0 else (-dy, dx)
    k = int(n * .90); j = int(n * .86); return P_(head[:1][::-1] + upper[2:k+1] + [(x1+dx*.92*w+nx*.34*w, y1+dy*.92*w+ny*.34*w), (x1+dx*.90*w+nx*.16*w, y1+dy*.90*w+ny*.16*w), (x1+dx*.02*w-nx*.56*w, y1+dy*.02*w-ny*.56*w)] + lower[2:j][::-1] + head[1:][::-1])
def N(pts, w=14):                                                                 # 捺: thin head swelling to a flat triangular foot
    f = lambda t: ((.17 + .30*min(1, t/.75))*w, (.17 + .36*min(1, t/.75))*w); S, A, B = swept(pts, f); n = len(S); k = int(n * .70); (x1, y1) = S[-1]
    lower = A if A[k][1] > B[k][1] else B; upper = B if lower is A else A; fx, fy = lower[k]
    return P_(upper[:int(n*.90)] + [(x1+.80*w, y1+.30*w), (x1+.74*w, y1+.42*w), (fx+.42*w, y1+.54*w), (fx+.02*w, fy+.10*w)] + lower[:k][::-1])
def D(x0, y0, x1, y1, w=11):                                                      # 点: a wedge, sharp above and sliced below
    L, f = local(x0, y0, x1, y1); return P_([f(-.48*w, .14*w), f(.10*w, .28*w), f(L*.62, .54*w), f(L+.40*w, .46*w), f(L+.08*w, -.10*w), f(L-.38*w, -.70*w), f(L*.42, -.36*w), f(.05*w, -.14*w)])
def T(*pts): return P_(pts)                                                       # anything else, cut by hand

G = {
 '从': [P([(27,15),(27,42),(18,62),(5,80)],12), T((25,46),(33,44),(41,57),(49,66),(45,80),(37,76),(32,62)), P([(63,13),(62,40),(53,62),(36,82)],13), N([(62,36),(72,60),(95,82)],16)],
 '前': [D(25,9,39,25,11), P([(74,9),(69,17),(61,26)],10), H(5,37,95,32,11), P([(20,49),(20,68),(12,90)],10), ZH(20,50,45,48,45,87,8,11,True), H(24,62,42,61,6,False), H(24,74,42,73,6,False), V(63,48,63,76,10), V(85,42,85,86,12), K(85,86,12)],
 '有': [H(9,28,94,23,12), P([(50,9),(43,32),(28,54),(6,72)],12), V(38,47,37,91,11), ZH(38,48,76,45,75,88,9,12,True), H(42,62,70,61,7,False), H(42,75,70,74,7,False)],
 '座': [T((46,1),(59,8),(57,17),(46,17)), H(16,23,93,18,10), P([(22,24),(20,54),(6,88)],11), P([(40,33),(37,46),(28,57)],8), D(41,47,51,58,8), P([(74,31),(71,44),(62,55)],8), D(75,46,88,57,8), V(57,30,57,86,10), H(34,69,84,66,9), H(22,89,95,85,11)],
 '山': [V(50,10,50,78,15), V(17,42,17,86,13), H(17,83,84,79,12,False), V(85,37,84,92,14)],
 '上': [V(46,11,46,84,15), H(52,44,84,40,13,pt=True), H(6,85,95,80,15)],
 '庙': [T((47,1),(61,8),(59,18),(47,18)), H(18,25,93,20,11), P([(24,26),(22,56),(6,88)],12), V(61,32,61,84,11), V(37,47,38,92,11), ZH(37,49,86,45,85,92,10,12), H(42,67,80,66,7,False), H(39,86,84,85,9,False)],
 '里': [V(23,13,25,55,11), ZH(23,15,78,12,76,54,10,12), H(28,33,72,32,7,False), H(26,51,76,50,8,False), V(51,14,51,86,12), H(18,70,84,66,10), H(5,89,95,84,13)],
 '个': [P([(52,8),(42,29),(26,46),(5,59)],14), N([(50,12),(66,36),(95,56)],17), V(50,43,50,94,15)],
 '老': [H(24,22,76,18,10), V(49,5,49,40,12), H(5,43,95,38,11), P([(86,12),(70,38),(44,60),(8,78)],11), P([(82,52),(64,63),(46,70)],9), V(42,55,42,84,12), H(40,86,88,86,12,False), T((78,82),(84,72),(93,60),(97,78),(93,92),(84,92))],
 '和': [P([(47,8),(33,15),(14,20)],9), H(4,38,52,34,10), V(30,17,30,93,13), P([(28,40),(20,57),(5,72)],9), D(35,46,51,63,10), V(60,36,62,84,11), ZH(60,38,92,35,89,84,10,12), H(62,78,89,77,10,False)],
 '尚': [V(50,4,50,33,12), D(22,11,36,28,11), P([(80,9),(74,19),(66,28)],10), V(14,38,14,93,12), ZH(14,40,88,36,87,89,10,13,True), V(34,56,35,82,10), ZH(34,58,67,56,65,82,8,10), H(36,78,66,77,8,False)],
 '对': [ZH(7,28,44,24,43,30,10,10), P([(45,24),(37,52),(8,82)],12), T((9,40),(18,38),(31,54),(50,69),(46,84),(36,80),(20,60)), H(52,37,97,32,11), V(79,8,79,88,14), K(79,88,14), D(55,48,67,65,11)],
 '小': [V(51,8,51,88,16), K(51,88,16), P([(28,34),(21,51),(7,66)],13), T((69,34),(79,32),(88,46),(98,58),(94,74),(84,70),(76,52))],
 '说': [D(12,9,26,25,12), ZH(3,42,23,40,23,82,9,11), T((14,94),(14,82),(24,78),(41,62),(43,66),(30,84)), D(50,9,60,24,10), P([(88,8),(83,17),(76,25)],10), V(50,34,52,59,10), ZH(50,36,87,33,85,59,9,11), H(53,55,84,54,8,False), P([(63,58),(58,74),(42,90)],11), V(75,58,75,86,11), H(73,88,94,88,11,False), T((86,85),(92,73),(97,66),(100,80),(98,94),(88,94))],
 '回': [V(12,13,13,94,13), ZH(12,15,88,11,87,94,11,14), H(14,87,87,86,11,False), V(34,38,35,69,11), ZH(34,40,67,38,65,69,10,12), H(36,64,65,63,10,False)],
 '环': [H(5,23,40,19,10), H(7,49,38,45,9), V(23,21,23,78,12), T((3,88),(3,76),(22,72),(43,62),(45,66),(26,82)), H(47,21,97,16,11), P([(77,21),(67,47),(46,66)],12), V(73,40,73,93,13), T((77,42),(85,41),(92,51),(99,58),(96,72),(88,69),(82,55))],
 '寺': [H(22,21,78,17,11), V(50,4,50,42,13), H(5,44,95,39,12), H(14,66,91,61,11), V(69,48,69,90,14), K(69,90,14), D(28,70,42,86,12)],
 '中': [V(14,30,17,67,13), ZH(14,32,86,28,83,67,11,14), H(18,61,82,60,11,False), V(50,5,50,96,16)],
 '外': [P([(31,8),(24,29),(8,46)],11), ZH(25,31,49,28,48,33,10,10), P([(51,28),(42,58),(10,88)],12), D(22,44,37,60,10), V(71,7,71,95,15), T((76,34),(85,33),(92,43),(99,50),(96,65),(88,61),(82,48))],
 '英': [H(6,20,94,15,10), V(32,5,32,31,10), V(68,4,67,30,10), V(24,38,26,58,10), ZH(24,40,79,37,77,58,9,11), H(4,63,96,58,11), P([(50,28),(48,58),(35,76),(8,90)],12), N([(51,60),(66,74),(94,89)],14)],
 '水': [V(50,6,50,90,15), K(50,90,15), ZH(8,33,34,30,33,34,9,9), P([(36,30),(28,54),(7,74)],12), P([(88,20),(76,33),(61,42)],11), N([(55,36),(70,60),(95,79)],16)],
 '墨': [V(23,6,25,37,9), ZH(23,8,77,5,75,36,8,10), D(35,14,41,25,7), P([(66,13),(63,19),(59,25)],6), V(50,8,50,52,9), H(26,33,74,32,6,False), H(22,44,78,42,7), H(6,56,94,52,8), D(15,61,22,70,8), D(37,60,42,69,7), D(58,60,64,69,7), D(78,59,87,69,8), H(28,80,72,77,8), V(50,69,50,92,10), H(4,95,96,91,9)],
 '青': [H(18,16,82,12,9), V(50,3,50,44,11), H(24,30,76,27,8), H(4,45,96,40,10), P([(28,54),(27,74),(20,93)],10), ZH(28,55,75,52,74,90,9,12,True), H(32,68,68,67,6,False), H(32,80,68,79,6,False)],
 '绿': [P([(27,9),(19,22),(9,32)],9), H(6,36,25,33,8,False), P([(35,24),(23,43),(9,56)],9), H(6,60,37,54,9), T((2,90),(3,78),(20,74),(38,65),(40,69),(24,82)), ZH(49,14,85,11,83,38,9,10), H(53,27,80,26,7,False), H(45,43,97,39,10), V(69,42,69,90,12), K(69,90,12), D(48,50,58,61,9), T((42,86),(43,76),(53,71),(63,62),(64,67),(55,80)), P([(92,49),(86,57),(78,63)],8), T((76,62),(82,60),(89,69),(99,77),(94,90),(86,85))],
 '琴': [H(8,10,45,7,8), H(11,24,43,21,7), V(26,7,26,40,9), H(4,42,47,37,8), H(54,7,93,3,8), H(57,20,90,17,7), V(73,4,73,37,9), H(52,38,97,33,8), P([(52,41),(38,57),(8,75)],12), N([(51,44),(66,56),(94,71)],15), D(45,57,55,66,8), ZH(28,77,68,73,66,80,9,10), P([(68,74),(60,86),(46,96)],11)],
 '皮': [ZH(16,23,85,18,79,32,10,11), P([(20,25),(19,54),(5,86)],12), V(50,3,50,46,12), ZH(28,50,73,45,71,52,10,10), P([(73,48),(58,70),(20,90)],12), N([(34,56),(56,74),(94,90)],14)],
 '影': [V(11,5,13,31,8), ZH(11,7,48,5,46,31,7,8), H(15,18,44,17,5,False), H(15,29,45,28,6,False), H(3,40,56,37,7), V(16,46,18,62,8), ZH(16,48,45,46,43,62,7,8), H(18,60,43,59,6,False), V(31,63,31,90,9), K(31,90,9), P([(17,70),(13,78),(5,85)],7), D(42,68,53,81,8), P([(88,6),(77,18),(62,27)],10), P([(92,34),(79,50),(62,59)],11), P([(96,63),(80,82),(58,93)],12)],
 '敦': [T((24,0),(35,6),(34,13),(24,12)), H(4,19,53,15,8), V(13,25,15,40,8), ZH(13,27,44,24,42,40,7,8), H(15,38,42,37,6,False), ZH(10,50,46,46,40,54,8,8), P([(44,50),(38,57),(30,62)],7), V(29,60,29,90,10), K(29,90,10), H(3,73,54,67,8), P([(69,4),(63,22),(52,37)],11), H(62,27,97,22,10), P([(88,26),(75,60),(48,91)],12), N([(60,40),(74,66),(95,88)],15)],
 '煌': [D(6,30,13,46,8), P([(41,24),(37,35),(30,43)],8), P([(24,7),(23,50),(6,86)],11), D(25,58,39,79,9), P([(74,1),(69,8),(62,13)],8), V(54,16,56,44,8), ZH(54,18,91,14,89,44,8,9), H(58,30,87,29,6,False), H(58,42,88,41,6,False), H(50,57,95,52,9), H(54,74,92,70,8), V(73,54,73,90,10), H(46,94,98,89,10)],
 '：': [T((41,27),(56,24),(60,38),(45,43)), T((41,61),(56,58),(60,72),(45,77))],
}

def chip(poly, seed):
    """Break the edge the way worn stone and rubbing paper do, and leave a few pinholes."""
    r = random.Random(seed); out = []
    def ring(c):
        c = list(c.coords)[:-1]; q = []; n = len(c); sg = 1 if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(c, c[1:] + c[:1])) > 0 else -1
        for i in range(n):
            a, b = c[i], c[(i + 1) % n]; L = math.dist(a, b); k = max(1, int(L / r.uniform(2.2, 5.5))); q.append((a[0] + r.uniform(-.2, .2), a[1] + r.uniform(-.2, .2)))
            for j in range(1, k):
                t = (j + r.uniform(-.42, .42)) / k; nx, ny = -(b[1]-a[1]) / (L or 1), (b[0]-a[0]) / (L or 1); d = r.gauss(0, .17) - (r.uniform(.5, 1.25) if r.random() < .07 else 0); q.append((a[0] + (b[0]-a[0])*t + nx*d*sg, a[1] + (b[1]-a[1])*t + ny*d*sg))
        return q
    for g in (poly.geoms if isinstance(poly, MultiPolygon) else [poly]):
        if g.area < 3: continue
        p = Polygon(ring(g.exterior), [ring(h) for h in g.interiors if Polygon(h).area > 2.5]).buffer(0); x0, y0, x1, y1 = g.bounds; holes = []
        for _ in range(int(g.area / 75)):
            x, y = r.uniform(x0, x1), r.uniform(y0, y1); s = r.uniform(.30, .85)
            if g.contains(Point(x, y).buffer(s + 1.2)): m = r.randint(5, 7); holes.append(Polygon([(x + math.cos(i/m*6.283)*s*r.uniform(.6, 1.3), y + math.sin(i/m*6.283)*s*r.uniform(.5, 1.0)) for i in range(m)]))
        out.append(p.difference(unary_union(holes)) if holes else p)
    return unary_union(out)

def glyph(c):
    g = unary_union(G[c]).buffer(.35, join_style=2).buffer(-.35, join_style=2)
    if c != '：':                                                                  # fill the square evenly, a little wider than tall
        x0, y0, x1, y1 = g.bounds; g = affinity.translate(g, -x0, -y0); g = affinity.scale(g, 96 / (x1-x0), min(1.06, 90 / (y1-y0)), origin=(0, 0)); h = g.bounds[3]; g = affinity.translate(g, 2, 50 - h/2); g = affinity.skew(g, 0, -1.6, origin=(50, 50))
    return chip(g, ord(c))

def build(path, chars):
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    names = ['.notdef', 'space'] + ['u%04X' % ord(c) for c in chars]; gl = {}
    for n in names[:2]: gl[n] = TTGlyphPen(None).glyph()
    for c, n in zip(chars, names[2:]):
        pen = TTGlyphPen(None); g = glyph(c)
        for p in (g.geoms if isinstance(g, MultiPolygon) else [g]):
            for k, ring in enumerate([p.exterior] + list(p.interiors)):
                pts = [(round(x * 10), round(880 - y * 10)) for x, y in list(ring.coords)[:-1]]
                area = sum(a[0]*b[1] - b[0]*a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
                if (area > 0) == (k == 0): pts.reverse()                           # outlines clockwise, counters the other way
                pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
        gl[n] = pen.glyph()
    fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap({32: 'space', **{ord(c): n for c, n in zip(chars, names[2:])}}); fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({n: (1000 if n != 'space' else 400, fb.font['glyf'][n].xMin if hasattr(fb.font['glyf'][n], 'xMin') else 0) for n in names}); fb.setupHorizontalHeader(ascent=880, descent=-120)
    fb.setupNameTable({'familyName': 'Huihuan Stele', 'styleName': 'Regular', 'uniqueFontIdentifier': 'HuihuanStele-Regular-1.0', 'fullName': 'Huihuan Stele Regular', 'psName': 'HuihuanStele-Regular', 'version': 'Version 1.0', 'designer': 'Carved in code after the Shiping Gong inscription, 498 CE', 'licenseDescription': 'SIL Open Font License 1.1', 'licenseInfoURL': 'https://openfontlicense.org'})
    fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, sTypoLineGap=0, usWinAscent=880, usWinDescent=120); fb.setupPost(); fb.save(path + '.ttf')
    fb.font.flavor = 'woff2'; fb.font.save(path + '.woff2')

if __name__ == '__main__':
    out = os.path.join(HERE, 'huihuan-stele'); build(out, list(G)); web = os.path.join(HERE, '..', '..', 'fonts', 'huihuan-stele.woff2'); os.replace(out + '.woff2', web); print(len(G), 'characters', os.path.getsize(web) // 1024, 'KB')
