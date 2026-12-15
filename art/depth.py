"""Estimate depth with Depth-Anything v2 small. usage: depth.py in.png out.png"""
import sys, numpy as np, onnxruntime as ort
from PIL import Image
s = ort.InferenceSession('E:/Tools/depth/depth.onnx', providers=['CPUExecutionProvider'])
im = Image.open(sys.argv[1]).convert('RGB')
x = np.asarray(im.resize((924, 518), Image.LANCZOS)).astype('float32') / 255
x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype('float32')
d = s.run(None, {s.get_inputs()[0].name: x})[0].squeeze()
lo, hi = np.percentile(d, [.5, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)
print('range', lo, hi, d.shape)
Image.fromarray((d * 255).astype('uint8')).resize((672, 378), Image.LANCZOS).save(sys.argv[2])
