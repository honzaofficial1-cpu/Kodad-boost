"""Sound design + mix for THE FERRET INCIDENT. Everything is synthesized here
except the narration (build/vo/*.wav). Writes build/mix.wav (48 kHz stereo)."""
import json, wave
import numpy as np
from scipy import signal

SR = 48000
TL = json.load(open('build/timeline.json'))
N = int(TL['total'] * SR) + SR
rng = np.random.default_rng(7)

dry = np.zeros((N, 2)); far = np.zeros((N, 2)); verb_send = np.zeros((N, 2))
music = np.zeros((N, 2)); vo = np.zeros((N, 2)); room = np.zeros((N, 2))


def T(sec): return np.arange(int(sec * SR)) / SR
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)
def env(n, a, d, sus=0.0):
    e = np.ones(n)
    na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    k = np.arange(n - na) / SR
    e[na:] = np.exp(-k / max(d, 1e-4)) * (1 - sus) + sus
    return e


def place(buf, t, x, gain=1.0, pan=0.0, send=0.0):
    i = int(t * SR)
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        x = np.stack([x * l, x * r], 1) * 1.414
    j = min(N, i + len(x))
    if j <= i or i < 0: return
    buf[i:j] += x[:j - i] * gain
    if send: verb_send[i:j] += x[:j - i] * gain * send


# ------------------------------------------------------------------ sounds
def dook_one(pitch=1.0):
    n = int(0.07 * SR); t = np.arange(n) / SR
    f0 = (620 + rng.uniform(-60, 60)) * pitch
    f = f0 * (1.25 - 0.45 * np.minimum(1, t / 0.05))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    nz = bp(rng.standard_normal(n), 900 * pitch, min(5000 * pitch, 20000))
    x = (tone * 0.8 + nz * 0.6) * env(n, 0.004, 0.018)
    return bp(x, 300 * pitch, min(4200 * pitch, 20000))


def dooks(n, rate=10, pitch=1.0):
    out = np.zeros(int((n / rate + 0.2) * SR))
    for k in range(n):
        s = dook_one(pitch * rng.uniform(0.95, 1.08))
        i = int((k / rate + rng.uniform(0, 0.015)) * SR)
        out[i:i + len(s)] += s * rng.uniform(0.6, 1.0)
    return out


def dook_big():
    base = dooks(7, rate=9)
    # slow + pitch down by resampling, saturate
    slow = signal.resample(base, int(len(base) * 1.7))
    x = np.tanh(slow * 4) * 0.6
    sub = np.sin(2 * np.pi * np.cumsum(np.linspace(70, 35, int(0.9 * SR))) / SR) * env(int(0.9 * SR), 0.005, 0.35)
    out = np.zeros(max(len(x), len(sub)))
    out[:len(x)] += x; out[:len(sub)] += sub * 0.8
    return out


def thud(v=1.0):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 75 * np.exp(-t * 6) + 38
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.09)
    s += lp(rng.standard_normal(n), 900) * env(n, 0.001, 0.03) * 0.5
    return s * v


def crash(obj=None):
    n = int(1.2 * SR); t = np.arange(n) / SR
    x = thud(0.9); out = np.zeros(n); out[:len(x)] += x
    out += hp(rng.standard_normal(n), 1500) * env(n, 0.001, 0.06) * 0.6
    if obj in ('cup', 'bottle', 'frame'):
        for fr in [2310, 3577, 5121, 6850]:
            out += np.sin(2 * np.pi * fr * rng.uniform(0.97, 1.03) * t) * env(n, 0.001, rng.uniform(0.08, 0.25)) * 0.12
    for k in range(rng.integers(2, 5)):  # bounces / rattles
        d = rng.uniform(0.08, 0.45); i = int(d * SR)
        c = hp(rng.standard_normal(int(0.04 * SR)), 800) * env(int(0.04 * SR), 0.001, 0.01) * rng.uniform(0.2, 0.5)
        out[i:i + len(c)] += c
    return out


def rustle(dur):
    n = int(dur * SR)
    out = np.zeros(n)
    dens = 0.5 + 0.5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * rng.uniform(1.5, 3)))
    k = 0
    while k < n:
        L = int(rng.uniform(0.002, 0.012) * SR)
        c = rng.standard_normal(L) * env(L, 0.0005, rng.uniform(0.001, 0.004))
        out[k:k + L] += c[:n - k] * rng.uniform(0.2, 1.0) * dens[k]
        k += int(rng.exponential(0.006) * SR) + 1
    out = hp(out, 1800) + bp(out, 400, 1500) * 0.4
    fade = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.03 * SR))
    return out * fade * 0.8


def scratch(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n), 1200, 6000)
    rate = 7 + 3 * np.sin(t * 1.3)
    am = np.maximum(0, np.sin(2 * np.pi * np.cumsum(rate) / SR)) ** 3
    grain = np.abs(bp(rng.standard_normal(n), 20, 80)) * 3
    fade = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.05 * SR))
    knock = np.zeros(n)
    for k in range(int(dur * 3)):
        i = int(rng.uniform(0, max(0.01, dur - 0.2)) * SR); x = thud(0.25); knock[i:i + len(x)] += x[:n - i]
    return (nz * am * (0.6 + grain) + knock) * fade


def sob(dur):
    """Muffled crying: voiced sob fragments with gasps."""
    n = int(dur * SR) + SR; out = np.zeros(n)
    t0 = 0.0
    while t0 < dur:
        seg = rng.uniform(0.14, 0.32); m = int(seg * SR); tt = np.arange(m) / SR
        f0 = rng.uniform(290, 380) * (1 + 0.1 * np.sin(2 * np.pi * 6 * tt)) * np.linspace(1.08, 0.9, m)
        f0 *= 1 + 0.03 * rng.standard_normal(m).cumsum() / np.sqrt(np.arange(1, m + 1))
        saw = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR)
        v = bp(saw, 550, 950) * 1.0 + bp(saw, 1050, 1400) * 0.6 + bp(saw, 2400, 2900) * 0.25
        v += bp(rng.standard_normal(m), 600, 3000) * 0.25
        e = np.sin(np.pi * tt / seg) ** 0.6
        i = int(t0 * SR); out[i:i + m] += v * e
        t0 += seg + rng.uniform(0.05, 0.12)
        if rng.random() < 0.35:  # gasp in
            g = rng.uniform(0.25, 0.4); gm = int(g * SR)
            gs = bp(rng.standard_normal(gm), 1000, 4500) * np.sin(np.pi * np.arange(gm) / gm) ** 2 * 0.35
            i = int(t0 * SR); out[i:i + gm] += gs
            t0 += g + 0.05
    return lp(out, 2600) * 0.9


def steps(dur):
    out = np.zeros(int((dur + 0.4) * SR))
    k = 0.0
    while k < dur:
        x = thud(0.35) + np.pad(hp(rng.standard_normal(int(0.03 * SR)), 2000) * 0.05, (0, int(0.32 * SR)))[:int(0.35 * SR)]
        i = int(k * SR); out[i:i + len(x)] += x
        k += rng.uniform(0.38, 0.48)
    return out


def creak(dur=0.8):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 180 + 120 * np.sin(np.pi * t / dur) + 15 * rng.standard_normal(n).cumsum() / 400
    pulses = (np.sin(2 * np.pi * np.cumsum(f) / SR) > 0.97).astype(float)
    x = bp(pulses, 300, 2500) * np.sin(np.pi * t / dur)
    return x * 1.5


def door_close(v=1.0):
    x = thud(1.0 * v); click = hp(rng.standard_normal(int(0.02 * SR)), 2500) * 0.4
    out = np.zeros(int(0.5 * SR)); out[:len(x)] += x; out[int(0.03 * SR):int(0.03 * SR) + len(click)] += click
    return out


def sting(v=1.0):
    n = int(3.0 * SR); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t * 1.5) + 28) / SR) * env(n, 0.003, 0.7)
    metal = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * env(n, 0.002, rng.uniform(0.5, 1.4)) * a
                for f, a in [(311, .25), (466, .2), (698, .15), (1047, .1), (1479, .08), (2217, .05)])
    hit = lp(rng.standard_normal(n), 3000) * env(n, 0.001, 0.08)
    x = sub * 1.0 + metal * 0.5 + hit * 0.6
    # reverse whoosh lead-in (placed before)
    return np.tanh(x * 1.3) * v


def whoosh(dur=0.6):
    n = int(dur * SR)
    x = bp(rng.standard_normal(n), 300, 5000) * np.linspace(0, 1, n) ** 3
    return x * 0.5


def glitch(dur):
    n = int(dur * SR); out = np.zeros(n); k = 0
    while k < n:
        L = int(rng.uniform(0.01, 0.05) * SR); f = rng.uniform(80, 2400)
        sq = np.sign(np.sin(2 * np.pi * f * np.arange(L) / SR))
        if rng.random() < 0.5: sq = np.round(rng.standard_normal(L) * 3) / 3
        out[k:k + L] += sq[:n - k] * rng.uniform(0.1, 0.35)
        k += L
    return out


def alarm(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    f = np.where((t * 4).astype(int) % 2 == 0, 880, 660)
    return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.12 * np.minimum(1, (dur - t) * 10)


def boom(v=1.0):
    n = int(4 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(48 * np.exp(-t * 0.8) + 24) / SR) * env(n, 0.002, 1.2)
    x += lp(rng.standard_normal(n), 400) * env(n, 0.001, 0.3) * 0.6
    return np.tanh(x * 1.5) * v


# ------------------------------------------------------------------ events
for e in TL['events']:
    k, t = e['kind'], e['t']
    v = e.get('vol', 1.0)
    isfar = e.get('far', False)
    tgt = far if isfar else dry
    pan = rng.uniform(-0.5, 0.5)
    if k == 'dook': place(tgt, t, dooks(e.get('n', 4), rate=rng.uniform(8, 12)), v * 0.6, pan, 0.25)
    elif k == 'dook_big': place(dry, t, dook_big(), v * 0.9, 0, 0.6)
    elif k == 'thud': place(tgt, t, thud(), v * 0.6, pan, 0.2)
    elif k == 'scuff': place(dry, t, hp(rng.standard_normal(int(0.06 * SR)), 2000) * env(int(0.06 * SR), 0.003, 0.02), v * 0.4, pan, 0.1)
    elif k == 'crash': place(tgt, t, crash(e.get('obj')), v * 0.6, pan, 0.35)
    elif k == 'rustle': place(dry, t, rustle(e['dur']), v * 0.55, 0.2, 0.15)
    elif k == 'scratch': place(tgt, t, scratch(e['dur']), v * 0.55, pan, 0.3)
    elif k == 'sob': place(dry, t, sob(e['dur']), v * 0.32, -0.45, 0.35)
    elif k == 'steps': place(dry, t, steps(e['dur']), 0.5, 0.3, 0.15)
    elif k == 'door_open': place(dry, t, creak(0.9), 0.35, 0.4, 0.4)
    elif k == 'door_close': place(dry, t, door_close(0.8), 0.7, 0.4, 0.35)
    elif k == 'door_slam': place(dry, t, door_close(1.3), 0.9, 0.4, 0.5)
    elif k == 'sting':
        w = whoosh(0.5); place(dry, t - 0.5, w, v * 0.6, 0, 0.3)
        place(dry, t, sting(), v * 0.75, 0, 0.5)
    elif k == 'glitch': place(dry, t, glitch(e['dur']), 0.35, 0, 0)
    elif k == 'alarm': place(dry, t, alarm(e['dur']), 0.5, 0, 0.2)
    elif k == 'boom': place(dry, t, boom(), v * 0.8, 0, 0.6)

# crying bed: continuous faint whimpers under every bedroom scene where she cries
for sc in TL['scenes']:
    if sc['kind'] == 'room' and sc.get('woman') in ('cry', 'cry_hard'):
        t = sc['t0']
        while t < sc['t1'] - 0.8:
            d = rng.uniform(0.8, 1.6)
            place(dry, t, sob(d), 0.13 if sc['woman'] == 'cry' else 0.2, -0.5, 0.4)
            t += d + rng.uniform(0.6, 1.8)

# ------------------------------------------------------------------ room tone
tt = np.arange(N) / SR
pink = signal.lfilter([0.049922035, -0.095993537, 0.050612699, -0.004408786], [1, -2.494956002, 2.017265875, -0.522189400], rng.standard_normal(N))
hum = 0.15 * np.sin(2 * np.pi * 50 * tt) + 0.05 * np.sin(2 * np.pi * 150 * tt)
rt_gain = np.zeros(N)
for sc in TL['scenes']:
    i0, i1 = int(sc['t0'] * SR), int(sc['t1'] * SR)
    g = {'room': 0.6, 'face': 0.7, 'hall': 0.9, 'split': 0.4, 'plan': 0.35}.get(sc['kind'], 0.0)
    rt_gain[i0:i1] = g
rt_gain = signal.sosfiltfilt(signal.butter(1, 30, fs=SR, output='sos'), rt_gain)
room[:, 0] = (pink * 0.5 + hum * 0.02) * rt_gain * 0.25
room[:, 1] = (np.roll(pink, 999) * 0.5 + hum * 0.02) * rt_gain * 0.25

# ------------------------------------------------------------------ music
mk = np.array(TL['music'])
lvl = np.interp(tt, mk[:, 0], mk[:, 1])
lvl = signal.sosfiltfilt(signal.butter(1, 8, fs=SR, output='sos'), lvl)


def saw_voice(f, detune=0.003):
    a = signal.sawtooth(2 * np.pi * f * (1 + detune) * tt + rng.uniform(0, 6))
    b = signal.sawtooth(2 * np.pi * f * (1 - detune) * tt + rng.uniform(0, 6))
    return a, b


A = 55.0
dl, dr = saw_voice(A); fl, fr = saw_voice(A * 1.5, 0.004)
tl_, tr_ = saw_voice(A * np.sqrt(2) * 2, 0.006)   # tritone, higher
drone_l = lp(dl + 0.6 * fl, 380) ; drone_r = lp(dr + 0.6 * fr, 380)
tri_l = lp(tl_, 900); tri_r = lp(tr_, 900)
# screech cluster (slowly beating sines)
cl = sum(np.sin(2 * np.pi * f * tt + p) for f, p in [(1244, 0), (1251, 1), (1318.5, 2), (1397, 3)]) / 4
cl_am = 0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * tt)
# heartbeat
hb = np.zeros(N)
beat_t = 0.0
while beat_t < TL['total']:
    x = thud(1.0)
    for off, a in [(0, 1.0), (0.18, 0.7)]:
        i = int((beat_t + off) * SR); j = min(N, i + len(x)); hb[i:j] += x[:j - i] * a
    l_here = np.interp(beat_t, mk[:, 0], mk[:, 1])
    beat_t += 1.0 - 0.45 * l_here
hb = lp(hb, 160)
swell = 0.6 + 0.4 * np.sin(2 * np.pi * tt / 11.0)
m_l = drone_l * 0.35 * swell + tri_l * 0.18 * np.clip((lvl - 0.3) / 0.5, 0, 1) + cl * 0.06 * np.clip((lvl - 0.55) / 0.4, 0, 1) * cl_am
m_r = drone_r * 0.35 * swell + tri_r * 0.18 * np.clip((lvl - 0.3) / 0.5, 0, 1) + cl * 0.06 * np.clip((lvl - 0.55) / 0.4, 0, 1) * (1 - cl_am)
hbg = np.clip((lvl - 0.45) / 0.4, 0, 1) * 0.5
music[:, 0] = m_l * lvl + hb * hbg
music[:, 1] = m_r * lvl + hb * hbg

# dawn: fragile pad + music box
dawn = [e for e in TL['events'] if e['kind'] == 'dawn_music'][0]['t']
dawn_end = [e for e in TL['events'] if e['kind'] == 'cut_silence'][-1]['t']
i0, i1 = int(dawn * SR), int(dawn_end * SR)
dt = tt[i0:i1] - dawn
padf = [220.0, 277.18, 329.63, 415.3]  # A maj7-ish, a little unresolved
pad = sum(lp(signal.sawtooth(2 * np.pi * f * dt * (1 + 0.002 * k)), 1200) for k, f in enumerate(padf)) / 4
pad_env = np.minimum(1, dt / 4) * np.minimum(1, (dawn_end - dawn - dt) / 1.5)
box = np.zeros(i1 - i0)
melody = [(0.8, 880), (1.6, 659.25), (2.4, 739.99), (3.6, 554.37), (5.2, 880), (6.0, 659.25), (6.8, 739.99), (8.4, 493.88),
          (10.0, 880), (10.8, 830.6), (11.6, 659.25), (13.4, 554.37), (15.0, 659.25), (16.6, 440), (19.0, 554.37), (21.0, 440), (23, 329.63)]
for (mt, f) in melody:
    n = int(2.5 * SR); t = np.arange(n) / SR
    note = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * env(n, 0.002, 0.7)
    i = int(mt * SR)
    if i < len(box): box[i:i + n] += note[:len(box) - i]
music[i0:i1, 0] += pad * pad_env * 0.07 + box * 0.06
music[i0:i1, 1] += pad * pad_env * 0.07 + np.roll(box, 600) * 0.06

# hard cuts to silence
for e in TL['events']:
    if e['kind'] == 'cut_silence':
        i = int(e['t'] * SR)
        nxt = int((e['t'] + (1.3 if e['t'] < dawn else 1.0)) * SR)
        for b in (dry, far, verb_send):
            fade = np.ones(N); fade[i:i + 400] = np.linspace(1, 0, 400); fade[i + 400:nxt] = 0
            b *= fade[:, None]
        if e['t'] < dawn:
            music[i:i0] *= 0

# ------------------------------------------------------------------ narration
for v in TL['vo']:
    with wave.open(f"build/vo/{v['key']}.wav") as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    # play slower (pitch down 7%) then resample to 48k
    x = signal.resample_poly(x, int(SR / 0.93 / 100), sr // 100 * 1)
    x = x * 0.93 / max(1e-6, np.max(np.abs(x)))
    x = x + lp(x, 220) * 0.6           # chest
    x = hp(x, 70)
    x = np.tanh(x * 1.6) / 1.6         # gentle compression
    place(vo, v['t'], x, 0.55, 0, 0.12)

# ------------------------------------------------------------------ reverb & mix
def ir(sec, decay):
    n = int(sec * SR); t = np.arange(n) / SR
    l = rng.standard_normal(n) * np.exp(-t / decay); r = rng.standard_normal(n) * np.exp(-t / decay)
    l, r = lp(l, 5000), lp(r, 5000)
    return l / np.sqrt(np.sum(l ** 2)), r / np.sqrt(np.sum(r ** 2))

irl, irr = ir(2.2, 0.45)
farl, farr = ir(1.2, 0.25)
wet = np.stack([signal.fftconvolve(verb_send[:, 0], irl)[:N], signal.fftconvolve(verb_send[:, 1], irr)[:N]], 1) * 0.5
far_f = np.stack([lp(far[:, 0], 1600), lp(far[:, 1], 1600)], 1)
far_mix = far_f * 0.55 + np.stack([signal.fftconvolve(far_f[:, 0], farl)[:N], signal.fftconvolve(far_f[:, 1], farr)[:N]], 1) * 0.6

vo_env = np.abs(vo[:, 0]) + np.abs(vo[:, 1])
vo_env = signal.sosfiltfilt(signal.butter(1, 3, fs=SR, output='sos'), vo_env)
duck = 1 - np.clip(vo_env * 6, 0, 0.45)
mix = dry * 0.5 * (0.7 + 0.3 * duck[:, None]) + far_mix * 2.2 + wet + music * 0.55 * duck[:, None] + room + vo
mix = hp(mix.T, 25).T
act = vo_env > 0.02
vo_rms = np.sqrt(np.mean(vo[act] ** 2))
peak = np.max(np.abs(mix))
mix = mix * (10 ** (-18.5 / 20) / vo_rms)        # narration sits at about -18.5 dBFS
# peak limiter: 5 ms window, 120 ms release, ceiling -1 dBFS
thr = 10 ** (-1.5 / 20)
a = np.max(np.abs(mix), 1)
from scipy.ndimage import maximum_filter1d
a = maximum_filter1d(a, int(0.005 * SR))
gain = np.minimum(1, thr / np.maximum(a, 1e-9))
rel = np.exp(-1 / (0.12 * SR))
gs = signal.lfilter([1 - rel], [1, -rel], gain[::-1])[::-1]   # anticipates peaks (look-ahead)
gs = np.minimum(gain, np.minimum(1, gs + 0 * gain))
gs = signal.lfilter([1 - rel], [1, -rel], gs)
gs = np.minimum(gs, gain)
mix = mix * gs[:, None]
mix = np.clip(mix, -0.95, 0.95)
mix = mix[:int(TL['total'] * SR)]
pcm = (mix * 32767).astype(np.int16)
with wave.open('build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
rms = np.sqrt(np.mean(mix ** 2))
print('wrote build/mix.wav', len(mix) / SR, 's  rms dBFS', round(20 * np.log10(rms), 1))

if __name__ == '__main__':
    def db(x): return round(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9), 1)
    def pk(x): return round(20 * np.log10(np.max(np.abs(x)) + 1e-9), 1)
    act = vo_env > 0.02
    print('pre-norm peak', round(peak, 2))
    for name, b in [('vo', vo), ('dry', dry), ('far', far_mix), ('music', music * 0.55), ('room', room), ('wet', wet)]:
        print(f'{name:6s} rms(all) {db(b)}  rms(vo active) {db(b[act])}  peak {pk(b)}  peak-pos {np.argmax(np.abs(b[:,0]))/SR:.1f}s')
