"""Convert 12 alpha renders to small WebP turntable frames for GPU-free devices."""
from pathlib import Path
import sys
from PIL import Image, ImageFilter
source=Path(sys.argv[1]);target=Path(__file__).resolve().parents[1]/'public'/'brand'/'turntable';target.mkdir(parents=True,exist_ok=True)
for path in sorted(source.glob('*.png')):
    im=Image.open(path).convert('RGBA')
    alpha=im.getchannel('A');pix=alpha.load();w,h=im.size
    for y in range(h):
        for x in range(w):
            d=min(x,w-1-x,y,h-1-y)
            if d>=63 or pix[x,y]>=220:continue
            f=d/63;keep=(pix[x,y]/220)**4
            pix[x,y]=round(pix[x,y]*(f*f*(3-2*f)+(1-f*f*(3-2*f))*keep))
    im.putalpha(alpha)
    # Smooth Monte Carlo grain only in the transparent ground-shadow region.
    # Keep the detailed opaque model and its antialiased silhouette unchanged.
    solid=alpha.point(lambda x:255 if x>=222 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    shadow=Image.new('RGBA',im.size,(25,32,27,0));shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(2.4)))
    im=Image.composite(im,shadow,solid)
    im.save(target/(path.stem+'.webp'),'WEBP',quality=79,method=5,alpha_quality=80)
