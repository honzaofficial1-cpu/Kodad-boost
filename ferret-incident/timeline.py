"""Master timeline for THE FERRET INCIDENT.

Generates build/timeline.json, used by both the canvas renderer (render.html)
and the audio synthesizer (audio.py). Every time value is in seconds of video.
"""
import json, math, random, os

FPS = 24
W, H = 1280, 720
VO_STRETCH = 1 / 0.93   # narration is pitched down 7%, which also lengthens it

dur = json.load(open('build/vo/durations.json'))
vo_len = {k: round(v * VO_STRETCH, 2) for k, v in dur.items()}

scenes, texts, events, vo = [], [], [], []
ferret_tracks = {}   # name -> list of [t, x, y, elev, mode]
man_tracks = {}      # name -> list of [t, x, y, pose, carry]


def scene(t0, t1, kind, **p):
    scenes.append(dict(t0=t0, t1=t1, kind=kind, **p))


def text(t0, t1, s, style='alert', **p):
    texts.append(dict(t0=t0, t1=t1, text=s, style=style, **p))


def ev(t, kind, **p):
    events.append(dict(t=round(t, 3), kind=kind, **p))


def say(key, t):
    vo.append(dict(key=key, t=t, len=vo_len[key]))
    return t + vo_len[key]


# ---------------------------------------------------------------- room layout
FLOOR_Y0, FLOOR_Y1 = 330, 700
CHAIR = dict(x=960, y=520, seat=92)      # front-of-chair floor point, seat elevation
BAG = dict(x=735, y=600)

rng = random.Random(1717)


def floor_point(r):
    y = r.uniform(400, 680)
    # floor is narrower toward the back; keep clear of the bed (left)
    xmin = 600 - (y - 400) * 0.35
    xmax = 1120 + (y - 400) * 0.35
    return r.uniform(xmin, xmax), y


def chaos_track(t0, t1, seed, start=None, chair_hops=(), bag_visits=(), objects=()):
    """Random zooming path. chair_hops: times at which the ferret lands on the
    seat; it jumps back down shortly after. bag_visits: (t, dur) in the bag."""
    r = random.Random(seed)
    k = []
    x, y = start or floor_point(r)
    t = t0
    k.append([t, x, y, 0, 0])
    plan = sorted([(h, 'hop') for h in chair_hops] + [(b[0], 'bag', b[1]) for b in bag_visits])
    pi = 0
    while t < t1:
        nxt = plan[pi] if pi < len(plan) else None
        if nxt and t + 1.2 >= nxt[0]:
            if nxt[1] == 'hop':
                land = nxt[0]
                # run to chair front, hop up, sit briefly, hop down
                k.append([land - 0.55, CHAIR['x'] - 20, CHAIR['y'] + 6, 0, 0])
                k.append([land, CHAIR['x'], CHAIR['y'] - 6, CHAIR['seat'], 0])
                ev(land, 'thud', vol=0.55)
                ev(land + 0.05, 'dook', n=3, vol=0.5)
                down = land + r.uniform(0.35, 0.6)
                k.append([down, CHAIR['x'] + 10, CHAIR['y'] - 4, CHAIR['seat'], 0])
                lx, ly = CHAIR['x'] + r.uniform(-140, 40), CHAIR['y'] + r.uniform(30, 90)
                k.append([down + 0.42, lx, ly, 0, 0])
                ev(down + 0.42, 'thud', vol=0.7)
                t = down + 0.42
            else:
                bt, bd = nxt[0], nxt[2]
                k.append([bt - 0.05, BAG['x'] + 30, BAG['y'] - 5, 0, 0])
                k.append([bt, BAG['x'], BAG['y'], 0, 1])
                k.append([bt + bd, BAG['x'], BAG['y'], 0, 1])
                ev(bt, 'rustle', dur=bd, vol=0.8)
                ex, ey = BAG['x'] + r.uniform(60, 220), BAG['y'] + r.uniform(-120, 40)
                k.append([bt + bd + 0.3, ex, ey, 0, 0])
                t = bt + bd + 0.3
            pi += 1
            continue
        nx, ny = floor_point(r)
        d = math.hypot(nx - x, ny - y)
        speed = r.uniform(420, 720)
        dt = max(0.22, d / speed)
        t += dt
        x, y = nx, ny
        k.append([round(t, 3), round(x, 1), round(y, 1), 0, 0])
        if r.random() < 0.55:
            ev(t, 'dook', n=r.randint(3, 7), vol=r.uniform(0.35, 0.6))
        if r.random() < 0.25:   # war-dance pause/bounce
            t += r.uniform(0.12, 0.3)
            k.append([round(t, 3), x + r.uniform(-25, 25), y + r.uniform(-15, 15), 0, 0])
            ev(t, 'scuff', vol=0.35)
    for (ot, oid) in objects:
        ev(ot, 'fall', obj=oid)
        ev(ot + 0.38, 'crash', vol=0.9, obj=oid)
    return k


def still_track(t0, t1, x, y, pose='sit'):
    return [[t0, x, y, 0, 0], [t1, x, y, 0, 0]], pose


# ---------------------------------------------------------------- the night
# 0. Cold open
scene(0, 8, 'black')
text(0.6, 7.4, 'THE FOLLOWING FOOTAGE WAS RECOVERED\nFROM A RESIDENTIAL APARTMENT.', 'card')
say('n01', 0.9)
ev(0.0, 'drone_start')

# 1. Title
scene(8, 15.5, 'title')
ev(8.0, 'sting', vol=1.0)
ev(8.0, 'glitch', dur=0.5)
ev(15.3, 'glitch', dur=0.25)

# 2. Bedroom, calm
scene(15.5, 33.5, 'room', cam='CAM 01  BEDROOM', clock=[15.5, 23 * 3600 + 47 * 60 + 12, 1.0],
      ferret=dict(id='s01', pose='sit', x=850, y=560), woman='cry',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=0, sleep='0h 00m'))
say('n02', 16.2)
say('n03', 23.0)
for t in [16.5, 19.8, 24.0, 27.5, 30.6]:
    ev(t, 'sob', dur=1.6, vol=0.45)
text(17.5, 23.5, 'OCCUPANT 01: FEMALE\nSTATUS: POST TOOTH EXTRACTION\nICE PACK: APPLIED', 'label', x=70, y=560)

# 3. Subject 01 close-up, calm
scene(33.5, 40.5, 'face', ferret='s01', mood='calm', cam='CAM 01  ZOOM x8',
      clock=[33.5, 23 * 3600 + 49 * 60 + 2, 1.0])
say('n04', 34.0)
text(34.2, 40.3, 'SUBJECT 01\nMALE / YELLOW\nTEMPERAMENT: UNPREDICTABLE', 'label', x=70, y=540)

# 4. Silence
scene(40.5, 44.2, 'room', cam='CAM 01  BEDROOM', clock=[40.5, 23 * 3600 + 51 * 60 + 40, 1.0],
      ferret=dict(id='s01', pose='sit', x=850, y=560), woman='still',
      view=dict(z=1.25, x=780, y=470), hud=dict(transfers=0, sleep='0h 00m'))
ev(40.5, 'silence', dur=3.7)

# 5. DOOK
scene(44.2, 46.6, 'face', ferret='s01', mood='active', cam='CAM 01  ZOOM x12',
      clock=[44.2, 23 * 3600 + 51 * 60 + 44, 1.0])
ev(44.2, 'dook_big', vol=1.0)
ev(44.2, 'sting', vol=0.9)
text(44.4, 46.6, 'SUBJECT 01 HAS BECOME ACTIVE.', 'alert')
ev(46.6, 'music', level=0.55)

# 6. Chaos
s01_a = chaos_track(46.6, 72.0, seed=11, start=(850, 560),
                    chair_hops=[50.4, 57.7, 58.9, 60.1, 61.3],
                    bag_visits=[(54.0, 1.1), (63.4, 4.2)],
                    objects=[(49.0, 'cup'), (53.0, 'books'), (69.2, 'lamp')])
ferret_tracks['s01_a'] = s01_a
scene(46.6, 56.0, 'room', cam='CAM 01  BEDROOM', clock=[46.6, 23 * 3600 + 51 * 60 + 47, 1.0],
      ferret=dict(id='s01', track='s01_a'), woman='cry_hard',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=0, sleep='0h 00m'))
say('n05', 47.2)
for t in [47.0, 50.0, 52.8]:
    ev(t, 'sob', dur=2.2, vol=0.6)

# 7. Armchair
scene(56.0, 63.2, 'room', cam='CAM 01  ZOOM x3  [ARMCHAIR]', clock=[56.0, 23 * 3600 + 58 * 60 + 3, 1.0],
      ferret=dict(id='s01', track='s01_a'), woman='cry_hard',
      view=dict(z=2.3, x=950, y=455, rot=-0.07), hud=None)
say('n06', 56.5)

# 8. Bag
scene(63.2, 68.0, 'room', cam='CAM 01  ZOOM x4  [BAG]', clock=[63.2, 23 * 3600 + 59 * 60 + 41, 1.0],
      ferret=dict(id='s01', track='s01_a'), woman='cry_hard',
      view=dict(z=3.4, x=740, y=575, rot=0.05), hud=None)
say('n07', 63.8)

# 9. Containment failed
scene(68.0, 72.0, 'room', cam='CAM 01  BEDROOM', clock=[68.0, 24 * 3600 + 0 * 60 + 19, 1.0],
      ferret=dict(id='s01', track='s01_a'), woman='cry_hard',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=0, sleep='0h 00m'))
text(69.4, 72.0, 'CONTAINMENT FAILED.', 'alert')
ev(69.4, 'sting', vol=0.8)
for t in [68.2, 70.6]:
    ev(t, 'sob', dur=2.0, vol=0.65)

# 10. Floor plan / protocol
plan_t0 = 72.0
scene(72.0, 92.0, 'plan')
ev(72.0, 'glitch', dur=0.3)
ev(72.2, 'sting', vol=0.9)
text(72.3, 77.5, 'TRANSFER PROTOCOL INITIATED.', 'alert')
say('n08', 73.4)
text(80.5, 91.8, 'DIRECT CONTACT FORBIDDEN.', 'alert_low')
ev(80.5, 'alarm', dur=1.6)
ev(72.0, 'music', level=0.35)

# 11. Transfer in the bedroom
s01_b = [[92.0, 1000, 600, 0, 0], [93.4, 1040, 610, 0, 0]]   # S01 waits by the chair
ferret_tracks['s01_b'] = s01_b
man_a = [
    [92.0, 955, 330, 'stand', 0],
    [93.2, 1010, 560, 'walk', 0],
    [93.6, 1030, 600, 'crouch', 0],
    [94.3, 1030, 600, 'crouch', 1],
    [95.3, 955, 340, 'walk', 1],
    [95.8, 955, 300, 'gone', 1],
]
man_tracks['man_a'] = man_a
man_b = [
    [97.4, 955, 300, 'gone', 2],
    [97.8, 955, 340, 'stand', 2],
    [98.9, 880, 590, 'walk', 2],
    [99.3, 880, 600, 'crouch', 2],
    [99.9, 880, 600, 'crouch', 0],
    [101.0, 955, 340, 'walk', 0],
    [101.5, 955, 300, 'gone', 0],
]
man_tracks['man_b'] = man_b
s02_drop = [[99.9, 880, 610, 0, 0], [104.0, 860, 600, 0, 0]]
ferret_tracks['s02_drop'] = s02_drop
scene(92.0, 97.4, 'room', cam='CAM 01  BEDROOM', clock=[92.0, 58 * 60 + 2, 1.0],
      ferret=dict(id='s01', track='s01_b', carried_by='man_a'), man='man_a',
      door=[[91.9, 1], [95.9, 1], [96.6, 0]], woman='cry',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=0, sleep='0h 00m'))
ev(92.3, 'steps', dur=1.2)
ev(95.0, 'steps', dur=0.9)
ev(96.5, 'door_close')
text(92.4, 96.5, 'STEP 2: EXTRACT SUBJECT 01', 'label', x=70, y=600)
scene(97.4, 104.0, 'room', cam='CAM 01  BEDROOM', clock=[97.4, 59 * 60 + 31, 1.0],
      ferret=dict(id='s02', track='s02_drop', carried_by='man_b', appear=99.9), man='man_b',
      door=[[97.2, 0], [97.6, 1], [101.6, 1], [102.2, 0]], woman='cry',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=1, sleep='0h 00m'))
ev(97.4, 'door_open')
ev(97.9, 'steps', dur=1.1)
ev(100.0, 'steps', dur=1.0)
ev(102.1, 'door_close')
say('n09', 98.0)
text(99.9, 103.8, 'SUBJECT 02\nMALE / SABLE\nTEMPERAMENT: ALSO UNPREDICTABLE', 'label', x=70, y=540)

# 12. False silence
scene(104.0, 109.0, 'room', cam='CAM 01  BEDROOM', clock=[104.0, 1 * 3600 + 0 * 60 + 12, 1.0],
      ferret=dict(id='s02', pose='sit', x=860, y=600), woman='still',
      view=dict(z=1.15, x=700, y=430), hud=dict(transfers=1, sleep='0h 00m'))
say('n10', 104.4)
ev(104.0, 'silence', dur=5.0)

# 13. Chaos 2
scene(109.0, 110.8, 'face', ferret='s02', mood='active', cam='CAM 01  ZOOM x12',
      clock=[109.0, 3600 + 17, 1.0])
ev(109.0, 'dook_big', vol=1.0)
ev(109.0, 'sting', vol=0.9)
ev(109.0, 'music', level=0.7)
s02_a = chaos_track(110.8, 117.0, seed=23, start=(860, 600), chair_hops=[113.2],
                    bag_visits=[(115.0, 1.0)], objects=[(111.6, 'bottle')])
ferret_tracks['s02_a'] = s02_a
scene(110.8, 117.0, 'room', cam='CAM 01  BEDROOM', clock=[110.8, 3600 + 19, 1.0],
      ferret=dict(id='s02', track='s02_a'), woman='cry_hard',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=1, sleep='0h 00m'))
say('n11', 111.0)
text(111.3, 116.6, 'SILENCE WAS TEMPORARY.', 'alert')
ev(111.3, 'sting', vol=0.7)
ev(112.0, 'sob', dur=2.5, vol=0.7)

# 14. Quiet... then the other room
scene(117.0, 124.0, 'room', cam='CAM 01  BEDROOM', clock=[117.0, 3600 + 31 * 60 + 5, 1.0],
      ferret=dict(id='s02', pose='curl', x=1000, y=430, elev=92), woman='still',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=1, sleep='0h 00m'))
say('n12', 117.4)
ev(117.0, 'silence', dur=7.0)
ev(123.4, 'thud', vol=0.5, far=True)

# 15. Hallway cam
scene(124.0, 134.0, 'hall', cam='CAM 02  HALLWAY', clock=[124.0, 3600 + 31 * 60 + 13, 1.0],
      nose=[130.6, 133.6])
ev(124.0, 'glitch', dur=0.2)
ev(124.3, 'scratch', dur=2.6, vol=0.7, far=True)
ev(125.0, 'sting', vol=0.6)
text(125.0, 130.0, 'UNIDENTIFIED ACTIVITY DETECTED\nIN ADJACENT ROOM.', 'alert')
ev(127.2, 'crash', vol=0.7, far=True)
ev(127.9, 'dook', n=8, vol=0.55, far=True)
ev(128.8, 'thud', vol=0.6, far=True)
ev(129.4, 'scratch', dur=3.5, vol=0.85, far=True)
ev(131.3, 'dook', n=5, vol=0.6, far=True)
ev(132.4, 'crash', vol=0.8, far=True)
ev(124.5, 'music', level=0.6)

# 16. Montage - the cycle
def exchange(t0, t1, out_id, in_id, clock, transfers, seed, woman='cry'):
    mid = (t0 + t1) / 2
    name = f'man_{seed}'
    man_tracks[name] = [
        [t0, 955, 340, 'stand', 0],
        [t0 + 0.6, 1000, 560, 'walk', 0],
        [t0 + 0.9, 1000, 580, 'crouch', 1],
        [mid, 955, 340, 'walk', 1],
        [mid + 0.2, 955, 300, 'gone', 1],
        [mid + 0.5, 955, 300, 'gone', 2],
        [mid + 0.7, 955, 340, 'stand', 2],
        [t1 - 0.5, 900, 580, 'crouch', 2],
        [t1, 900, 580, 'crouch', 0],
    ]
    ferret_tracks[f'out_{seed}'] = [[t0, 1000, 590, 0, 0], [t0 + 0.9, 1000, 590, 0, 0]]
    scene(t0, t1, 'room', cam='CAM 01  BEDROOM', clock=[t0, clock, 3.0],
          ferret=dict(id=out_id, track=f'out_{seed}', carried_by=name, id2=in_id),
          man=name, door=[[t0 - 0.1, 1], [t1, 1]], woman=woman,
          view=dict(z=1.0, x=640, y=360), hud=dict(transfers=transfers, sleep='0h 00m'))
    ev(t0 + 0.1, 'steps', dur=0.8)
    ev(mid - 0.6, 'steps', dur=0.6)
    ev(mid + 0.7, 'steps', dur=0.9)
    ev(mid + 0.1, 'door_slam')


exchange(134.0, 137.6, 's02', 's01', 1 * 3600 + 58 * 60 + 4, 2, 31)
say('n13', 134.4)
ev(134.0, 'music', level=0.75)
scene(137.6, 141.2, 'hall', cam='CAM 02  HALLWAY', clock=[137.6, 2 * 3600 + 12 * 60 + 40, 1.0],
      rattle=True)
ev(137.7, 'scratch', dur=3.2, vol=0.9, far=True)
ev(138.6, 'dook', n=6, vol=0.6, far=True)
ev(139.8, 'crash', vol=0.75, far=True)

s01_c = chaos_track(141.2, 149.2, seed=41, chair_hops=[143.0, 146.4], bag_visits=[(144.4, 1.0)],
                    objects=[(147.6, 'frame')])
ferret_tracks['s01_c'] = s01_c
man_tracks['man_sit'] = [[141.2, 300, 650, 'sit', 0], [149.2, 300, 650, 'sit', 0]]
scene(141.2, 149.2, 'room', cam='CAM 01  BEDROOM', clock=[141.2, 3 * 3600 + 11 * 60 + 9, 1.0],
      ferret=dict(id='s01', track='s01_c'), man='man_sit', woman='cry_hard',
      view=dict(z=1.0, x=640, y=360), hud=dict(transfers=4, sleep='0h 00m'))
say('n14', 141.7)
text(141.6, 149.0, 'OPERATOR STATUS: CRITICAL', 'label_red', x=70, y=620)
ev(142.0, 'sob', dur=2.5, vol=0.6)
ev(145.4, 'sob', dur=2.5, vol=0.6)

scene(149.2, 156.2, 'face', ferret='s03', mood='calm', cam='CAM 03  LIVING ROOM',
      clock=[149.2, 3 * 3600 + 30 * 60 + 51, 1.0], green=True)
say('n15', 149.6)
text(150.0, 156.0, 'SUBJECT 03\nFEMALE\nSTATUS: OBSERVING', 'label', x=70, y=540)

exchange(156.2, 160.2, 's01', 's02', 3 * 3600 + 46 * 60 + 2, 5, 51, woman='cry_hard')
text(157.0, 160.2, 'THERE IS NO SAFE ROOM.', 'alert')
ev(157.0, 'sting', vol=0.9)

scene(160.2, 164.4, 'hall', cam='CAM 02  HALLWAY', clock=[160.2, 4 * 3600 + 20 * 60 + 33, 1.0],
      rattle=True)
say('n16', 160.6)
ev(160.4, 'crash', vol=0.9, far=True)
ev(161.4, 'scratch', dur=2.6, vol=1.0, far=True)
ev(162.6, 'dook', n=9, vol=0.7, far=True)

# rapid cuts
cut_t = 164.4
cuts = [
    ('face', dict(ferret='s01', mood='active', cam='CAM 01  ZOOM x12'), 4 * 3600 + 41 * 60 + 2),
    ('room', dict(view=dict(z=3.4, x=740, y=575, rot=0.08), cam='CAM 01  [BAG]', ferret=dict(id='s02', track='bagloop')), 4 * 3600 + 52 * 60 + 17),
    ('hall', dict(cam='CAM 02  HALLWAY', rattle=True), 5 * 3600 + 2 * 60 + 40),
    ('face', dict(ferret='s02', mood='active', cam='CAM 01  ZOOM x12'), 5 * 3600 + 9 * 60 + 11),
    ('room', dict(view=dict(z=2.3, x=950, y=455, rot=-0.1), cam='CAM 01  [ARMCHAIR]', ferret=dict(id='s01', track='hoploop')), 5 * 3600 + 19 * 60 + 5),
    ('face', dict(ferret='s01', mood='active', cam='CAM 01  ZOOM x12'), 5 * 3600 + 27 * 60 + 48),
    ('hall', dict(cam='CAM 02  HALLWAY', rattle=True), 5 * 3600 + 33 * 60 + 9),
    ('face', dict(ferret='s02', mood='active', cam='CAM 01  ZOOM x16'), 5 * 3600 + 41 * 60 + 30),
]
ferret_tracks['bagloop'] = [[164.0, BAG['x'], BAG['y'], 0, 1], [172.0, BAG['x'], BAG['y'], 0, 1]]
hl = []
tt = 165.0
while tt < 171:
    hl += [[tt, CHAIR['x'] - 20, CHAIR['y'] + 6, 0, 0], [tt + 0.4, CHAIR['x'], CHAIR['y'] - 6, CHAIR['seat'], 0],
           [tt + 0.6, CHAIR['x'] + 10, CHAIR['y'] - 4, CHAIR['seat'], 0], [tt + 1.0, CHAIR['x'] - 30, CHAIR['y'] + 30, 0, 0]]
    tt += 1.0
ferret_tracks['hoploop'] = hl
lens = [0.95, 0.85, 0.8, 0.75, 0.8, 0.6, 0.55, 0.9]
for (kind, p, clock), L in zip(cuts, lens):
    p = dict(p)
    p['clock'] = [cut_t, clock, 1.0]
    if kind == 'room':
        p['woman'] = 'cry_hard'
        p['hud'] = None
    scene(round(cut_t, 3), round(cut_t + L, 3), kind, **p)
    ev(cut_t, 'glitch', dur=0.12)
    if kind == 'face':
        ev(cut_t, 'dook_big', vol=0.8)
    elif kind == 'hall':
        ev(cut_t, 'crash', vol=0.8, far=True)
    elif 'BAG' in p['cam']:
        ev(cut_t, 'rustle', dur=L, vol=0.9)
    else:
        ev(cut_t + 0.35, 'thud', vol=0.8)
    cut_t += L
text(166.2, cut_t, 'THE CYCLE CONTINUES.', 'alert')
ev(166.2, 'sting', vol=1.0)
cycle_end = round(cut_t, 3)
ev(cycle_end, 'cut_silence')

# 17. Sunrise
sun0 = cycle_end + 1.4
scene(cycle_end, sun0, 'black')
man_tracks['man_dawn'] = [[sun0, 420, 560, 'sit_bed', 0], [sun0 + 30, 420, 560, 'sit_bed', 0]]
scene(sun0, sun0 + 13.0, 'room', cam='CAM 01  BEDROOM', clock=[sun0, 6 * 3600 + 12 * 60 + 9, 1.0],
      ferret=dict(id='s01', pose='curl', x=1000, y=430, elev=92), man='man_dawn', woman='sit',
      view=dict(z=1.0, x=640, y=360), sunrise=[sun0, sun0 + 8.0],
      hud=dict(transfers=11, sleep='0h 00m'))
say('n17', sun0 + 0.8)
ev(sun0, 'dawn_music')
s18 = sun0 + 13.0
scene(s18, s18 + 6.0, 'room', cam='CAM 01  ZOOM x3', clock=[s18, 6 * 3600 + 25 * 60 + 40, 1.0],
      ferret=dict(id='s01', pose='curl', x=1000, y=430, elev=92), man='man_dawn', woman='sit',
      view=dict(z=1.75, x=370, y=400), sunrise=[0, 1], hud=None)
say('n18', s18 + 1.4)
s19 = s18 + 6.0
scene(s19, s19 + 6.5, 'split', clock=[s19, 6 * 3600 + 31 * 60 + 2, 1.0], sunrise=[0, 1])
text(s19 + 0.6, s19 + 6.3, 'ALL SUBJECTS: ASLEEP', 'label', x=70, y=640)

# 18. End
end0 = s19 + 6.5
scene(end0, end0 + 11.0, 'black')
ev(end0, 'cut_silence')
text(end0 + 1.2, end0 + 10.6, 'THEY SLEPT.', 'card_big', y=330)
text(end0 + 3.0, end0 + 10.6, 'WE DID NOT.', 'card_big', y=410)
ev(end0 + 1.2, 'boom', vol=0.8)
ev(end0 + 3.0, 'boom', vol=1.0)
text(end0 + 6.5, end0 + 10.6, 'BASED ON TRUE EVENTS.', 'card_small', y=560)
ev(end0 + 8.6, 'dook', n=3, vol=0.25, far=True)
TOTAL = round(end0 + 11.0, 3)

# music intensity keyframes (0..1)
music = [[0, 0.15], [15.5, 0.2], [40.4, 0.25], [40.5, 0.0], [44.2, 0.0], [46.6, 0.55], [72, 0.4],
         [92, 0.35], [104, 0.3], [104.01, 0.0], [109, 0.0], [109.01, 0.7], [117, 0.25], [117.01, 0.0],
         [124, 0.0], [124.3, 0.55], [134, 0.65], [149, 0.7], [156, 0.85], [cycle_end - 0.01, 1.0],
         [cycle_end, 0.0], [TOTAL, 0.0]]

ferret_tracks = {k: [[round(a, 3), round(b, 1), round(c, 1), d, e] for a, b, c, d, e in v]
                 for k, v in ferret_tracks.items()}
events.sort(key=lambda e: e['t'])
out = dict(fps=FPS, w=W, h=H, total=TOTAL, scenes=scenes, texts=texts, events=events, vo=vo,
           ferret_tracks=ferret_tracks, man_tracks=man_tracks, music=music)
json.dump(out, open('build/timeline.json', 'w'), indent=1)
print('total', TOTAL, 'scenes', len(scenes), 'events', len(events))
# sanity: VO overlap
for a, b in zip(vo, vo[1:]):
    if a['t'] + a['len'] > b['t'] - 0.2:
        print('VO overlap', a['key'], b['key'], round(a['t'] + a['len'] - b['t'], 2))
