"""Works out how lamps of a given colour temperature and CRI change the look of surfaces.

For every colour temperature a cheap phosphor LED (blue chip plus one yellow phosphor and a weak red one) is matched to
the exact white of a black body, or daylight from 5000 K. Blending the two fills the gaps in the LED spectrum, which
raises its CRI without moving its white. The CIE Ra and R9 of each blend are computed from the test colour samples.

Surfaces are only known as sRGB, so each one is split into three smooth reflectance curves (one per primary, adding up
to a perfect white). Lighting those curves with each spectrum gives a 3x3 matrix that the viewer applies to surfaces.

Needs: pip install colour-science numpy scipy.   Usage: python3 spectra.py   (writes ../walkthrough/lamps.js)
"""
import json, warnings, os
import numpy as np, colour
from scipy.optimize import lsq_linear, brentq
warnings.filterwarnings('ignore')
SH = colour.SpectralShape(380, 780, 5); W = np.arange(380, 781, 5.0); HERE = os.path.dirname(os.path.abspath(__file__))
CMF = colour.MSDS_CMFS['CIE 1931 2 Degree Standard Observer'].copy().align(SH).values
D65 = colour.SDS_ILLUMINANTS['D65'].copy().align(SH).values
XYZ2RGB = colour.RGB_COLOURSPACES['sRGB'].matrix_XYZ_to_RGB
rgb = lambda s: XYZ2RGB @ (s @ CMF)

# three reflectance curves, as smooth as possible, that give the sRGB primaries under D65 and add up to 1
n = len(W); k = 1 / (D65 @ CMF[:, 1]); rows, rhs = [], []
for i in range(3):
    for c in range(3):
        r = np.zeros(3 * n); r[i * n:(i + 1) * n] = k * D65 * (CMF @ XYZ2RGB[c]); rows.append(r * 400); rhs.append(400.0 * (i == c))
    for j in range(n - 1): r = np.zeros(3 * n); r[i * n + j], r[i * n + j + 1] = -1, 1; rows.append(r); rhs.append(0)
for j in range(n): r = np.zeros(3 * n); r[[j, n + j, 2 * n + j]] = 60; rows.append(r); rhs.append(60)
R = lsq_linear(np.array(rows), np.array(rhs), bounds=(0, 1)).x.reshape(3, n)

def ideal(K): # the light that CRI compares with
    if K < 5000: return colour.sd_blackbody(K, SH).values
    return colour.sd_CIE_illuminant_D_series(colour.temperature.CCT_to_xy_CIE_D(K * 1.4388 / 1.4380)).align(SH).values
g = lambda m, fwhm: np.exp(-4 * np.log(2) * ((W - m) / fwhm) ** 2)
def cheap(K): # blue chip, yellow phosphor, a little red: weights solved so that the white matches exactly
    t = ideal(K) @ CMF; t = t / t[1]; warm = np.clip((5000 - K) / 2800, 0, 1)
    parts = np.array([g(452, 21), g(560 + 8 * warm, 100 - 3 * warm), g(614, 74 - 8 * warm)]); w = np.linalg.solve((parts @ CMF).T, t); return w, w @ parts
def cri(s): q = colour.quality.colour_rendering_index(colour.SpectralDistribution(s, W), additional_data=True); return q.Q_a, q.Q_as[9].Q_a
norm = lambda s: s / (s @ CMF[:, 1])

KS, CS = [2200, 2700, 3000, 3500, 4000, 5000, 6500], [70, 80, 90, 95, 98]; out = {'k': KS, 'cri': CS, 'white': [], 'm': [], 'r9': []}
for K in KS:
    I = norm(ideal(K)); w, c = cheap(K); c = norm(c); lo = cri(c); BI = np.array([rgb(I * r) for r in R]).T; ref = BI / BI.sum(1, keepdims=True); white = rgb(I); out['white'].append([round(float(v), 4) for v in white / white.max()])
    ms, rs = [], []
    for C in CS:
        a = 0.0 if lo[0] >= C else brentq(lambda a: cri((1 - a) * c + a * I)[0] - C, 0, 1); s = (1 - a) * c + a * I; ra, r9 = cri(s); B = np.array([rgb(s * r) for r in R]).T; M = (B / B.sum(1, keepdims=True)) @ np.linalg.inv(ref); ms.append([round(float(v), 4) for v in M.ravel()]); rs.append(round(float(r9)))
        if C in (70, 80, 95): print(K, 'target', C, 'Ra %.1f R9 %d blend %.2f' % (ra, r9, a), 'red ->', np.round(M @ [.35, .05, .03], 3))
    out['m'].append(ms); out['r9'].append(rs); print('   weights', np.round(w, 2), 'cheap Ra %.1f' % lo[0], 'white', out['white'][-1])
if __name__ == '__main__':
    open(os.path.join(HERE, '../walkthrough/lamps.js'), 'w').write('// lamps.js: written by lighting/spectra.py. Black body whites, and what a lamp of each CRI does to surface colours.\nexport const LAMPS = ' + json.dumps(out) + ';\n')
    print(os.path.getsize(os.path.join(HERE, '../walkthrough/lamps.js')), 'bytes')
