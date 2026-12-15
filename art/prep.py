"""Build the web assets in public/lab from the generated art (uses the AI upscales when present)."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
O, W = 'art/out/', 'public/lab/'

def big(name, k=2):
    up, base = O + name + '-rgb-x4.png', Image.open(O + name + '-rgb.png').convert('RGB')
    size = (round(1344 * k), round(756 * k))
    if os.path.exists(up):
        a = Image.open(up).convert('RGB').resize(size, Image.LANCZOS)
        b = base.resize(size, Image.BICUBIC)
        print(name, 'AI upscale')
        return Image.blend(b, a, .8)          # keep a little original grain so it does not look waxy
    print(name, 'plain resize')
    return base.resize(size, Image.LANCZOS)

big('empty_lab').save(W + 'lab.webp', quality=80, method=6)
big('wall').save(W + 'wall.webp', quality=80, method=6)

# monitor + desk layer
k = 4
m = Image.new('L', (1344 * k, 756 * k), 0)
d = ImageDraw.Draw(m)
P = lambda *p: [(x * k, y * k) for x, y in p]
d.polygon(P((417.5, 231.5), (926, 231.5), (927, 536), (417, 536)), fill=255)
d.polygon(P((643, 534), (701, 534), (701, 590), (643, 590)), fill=255)
d.polygon(P((584, 583), (762, 583), (775, 622), (775, 640), (570, 640), (570, 622)), fill=255)
d.polygon(P((316, 577), (1028, 577), (1181, 682), (1181, 692), (1176, 756), (168, 756), (163, 692), (163, 682)), fill=255)
m = m.resize((2688, 1512), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8))
box = (150, 225, 1190, 756)
l = big('lab')
l.putalpha(m)
l.crop([2 * v for v in box]).save(W + 'monitor.webp', quality=82, method=6, exact=True)

# robot
cut = Image.open(O + 'robot-cut.png')
rb = (120, 30, 1150, 756)
s = 1.75
r = big('robot', s)
a = cut.getchannel('A').resize(r.size, Image.BICUBIC)
r.putalpha(a)
r.crop([round(s * v) for v in rb]).save(W + 'robot.webp', quality=84, method=6, exact=True)
# the repaired face, laid over the broken one at the end
hb = (540, 30, 870, 410)
f = big('fixed', s)
f.crop([round(s * v) for v in hb]).save(W + 'face.webp', quality=84, method=6)
big('lab_on').save(W + 'lab-on.webp', quality=80, method=6)
dep = np.asarray(Image.open(O + 'robot-depth.png').resize((1344, 756), Image.BICUBIC)).astype(float)
solid = np.asarray(cut.getchannel('A')) > 200
solid = nd.binary_erosion(solid, iterations=3)
ix = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
dep = nd.gaussian_filter(dep[ix[0], ix[1]], 5)   # smooth, and extended past the outline
Image.fromarray(dep.clip(0, 255).astype('uint8')).crop(rb).resize((515, 363)).save(W + 'robot-depth.webp', quality=90)
Image.open(O + 'lab-depth.png').filter(ImageFilter.GaussianBlur(1.2)).save(W + 'lab-depth.webp', quality=92)
for f in sorted(os.listdir(W)): print(f, os.path.getsize(W + f) // 1024, 'KB')
