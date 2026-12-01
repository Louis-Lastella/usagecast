"""Mascots for the limits card: inline SVG, 9 kinds x 4 states (calm, work, tight, limit). Colors are light-dark()
variables and the motion is keyframes, both in static/style.css under .pet; prefers-reduced-motion stops it all."""
import math
import re

KINDS = ("terminal", "duck", "rack", "coffee", "bot", "pixel", "eater", "hamster", "clip")
STATES = ("calm", "work", "tight", "limit")
INK, ACC, ORL, ORD, BODY, GREY = "var(--pet-ink)", "var(--acc)", "var(--pet-orl)", "var(--pet-ord)", "var(--pet-body)", "var(--pet-grey)"
PAPER, SCR, GLOW, SOFT, TINT, CARD = "var(--pet-paper)", "var(--pet-scr)", "var(--pet-glow)", "var(--soft)", "var(--tint)", "var(--card)"
BREW, FOAM, WATER = "var(--pet-brew)", "var(--pet-foam)", "var(--track)"
SW = f'stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"'
MONO = 'font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="700"'


def cl(c):
    return f' class="{c}"' if c else ""


def eyes(x1, x2, y, st, scr=False):
    # pupils look down-right at the 5-hour bar the mood comes from (the pet sits above it); on a screen the dark
    # highlight of the work eyes reads as the pupil, elsewhere it stays a light catch up-right
    hx, hy = (.8, 1.8) if scr else (1.2, -1.3)
    if st == "calm":
        return f'<path d="M{x1-4} {y+1} q4 -5 8 0 M{x2-4} {y+1} q4 -5 8 0" {SW} fill="none"/>'
    if st == "work":
        return (f'<g class="pet-blink"><circle cx="{x1}" cy="{y}" r="3.6" fill="{INK}"/><circle cx="{x2}" cy="{y}" r="3.6" fill="{INK}"/>'
                f'<circle cx="{x1+hx:g}" cy="{y+hy:g}" r="1.2" fill="{PAPER}"/><circle cx="{x2+hx:g}" cy="{y+hy:g}" r="1.2" fill="{PAPER}"/></g>')
    if st == "tight":
        return (f'<circle cx="{x1}" cy="{y}" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><circle cx="{x2}" cy="{y}" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="2"/>'
                f'<g class="pet-dart"><circle cx="{x1+.6:g}" cy="{y+1.6:g}" r="2.2" fill="{INK}"/><circle cx="{x2+.6:g}" cy="{y+1.6:g}" r="2.2" fill="{INK}"/></g>')
    return f'<path d="M{x1-4} {y} q4 3 8 0 M{x2-4} {y} q4 3 8 0" {SW} fill="none"/>'   # asleep


def mouth(x, y, st):
    return {"calm": f'<path d="M{x-4} {y} q4 4 8 0" {SW} fill="none"/>',
            "work": f'<ellipse class="pet-talk" cx="{x}" cy="{y+1}" rx="2.8" ry="2.4" fill="{INK}"/>',
            "tight": f'<path d="M{x-7} {y+1} q3.5 -3 7 0 t7 0" {SW} fill="none"/>',
            "limit": f'<path d="M{x-3} {y+1} h6" {SW}/>'}[st]


def screen(face, off=False):
    """A face drawn on a dark display: the strokes glow, eye highlights take the screen color."""
    return face.replace(INK, GREY if off else GLOW).replace(f'fill="{PAPER}"', f'fill="{SCR}"')


def sweat(x, y):
    return f'<path class="pet-drip" d="M{x} {y} q-5 8 0 11 q5 -3 0 -11z" fill="{PAPER}" stroke="{GREY}" stroke-width="2"/>'


def zz(x, y):
    return (f'<text class="pet-zz" x="{x}" y="{y}" font-size="15" font-weight="700" fill="{GREY}">z</text>'
            f'<text class="pet-zz pet-d2" x="{x+8}" y="{y-6}" font-size="11" font-weight="700" fill="{GREY}">z</text>')


def terminal(st, w):
    frame = (f'<path d="M50 86 h20 l4 12 h-28z" fill="{BODY}" {SW}/><rect x="40" y="97" width="40" height="6" rx="3" fill="{BODY}" {SW}/>'
             f'<rect x="16" y="22" width="88" height="66" rx="11" fill="{BODY}" {SW}/><rect x="24" y="30" width="72" height="50" rx="6" fill="{SCR}"/>')
    t = lambda x, y, s, col=ACC, c="", fs=14: f'<text{cl(c)} x="{x}" y="{y}" font-size="{fs}" {MONO} fill="{col}">{s}</text>'
    if st == "calm":
        return f'<g class="pet-breathe">{frame}{t(41, 54, "^ ^")}{t(30, 72, "&gt;", fs=12)}<rect class="pet-cursor" x="40" y="63" width="7" height="10" fill="{ACC}"/></g>'
    if st == "work":   # code scrolls behind the face
        widths = (30, 22, 40, 18, 34, 26, 38, 20, 30, 22, 40, 18)
        bars = "".join(f'<rect x="{30+(i%3)*4}" y="{34+i*8}" width="{x}" height="3.5" rx="1.75" fill="{ACC if i % 4 == 1 else GREY}" opacity=".7"/>'
                       for i, x in enumerate(widths))
        return (f'{frame}<defs><clipPath id="pet-clip-terminal"><rect x="24" y="30" width="72" height="50" rx="6"/></clipPath></defs>'
                f'<g clip-path="url(#pet-clip-terminal)"><g class="pet-code">{bars}</g></g>'
                f'<rect x="28" y="40" width="64" height="22" rx="4" fill="{SCR}" opacity=".85"/>{t(41, 56, "o o", c="pet-blink")}')
    if st == "tight":
        return f'<g class="pet-shake">{frame}{t(41, 54, "O O")}{t(31, 72, f"! {round(w)}%", c="pet-blinkfast", fs=11)}</g>{sweat(104, 14)}'
    return f'{frame}{t(43, 58, "- -", col=GREY)}<circle class="pet-standby" cx="96" cy="84" r="2.2" fill="{ACC}"/>{zz(100, 24)}'


def duck(st, w):   # rubber-duck debugging
    water = (f'<defs><clipPath id="pet-clip-duck-{st}"><rect x="2" y="80" width="116" height="32"/></clipPath></defs>'
             f'<g clip-path="url(#pet-clip-duck-{st})"><g class="pet-wave"><path d="M-6 100 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 v14 h-160z" fill="{WATER}"/></g></g>')
    eye = {"calm": f'<path d="M77 47 q4 -4 8 0" {SW} fill="none"/>',
           "work": f'<g class="pet-blink"><circle cx="81" cy="46" r="3.6" fill="{INK}"/><circle cx="82.2" cy="44.7" r="1.2" fill="{PAPER}"/></g>',
           "tight": f'<circle cx="81" cy="46" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><circle cx="82" cy="46.5" r="2.2" fill="{INK}"/>',
           "limit": f'<path d="M77 47 q4 3 8 0" {SW} fill="none"/>'}[st]
    body = (f'<path d="M24 74 l-8 -12 l14 6z" fill="{ORL}" {SW}/><ellipse cx="54" cy="82" rx="32" ry="17" fill="{ORL}" {SW}/>'
            f'<path d="M40 78 q14 12 28 0" fill="none" {SW}/><circle cx="76" cy="52" r="17" fill="{ORL}" {SW}/>'
            f'<path d="M90 51 q12 -3 15 3 q-6 7 -15 3z" fill="{ORD}" {SW}/>{eye}')
    if st == "limit":   # asleep with a night cap
        cap = f'<path d="M62 44 q8 -16 26 -6 q-2 -10 -18 -10 q-10 0 -8 16z" fill="{BODY}" {SW}/><circle cx="58" cy="34" r="4" fill="{ACC}"/>'
        return f'<g class="pet-bob2">{body}{cap}</g>{water}{zz(100, 30)}'
    bubble = ""
    if st in ("work", "tight"):
        txt, x = ("&lt;/&gt;", 9) if st == "work" else ("?!", 14)
        bubble = (f'<g class="{"pet-pop" if st == "work" else "pet-blinkfast"}"><rect x="2" y="12" width="40" height="24" rx="8" fill="{PAPER}" {SW}/>'
                  f'<path d="M30 36 l6 7 l1 -7" fill="{PAPER}" {SW}/><text x="{x}" y="29" font-size="12" {MONO} fill="{ACC}">{txt}</text></g>')
    c = {"calm": "pet-bob", "work": "pet-nod", "tight": "pet-shake"}[st]
    return f'{bubble}<g class="{c}">{body}</g>{water}' + (sweat(98, 22) if st == "tight" else "")


def rack(st, w):   # homelab: LCD face + disk LEDs, vent, two fans, network cable with packets
    fan = {"calm": "pet-fan3", "work": "pet-fan2", "tight": "pet-fan1", "limit": ""}[st]
    led = {"calm": "pet-pulse", "work": "pet-blinkfast", "tight": "pet-blinkfast", "limit": "pet-off"}[st]
    lc = ORD if st == "tight" else ACC
    rail = "".join(f'<rect x="{x}" y="18" width="7" height="88" rx="2" fill="{BODY}" {SW}/>'
                   + "".join(f'<circle cx="{x+3.5}" cy="{y}" r="1.3" fill="{GREY}"/>' for y in (30, 46, 62, 78, 94)) for x in (13, 100))
    face = screen(eyes(35, 47, 38 if st in ("calm", "limit") else 37, st, True), st == "limit")
    bays = "".join(f'<rect x="{60+i*9}" y="28" width="6" height="18" rx="1.5" fill="{TINT}" stroke="{INK}" stroke-width="1.6"/>'
                   f'<circle class="{led}" style="animation-delay:-{i*.13:.2f}s" cx="{63+i*9}" cy="42" r="1.5" fill="{lc}"/>' for i in range(4))
    u1 = f'<rect x="20" y="22" width="80" height="30" rx="3" fill="{BODY}" {SW}/><rect x="25" y="27" width="31" height="20" rx="3" fill="{SCR}"/>{face}{bays}'
    u2 = (f'<rect x="20" y="56" width="80" height="18" rx="3" fill="{BODY}" {SW}/>'
          + "".join(f'<path d="M{27+i*6} 61 v8" stroke="{GREY}" stroke-width="2" stroke-linecap="round"/>' for i in range(9))
          + "".join(f'<rect x="{80+i*6}" y="61" width="4" height="8" rx="1" fill="{SCR}"/>' for i in range(3)))
    blades = "".join(f'<path d="M0 0 q-3 -8 3 -10 q4 5 -3 10z" fill="{GREY}" transform="rotate({i*120})"/>' for i in range(3))
    fans = "".join(f'<circle cx="{x}" cy="89" r="10" fill="{TINT}" stroke="{INK}" stroke-width="2"/>'
                   f'<g transform="translate({x} 89)"><g{cl(fan)}>{blades}</g></g>' for x in (38, 62))
    u3 = (f'<rect x="20" y="78" width="80" height="22" rx="3" fill="{BODY}" {SW}/>{fans}'
          f'<circle class="{"pet-standby" if st == "limit" else led}" cx="88" cy="89" r="2.6" fill="{lc}"/>')
    pkt = "" if st == "limit" else f' class="{"pet-pkt2" if st == "calm" else "pet-pkt1"}" stroke-dasharray="3 4"'
    cable = (f'<path d="M100 66 q14 2 12 20 t6 22" fill="none" stroke="{GREY}" stroke-width="3" stroke-linecap="round"/>'
             f'<path d="M100 66 q14 2 12 20 t6 22" fill="none" stroke="{SOFT if st == "limit" else ACC}" stroke-width="1.6"{pkt}/>')
    body = f'{cable}{rail}<path d="M15 106 v5 M104 106 v5" {SW}/>{u1}{u2}{u3}'
    if st == "limit":
        return body + zz(96, 14)
    if st == "tight":   # heat rising over the rack
        heat = "".join(f'<path class="pet-heat" style="animation-delay:-{d}s" d="M{x} 16 q-4 -5 0 -10 q4 -5 0 -10" fill="none" stroke="{ACC}" '
                       f'stroke-width="2.2" stroke-linecap="round"/>' for x, d in ((40, 0), (60, .33), (80, .66)))
        return f'{heat}<g class="pet-shake">{body}</g>{sweat(8, 6)}'
    return body


def coffee(st, w):   # the fill level is what is left of the window
    glass = "M30 40 h52 v42 a16 16 0 0 1 -16 16 h-20 a16 16 0 0 1 -16 -16z"
    level = round(98 - 54 * min(max(100 - w, 0), 100) / 100, 1)   # full = 44, empty = 98 (the bottom of the mug)
    y = {"calm": 70, "work": 72, "tight": 64, "limit": 68}[st]
    face = eyes(49, 63, y, st) + mouth(56, {"calm": 78, "work": 80, "tight": 76, "limit": 76}[st], st)
    spoon = f'<g class="pet-stir"><path d="M64 60 L84 14" stroke="{GREY}" stroke-width="3.5" stroke-linecap="round"/></g>' if st == "work" else ""
    mug = (f'<defs><clipPath id="pet-clip-coffee-{st}"><path d="{glass}"/></clipPath></defs>'
           f'<path d="M82 50 h4 a11 11 0 0 1 0 22 h-4" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
           f'<path d="{glass}" fill="{PAPER}"/><g clip-path="url(#pet-clip-coffee-{st})"><rect x="26" y="{level:g}" width="60" height="70" fill="{BREW}"/>'
           f'<rect x="26" y="{level:g}" width="60" height="5" fill="{FOAM}"/></g>{spoon}<path d="{glass}" fill="none" {SW}/>{face}')
    if st == "limit":
        return f'<g class="pet-breathe">{mug}</g>{zz(92, 30)}'
    steam = ""
    if st in ("calm", "work"):
        steam = "".join(f'<path class="{"pet-steam2" if st == "calm" else "pet-steam1"}" style="animation-delay:-{d}s" d="M{x} 34 q-4 -5 0 -10 q4 -5 0 -10" '
                        f'fill="none" stroke="{SOFT}" stroke-width="2.5" stroke-linecap="round"/>' for x, d in ((46, 0), (60, .5), (72, .25)))
    c = {"calm": "pet-breathe", "work": "", "tight": "pet-shake"}[st]
    return f'{steam}<g{cl(c)}>{mug}</g>' + (sweat(98, 30) if st == "tight" else "")


def bot(st, w):   # the chest battery is what is left of the window
    bars = 0 if st == "limit" else min(max(math.ceil((100 - w) / 25), 0), 4)
    cells = "".join(f'<rect{cl("pet-charge" if st == "limit" else "")} style="animation-delay:-{(3-i)*.5:g}s" x="{49+i*6}" y="88" width="4" height="9" rx="1" '
                    f'fill="{ORD if bars == 1 else ACC}" opacity="{1 if i < bars else .15}"/>' for i in range(4))
    if bars == 1:
        cells = f'<g class="pet-blinkfast">{cells}</g>'
    batt = (f'<rect x="46" y="85" width="27" height="15" rx="3" fill="{PAPER}" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="73" y="89" width="3" height="7" rx="1" fill="{INK}"/>{cells}')
    ant = {"calm": "pet-pulse", "work": "pet-blinkfast", "tight": "pet-blinkfast", "limit": "pet-off"}[st]
    head = (f'<path d="M60 26 V16" {SW}/><circle class="{ant}" cx="60" cy="13" r="4.5" fill="{ACC}"/>'
            f'<rect x="34" y="26" width="52" height="40" rx="12" fill="{BODY}" {SW}/><rect x="40" y="36" width="40" height="22" rx="8" fill="{SCR}"/>'
            + screen(eyes(50, 70, {"calm": 50, "work": 49, "tight": 48, "limit": 50}[st], st, True)))
    body = f'<rect x="40" y="70" width="40" height="36" rx="10" fill="{BODY}" {SW}/>{batt}<path d="M40 82 l-8 8 M80 82 l8 8" {SW}/>'
    if st == "limit":   # on the charging cable
        return f'<path d="M80 96 q16 0 18 10 t14 4" fill="none" stroke="{INK}" stroke-width="2.5"/><g class="pet-breathe">{body}{head}</g>{zz(92, 22)}'
    gear = ""
    if st == "work":
        teeth = "".join(f'<rect x="-2" y="-11" width="4" height="5" fill="{GREY}" transform="rotate({i*45})"/>' for i in range(8))
        gear = f'<g transform="translate(100 36)"><g class="pet-gear">{teeth}<circle r="7" fill="{GREY}"/><circle r="2.5" fill="{CARD}"/></g></g>'
    c = {"calm": "pet-bob", "work": "", "tight": "pet-shake"}[st]
    return f'{gear}<g{cl(c)}>{body}{head}</g>' + (sweat(98, 30) if st == "tight" else "")


def _blob(x, y, w, h, ay, ah=12, aw=8):
    """Block body with a stubby arm on each side, one outline (no seams where the arms join)."""
    lo = h - ay - ah
    return f'M{x} {y} h{w} v{ay} h{aw} v{ah} h{-aw} v{lo} h{-w} v{-lo} h{-aw} v{-ah} h{aw}z'


def _star(x, y):   # the ✻ spinner: six spokes, turning and breathing (6-fold, so 60deg loops seamlessly)
    spokes = "".join(f'<path d="M0 -3 V-9" transform="rotate({i*60})"/>' for i in range(6))
    return (f'<g transform="translate({x} {y})"><g class="pet-pixel-star" stroke="{ACC}" stroke-width="3.2" '
            f'stroke-linecap="round">{spokes}</g></g>')


def pixel(st, w):
    if st == "limit":   # flopped flat: lower, wider, arms on the floor, legs squashed away
        legs = "".join(f'<rect x="{x}" y="82" width="7" height="11" rx="1" fill="{ORL}" {SW}/>' for x in (26, 41, 72, 87))
        face = f'<path d="M41 73 q4 3 8 0 M71 73 q4 3 8 0" {SW} fill="none"/>'
        return (f'<g class="pet-breathe">{legs}<path d="{_blob(22, 60, 76, 26, 16, 8, 7)}" fill="{ORL}" {SW}/>{face}</g>'
                f'{zz(96, 54)}')
    # legs tuck 6 px under the body, so lifting one (or the body bobbing) never shows a gap
    tap = {"calm": "", "work": "pet-pixel-tap", "tight": "pet-pixel-tap"}[st]
    dur = .25 if st == "tight" else .5
    legs = "".join(f'<rect{cl(tap)} style="animation-duration:{dur}s;animation-delay:-{dur/2 * (i % 2):g}s" x="{x}" '
                   f'y="74" width="7" height="20" rx="1" fill="{ORL}" {SW}/>' for i, x in enumerate((32, 45, 68, 81)))
    if st == "tight":   # eyes wide open, pupils darting
        eyes = ("".join(f'<rect x="{x}" y="47" width="12" height="12" rx="2" fill="{PAPER}" stroke="{INK}" stroke-width="2"/>' for x in (40, 68))
                + '<g class="pet-dart">' + "".join(f'<rect x="{x}" y="52" width="5" height="5" fill="{INK}"/>' for x in (45, 73)) + '</g>')
    else:
        eyes = f'<g class="pet-blink"><rect x="43" y="48" width="6" height="10" fill="{INK}"/><rect x="71" y="48" width="6" height="10" fill="{INK}"/></g>'
    body = f'<path d="{_blob(26, 40, 68, 40, 16)}" fill="{ORL}" {SW}/>{eyes}'
    if st == "calm":
        return f'{legs}<g class="pet-bob">{body}</g>'
    if st == "work":
        return f'{_star(106, 22)}{legs}{body}'
    return f'<g class="pet-pixel-run">{legs}{body}</g>{sweat(104, 24)}'


def eater(st, w):
    cx, cy, r = 42, 62, 27
    n = 0 if st == "limit" else min(max(math.ceil((100 - w) / 20), 0), 5)   # dots = what is left of the window
    dot = lambda x, c="", col=ACC: f'<circle{cl(c)} cx="{x}" cy="{cy}" r="3.6" fill="{col}"/>'
    if st == "work":   # conveyor: the row slides one gap per chomp, the front dot is swallowed, a new one fades in at the back
        dots = "".join(dot(76 + 9*i, "pet-eater-gulp" if i == 0 else "pet-eater-tail" if i == n - 1 else "") for i in range(n))
        dots = f'<g class="pet-eater-row">{dots}</g>'
    elif st == "tight":
        dots = dot(76, "pet-blinkfast", ORD)
    else:
        dots = "".join(dot(76 + 9*i) for i in range(n))
    eye = {"calm": f'<path d="M-1 -14 q4 -5 8 0" {SW} fill="none"/>',
           "work": f'<g class="pet-blink"><circle cx="3" cy="-15" r="3.6" fill="{INK}"/><circle cx="4.2" cy="-16.3" r="1.2" fill="{PAPER}"/></g>',
           "tight": f'<circle cx="3" cy="-15" r="5.5" fill="{PAPER}" stroke="{INK}" stroke-width="2"/><circle class="pet-dart" cx="3.6" cy="-13.4" r="2.2" fill="{INK}"/>',
           "limit": f'<path d="M-1 -15 q4 3 8 0" {SW} fill="none"/>'}[st]
    # two half discs hinged at the centre; only the arc and the lip (centre to rim) are stroked. The lower jaw's fill
    # reaches 40deg past the hinge on the left, under the upper jaw, so no antialias seam shows across the closed disc
    lx, ly = round(-r * math.cos(math.radians(40)), 2), round(-r * math.sin(math.radians(40)), 2)
    dur = {"calm": "2s", "work": "1s", "tight": ".5s", "limit": ""}[st]
    anim = lambda c: f' class="{c}" style="animation-duration:{dur}"' if dur else ""
    jaws = (f'<g transform="translate({cx} {cy})"><g{anim("pet-eater-lo")}><path d="M{lx:g} {ly:g} A{r} {r} 0 1 0 {r} 0 L0 0" fill="{ORL}" {SW}/></g>'
            f'<g{anim("pet-eater-up")}><path d="M-{r} 0 A{r} {r} 0 0 1 {r} 0 L0 0" fill="{ORL}" {SW}/>{eye}</g></g>')
    if st == "limit":
        return f'<g class="pet-breathe">{jaws}</g>{zz(66, 34)}'
    if st == "tight":
        return f'{dots}<g class="pet-shake">{jaws}</g>{sweat(20, 24)}'
    return dots + jaws


CX, CY = 50, 55   # wheel hub; rim r 38, running track r 33


def ray(r0, r1, a):
    c, s = math.cos(a), math.sin(a)
    return f'<path d="M{r0 * c:.1f} {r0 * s:.1f} L{r1 * c:.1f} {r1 * s:.1f}"/>'


def hamster(st, w):
    hot = st == "tight"
    rim = ORD if hot else INK
    spin = {"calm": "pet-hamster-w3", "work": "pet-hamster-w2", "tight": "pet-hamster-w1", "limit": ""}[st]
    spokes = "".join(ray(0, 30, i * math.pi / 4) for i in range(8)) + "".join(ray(33, 38, i * math.pi / 8) for i in range(16))
    glow = f'<circle class="pet-pulse" cx="{CX}" cy="{CY}" r="39" fill="none" stroke="{ORD}" stroke-width="7" opacity=".35"/>' if hot else ""
    wheel = (f'<path d="M36 88 L28 105 M64 88 L72 105 M22 105 H78" {SW} fill="none"/>{glow}<circle cx="{CX}" cy="{CY}" r="38" fill="{TINT}"/>'
             f'<g transform="translate({CX} {CY})"><g{cl(spin)} stroke="{GREY}" stroke-width="1.6" stroke-linecap="round">{spokes}</g></g>'
             f'<circle cx="{CX}" cy="{CY}" r="33" fill="none" stroke="{ORD if hot else GREY}" stroke-width="1.6"/>'
             f'<circle cx="{CX}" cy="{CY}" r="38" fill="none" {SW.replace(INK, rim)}/><circle cx="{CX}" cy="{CY}" r="4" fill="{BODY}" {SW}/>')
    # what it powers: a short cable from the stand to a little box with the LED
    led = {"calm": "pet-pulse", "work": "", "tight": "pet-blinkfast", "limit": "pet-off"}[st]
    pkt = "" if st == "limit" else f' class="{"pet-pkt2" if st == "calm" else "pet-pkt1"}" stroke-dasharray="3 4"'
    cable = "M74 105 C84 105 82 97 90 97"
    power = (f'<path d="{cable}" fill="none" stroke="{GREY}" stroke-width="3" stroke-linecap="round"/>'
             f'<path d="{cable}" fill="none" stroke="{SOFT if st == "limit" else ACC}" stroke-width="1.6"{pkt}/>'
             f'<rect x="90" y="84" width="20" height="22" rx="4" fill="{BODY}" {SW}/>'
             f'<circle{cl(led)} cx="100" cy="92" r="3.4" fill="{ORD if hot else ACC}"/>'
             f'<path d="M95 100 h10" stroke="{GREY}" stroke-width="2" stroke-linecap="round"/>')
    if st == "limit":   # curled up asleep, the wheel stands still
        ball = (f'<circle cx="57" cy="61" r="4.5" fill="{ORL}" {SW}/><circle cx="47" cy="74" r="14" fill="{ORL}" {SW}/>'
                f'<circle cx="60" cy="78" r="10" fill="{ORL}" {SW}/><ellipse cx="63" cy="83" rx="5" ry="3.2" fill="{FOAM}"/>'
                f'<path d="M56 76 q3.5 3 7 0" {SW} fill="none"/><circle cx="69.5" cy="79" r="1.8" fill="{INK}"/>')
        return f'{wheel}{power}<g class="pet-breathe">{ball}</g>{zz(86, 70)}'
    run = st != "calm"
    y = -3 if run else 0   # running lifts the body off the track
    if run:   # legs whirl under the body, each pair out of step
        p = .25 if hot else .5
        legs = "".join(f'<g class="pet-hamster-leg{"1" if hot else "2"}" style="animation-delay:-{p * k / 4:g}s">'
                       f'<path d="M{x} 78 v9" stroke="{INK}" stroke-width="5.5" stroke-linecap="round"/>'
                       f'<path d="M{x} 78 v9" stroke="{ORL}" stroke-width="2.5" stroke-linecap="round"/></g>'
                       for x, k in ((38, 0), (44, 2), (55, 1), (60, 3)))
    else:
        legs = f'<ellipse cx="40" cy="86.5" rx="5.5" ry="3" fill="{ORL}" {SW}/><ellipse cx="56" cy="87" rx="5.5" ry="3" fill="{ORL}" {SW}/>'
    mouth = (f'<g class="pet-hamster-pant"><ellipse cx="70" cy="{75 + y}" rx="2.6" ry="3.2" fill="{INK}"/>'
             f'<ellipse cx="70" cy="{77 + y}" rx="1.8" ry="1.3" fill="{ORD}"/></g>') if hot else ""
    body = (f'<circle cx="60" cy="{54 + y}" r="5" fill="{ORL}" {SW}/><circle cx="71" cy="{53 + y}" r="5" fill="{ORL}" {SW}/>'
            f'<ellipse cx="46" cy="{73 + y}" rx="18" ry="15" fill="{ORL}" {SW}/><ellipse cx="50" cy="{81 + y}" rx="10" ry="5" fill="{FOAM}"/>'
            f'<circle cx="64" cy="{67 + y}" r="13" fill="{ORL}" {SW}/><ellipse cx="67" cy="{73.5 + y}" rx="6" ry="4" fill="{FOAM}"/>'
            f'{eyes(60, 71, 64 + y, st)}<circle cx="76.5" cy="{68 + y}" r="2" fill="{INK}"/>{mouth}')
    c = {"calm": "pet-breathe", "work": "pet-hamster-hop", "tight": "pet-hamster-hop1"}[st]
    pet = f'{legs}<g class="{c}">{body}</g>'
    return f'{wheel}{power}' + (f'<g class="pet-shake">{pet}</g>{sweat(94, 30)}' if hot else pet)


def bend(x, y, R, y0=70, cx=60):
    """Curl everything above y0 forward (to the right) around radius R: the limp paperclip. R 0 = straight."""
    if not R or y >= y0:
        return x, y
    t = (y0 - y) / R
    return cx + R - (R - (x - cx)) * math.cos(t), y0 - (R - (x - cx)) * math.sin(t)


def wire(R=0):
    """The paperclip as one polyline (inner end, small U, top U, big U, outer end), sampled finely so it can bend."""
    pts = []

    def line(x, y0, y1, n=12):
        pts.extend((x, y0 + (y1 - y0) * i / n) for i in range(n))

    def arc(x, y, r, a0, a1, n=18):
        pts.extend((x + r * math.cos(a0 + (a1 - a0) * i / n), y + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1))
    line(51, 52, 78); arc(60.5, 78, 9.5, math.pi, 0)
    line(70, 78, 44); arc(56, 44, 14, 0, -math.pi)
    line(42, 44, 82); arc(60, 82, 18, math.pi, 0)
    line(78, 82, 58); pts.append((78, 58))
    d = "M" + " L".join("%.1f %.1f" % bend(x, y, R) for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{d}" fill="none" stroke="{GREY}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')


def clip(st, w):
    paper = (f'<path d="M28 92 H92 L106 108 H14z" fill="{PAPER}" {SW}/>'
             + "".join(f'<path d="M{26.5 - i * 3.5:g} {96 + i * 4} H{93.5 + i * 3.5:g}" stroke="{SOFT}" stroke-width="1.6" stroke-linecap="round"/>' for i in range(3))
             + f'<path d="M37 93.5 L32 106.5" stroke="{ACC}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>')
    if st == "limit":   # slumps sideways against nothing, heavy lids shut
        lids = "".join(f'<circle cx="{x}" cy="46" r="7.5" fill="{BODY}" stroke="{INK}" stroke-width="2"/>'
                       f'<path d="M{x - 4.5} 46 q4.5 3.5 9 0" stroke="{INK}" stroke-width="2.2" stroke-linecap="round" fill="none"/>' for x in (52, 70))
        return f'{paper}<g transform="rotate(18 60 100)"><g class="pet-breathe">{wire()}{lids}</g></g>{zz(92, 36)}'
    r = 8.5 if st == "tight" else 8

    def eye(x, y, c=""):
        p = (f'<circle cx="{x + 2:g}" cy="{y + 2:g}" r="{2.6 if st == "tight" else 3.6}" fill="{INK}"/>'
             f'<circle cx="{x + 3.2:g}" cy="{y + .6:g}" r="1.2" fill="{PAPER}"/>')
        if st == "tight":
            p = f'<g class="pet-dart">{p}</g>'
        return f'<g{cl(c)}><circle cx="{x}" cy="{y}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="2"/>{p}</g>'
    brow = {"calm": "M43 29 q7 -6 14 -1 M63 28 q7 -5 14 1",
            "work": "M43 26 q7 -6 14 -1 M63 25 q7 -5 14 1",
            "tight": "M43 33 q8 -2 14 -7 M63 26 q6 5 14 7"}[st]
    brows = f'<path{cl("pet-clip-brow" if st == "calm" else "")} d="{brow}" stroke="{INK}" stroke-width="3" stroke-linecap="round" fill="none"/>'
    body = f'{wire()}{eye(52, 46)}{eye(70, 46, "pet-blink" if st == "calm" else "")}{brows}'   # calm: the right eye winks
    bubble = ""
    if st in ("work", "tight"):
        if st == "work":   # an idea: light bulb
            glyph = (f'<path d="M97 7 v-2 M88 10 l-2 -1.5 M106 10 l2 -1.5" stroke="{ACC}" stroke-width="2" stroke-linecap="round"/>'
                     f'<circle cx="97" cy="15" r="5.5" fill="{ACC}" stroke="{INK}" stroke-width="1.6"/>'
                     f'<path d="M94.5 22 h5 M95.5 24.5 h3" stroke="{INK}" stroke-width="1.8" stroke-linecap="round"/>')
        else:
            glyph = f'<text x="90" y="21" font-size="12" {MONO} fill="{ACC}">!?</text>'
        bubble = (f'<g class="{"pet-pop" if st == "work" else "pet-blinkfast"}"><rect x="80" y="0" width="34" height="28" rx="8" fill="{PAPER}" {SW}/>'
                  f'<path d="M86 28 l-6 7 l12 -7" fill="{PAPER}" {SW}/><path d="M87 27 h4" stroke="{PAPER}" stroke-width="3"/>{glyph}</g>')
    c = {"calm": "", "work": "pet-bob", "tight": "pet-shake"}[st]
    return f'{paper}{bubble}<g{cl(c)}>{body}</g>' + (sweat(32, 30) if st == "tight" else "")


def paint(svg):
    """fill/stroke="var(--x)" -> style="fill:var(--x)": var() in SVG presentation attributes is not safe in every engine."""
    rx = r' (fill|stroke)="(var\(--[\w-]+\))"'

    def one(m):
        tag = m.group(0)
        css = ";".join(f"{k}:{v}" for k, v in re.findall(rx, tag))
        if not css:
            return tag
        tag = re.sub(rx, "", tag)
        if ' style="' in tag:
            return tag.replace(' style="', f' style="{css};', 1)
        return re.sub(r"^<\w+", lambda t: f'{t.group(0)} style="{css}"', tag)
    return re.sub(r"<\w+[^>]*>", one, svg)


def pet(kind, state, used):
    """One mascot as inline SVG. used (0-100, of the window it follows) sets the coffee level, the bot's battery and the
    terminal's warning, the eater's dots."""
    draw = {"terminal": terminal, "duck": duck, "rack": rack, "coffee": coffee, "bot": bot, "pixel": pixel, "eater": eater,
            "hamster": hamster, "clip": clip}[kind]
    return (f'<svg class="pet-{state}" viewBox="0 0 120 120" width="64" height="64" aria-hidden="true" focusable="false">'
            f'{paint(draw(state, used or 0))}</svg>')
