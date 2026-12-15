"""Cut the robot off its magenta background: soft alpha, un-mixed edges, no pink fringe."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]
a = np.asarray(Image.open(src).convert('RGB')).astype(float) / 255
bg = np.median(np.concatenate([a[:40, :300].reshape(-1, 3), a[:40, -300:].reshape(-1, 3)]), 0)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
mag = np.minimum(r, b) - g                       # how magenta a pixel is
ref = min(bg[0], bg[2]) - bg[1]
alpha = 1 - np.clip((mag - .06) / (ref * .86 - .06), 0, 1)
# keep the one big body; drop specks, fill pinholes that are not background
lab, n = nd.label(alpha > .5)
big = 1 + np.argmax(nd.sum(alpha > .5, lab, range(1, n + 1)))
near = nd.binary_dilation(lab == big, iterations=3)
alpha = np.where(near, alpha, 0)
fg = (a - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], .08)
fg = np.clip(fg, 0, 1)
spill = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1], 0, 1)   # despill
fg[..., 0] -= spill; fg[..., 2] -= spill
alpha = np.clip((alpha - .12) / .84, 0, 1)
solid = alpha > .95                              # bleed solid colour outward so filtering never picks up pink
idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
mixw = np.clip(alpha * 1.4 - .2, 0, 1)[..., None]
fg = fg * mixw + fg[idx[0], idx[1]] * (1 - mixw)
Image.fromarray((np.dstack([fg, alpha]) * 255 + .5).astype('uint8'), 'RGBA').save(out)
p = Image.new('RGBA', (a.shape[1], a.shape[0]), (6, 20, 14, 255)); p.alpha_composite(Image.open(out)); p.convert('RGB').save(out.replace('.png', '-check.png'))
