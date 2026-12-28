"""Prepare two mobile-friendly transparent WebP sizes from the Blender render."""
from pathlib import Path
from PIL import Image
import sys
im = Image.open(sys.argv[1]).convert('RGBA')
out = Path(__file__).resolve().parents[1] / 'public' / 'brand'
assert im.size == (1320, 940)
# Feather only translucent shadow-catcher pixels at the canvas boundary.
# Preserve the actual opaque model silhouette, even near the edge.
alpha=im.getchannel('A'); px=alpha.load()
for y in range(im.height):
    for x in range(im.width):
        distance=min(x,im.width-1-x,y,im.height-1-y)
        if distance >= 115 or px[x,y] >= 220: continue
        f=distance/115
        smooth=f*f*(3-2*f)
        keep=(px[x,y]/220)**4
        px[x,y]=round(px[x,y]*(smooth+(1-smooth)*keep))
im.putalpha(alpha)
for width,name,q in [(1320,'property-model.webp',82),(720,'property-model-mobile.webp',79)]:
    resized=im if width==im.width else im.resize((width,round(im.height*width/im.width)),Image.Resampling.LANCZOS)
    resized.save(out/name,'WEBP',quality=q,method=6,alpha_quality=83)
