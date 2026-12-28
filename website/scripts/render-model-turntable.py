"""Render actual scene at evenly spaced azimuths for no-WebGL fallback.
blender -b /tmp/khatian-diorama.blend -t 8 -P scripts/render-model-turntable.py -- /tmp/khatian-turntable
The .blend scene is created by export-property-model.py.
"""
from pathlib import Path
import bpy, sys, math
from mathutils import Vector
from math import pi
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
for o in list(bpy.data.objects):
    if o.type=='FONT':bpy.data.objects.remove(o,do_unlink=True)
# Use the same realistic environment as the main render.
base=Path(__file__).with_name('render-property-model.py');src=base.read_text().split('# Realistic studio lighting with subtle shadow catcher.')[1].split('output=sys.argv')[0]
exec(compile(src,str(base),'exec'))
scene.cycles.samples=12;scene.cycles.use_denoising=False;scene.render.resolution_x=720;scene.render.resolution_y=512
for i in range(12):
    # Turn the camera around a full circle while illumination stays consistent.
    theta=math.atan2(10.3,13.8)+i*2*pi/12
    cam.location=(17.22*math.sin(theta),-17.22*math.cos(theta),11.5)
    cam.rotation_euler=(Vector((0,0,.48))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/f'{i:02d}.png');bpy.ops.render.render(write_still=True)
