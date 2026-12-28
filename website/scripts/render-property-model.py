"""Original fictional land parcel diorama. Run with blender -b -t 8 -P scripts/render-property-model.py -- /tmp/render.png.
All geometry and materials are procedural; nothing represents a surveyed plot."""
import bpy, math, random, sys
from mathutils import Vector
from math import sin, cos, pi
random.seed(53)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def material(name, low, high=None, scale=5, rough=.8, bump=.12):
    m=bpy.data.materials.new(name); m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links; p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*low,1); p.inputs['Roughness'].default_value=rough
    if high:
        tex=n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value=scale; tex.inputs['Detail'].default_value=4; tex.inputs['Roughness'].default_value=.72
        coord=n.new('ShaderNodeTexCoord'); l.new(coord.outputs['Object'],tex.inputs['Vector'])
        ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.13; ramp.color_ramp.elements[0].color=(*low,1); ramp.color_ramp.elements[1].position=.86; ramp.color_ramp.elements[1].color=(*high,1)
        l.new(tex.outputs['Fac'],ramp.inputs[0]); l.new(ramp.outputs['Color'],p.inputs['Base Color'])
        b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.065; l.new(tex.outputs['Fac'],b.inputs['Height']); l.new(b.outputs['Normal'],p.inputs['Normal'])
    m.diffuse_color=(*low,1); return m
soil=material('Layered damp brown earth',(.10,.052,.023),(.40,.24,.115),11,.95,.38)
subsoil=material('Warm sandy subsoil',(.22,.118,.06),(.54,.35,.17),14,.93,.32)
topsoil=material('Grass and moss surface',(.08,.13,.026),(.35,.43,.13),12,.95,.27)
pathmat=material('Compacted sandy footpath',(.30,.22,.12),(.65,.52,.33),18,.96,.32)
paddy=material('Dark wet paddy soil',(.06,.09,.035),(.19,.23,.09),14,.88,.3)
fallow=material('Ploughed alluvial earth',(.12,.075,.027),(.44,.31,.13),12,.9,.34)
grass=[material('Rice leaf %s'%i,c,tuple(min(1,v*1.45) for v in c),2,.76,.1) for i,c in enumerate([(.055,.18,.016),(.09,.31,.025),(.18,.43,.04),(.32,.49,.075),(.44,.49,.09)])]
plaster=material('Lime washed weathered plaster',(.59,.48,.31),(.96,.89,.70),22,.88,.24)
roof=material('Weathered red terracotta',(.21,.055,.024),(.61,.23,.09),13,.75,.23)
roof2=material('Sun faded clay tile',(.35,.11,.045),(.64,.31,.15),15,.8,.2)
wood=material('Weathered teak',(.09,.047,.02),(.28,.15,.07),18,.82,.22)
window=material('Dark bottle green shutters',(.025,.085,.055),(.10,.22,.13),10,.57,.15)
foundation=material('Old stone and sandstone',(.27,.24,.18),(.55,.51,.40),17,.9,.3)
paper=material('Cotton record paper',(.78,.73,.61),(.97,.94,.84),30,.84,.07)
ink=material('Forest ink',(.018,.077,.042)); line=material('Faded ruled lines',(.28,.36,.25))
edge=material('Plot survey boundary markers',(.85,.83,.64),(.96,.93,.80),9,.88,.08)
bark=material('Rough tree bark',(.09,.049,.019),(.25,.15,.07),9,.95,.4)
leaf=[material('Canopy %d'%i,c,tuple(min(1,v*1.6) for v in c),15,.9,.5) for i,c in enumerate([(.035,.11,.022),(.07,.18,.028),(.12,.25,.04),(.20,.32,.056)])]
def cube(name,loc,dim,mat,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name; o.dimensions=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(mat)
    if bevel:
        b=o.modifiers.new('Rounded natural edges','BEVEL'); b.width=bevel; b.segments=2; b=o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def mesh(name,verts,faces,mats,idx=None):
    m=bpy.data.meshes.new(name); m.from_pydata(verts,[],faces); m.update(); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    for mat in mats:m.materials.append(mat)
    if idx:
        for f,i in zip(m.polygons,idx): f.material_index=i
    return o
def cylinder_between(name,a,b,r,mat,r2=None,vertices=10):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2); o=bpy.context.object; o.name=name; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.data.materials.append(mat); return o
# Rich earthen cross-section and turf.
cube('Subsoil slab',(0,0,-.43),(9.1,6.8,.47),subsoil,.12)
cube('Dark fertile topsoil',(0,0,-.14),(9.1,6.8,.27),soil,.06)
cube('Turf surface',(0,0,.025),(9.05,6.75,.08),topsoil,.05)
# Four plots separated by narrow raised bunds and a real path through the site.
plots=[(-2.50,-1.54,3.45,2.95,'rice'),(2.02,-1.58,3.90,2.92,'gold'),(2.02,1.62,3.90,2.80,'rice')]
for x,y,w,h,kind in plots:
    cube('Raised field soil',(x,y,.077),(w,h,.10),paddy if kind=='rice' else fallow,.08)
    for xx in (x-w/2,x+w/2):
        cube('Grassy field bund',(xx,y,.13),(.11,h,.13),topsoil,.05)
    for yy in (y-h/2,y+h/2):
        cube('Grassy field bund',(x,yy,.13),(w,.11,.13),topsoil,.05)
    # Contoured rows of crops as an efficient combined mesh (individual blades).
    verts=[]; faces=[]; ids=[]
    for i in range(int(w/.19)):
        xx=x-w/2+.17+i*.19
        for j in range(int(h/.20)):
            yy=y-h/2+.17+j*.20
            if xx>x+w/2-.10 or yy>y+h/2-.10: continue
            xxj=xx+random.uniform(-.04,.04); yyj=yy+random.uniform(-.045,.045)
            for k in range(random.randint(4,7)):
                theta=random.uniform(0,2*pi); lean=random.uniform(.035,.12); height=random.uniform(.15,.30) if kind=='rice' else random.uniform(.21,.38); width=random.uniform(.013,.026)
                dx,dy=cos(theta),sin(theta); a=len(verts)
                verts.extend([(xxj-dy*width,yyj+dx*width,.13),(xxj+dy*width,yyj-dx*width,.13),(xxj+dx*lean*.35+dy*width*.65,yyj+dy*lean*.35-dx*width*.65,.13+height*.62),(xxj+dx*lean*.35-dy*width*.65,yyj+dy*lean*.35+dx*width*.65,.13+height*.62),(xxj+dx*lean,yyj+dy*lean,.13+height)])
                faces.extend([(a,a+1,a+2,a+3),(a+2,a+4,a+3)]); ind=random.choice([0,1,1,2,2,3] if kind=='rice' else [2,3,3,4,4]); ids.extend([ind,ind])
    mesh('Individual rice plants and leaves',verts,faces,grass,ids)
# Dirt paths and worn courtyard
cube('Central earthen lane',(-.26,0,.075),(.72,6.40,.07),pathmat,.07)
cube('Crossing footpath',(0,0,.072),(8.72,.40,.066),pathmat,.06)
cube('Homestead courtyard',(-2.50,1.52,.073),(3.49,2.85,.075),pathmat,.13)
# Rural house: realistic rough plaster, brick plinth, windows and tiled gable roof.
cx,cy=-2.35,1.75
cube('Stone foundation',(cx,cy,.22),(2.38,1.73,.31),foundation,.04)
cube('Limewashed walls',(cx,cy,.96),(2.18,1.55,1.20),plaster,.035)
# Wall gables
for yy in (cy-.775,cy+.775):
    mesh('Plaster gable',[(cx-1.09,yy,1.56),(cx+1.09,yy,1.56),(cx,yy,2.20)],[(0,1,2)],[plaster])
# Front door (faces camera from -Y)
fy=cy-.79
cube('Door frame',(cx-.22,fy,.79),(.47,.08,.95),wood,.014)
cube('Green wooden entrance',(cx-.22,fy-.034,.78),(.38,.055,.86),window,.009)
for k in range(4): cube('Wood panel',(cx-.35+k*.082,fy-.066,.78),(.058,.014,.79),window,.004)
cube('Door step',(cx-.22,fy-.15,.18),(.77,.39,.11),foundation,.025)
# Window with frame and louvres on front and visible right wall
def front_window(x):
    cube('Window trim',(x,fy,1.10),(.52,.09,.51),wood,.012)
    cube('Recessed shutter',(x,fy-.05,1.10),(.44,.04,.43),window,.008)
    for k in range(6): cube('Louvre',(x,fy-.078,.93+k*.067),(.40,.019,.038),wood,.005)
front_window(cx+.59)
for yw in [cy-.30,cy+.35]:
    cube('Side window frame',(cx+1.10,yw,1.10),(.08,.40,.48),wood,.014)
    cube('Side shutter',(cx+1.148,yw,1.10),(.04,.33,.40),window,.007)
    for k in range(5): cube('Side louvre',(cx+1.17,yw,.95+k*.07),(.022,.30,.037),wood,.005)
# Roof made of individual overlapping clay tiles, 2 slopes.
run=1.29; rise=.69; slope=math.atan2(rise,run)
for sign in [-1,1]:
    board=cube('Wood roof deck',(cx+sign*run/2,cy,1.58+rise/2),(math.hypot(run,rise),1.99,.07),wood,.02); board.rotation_euler[1]=sign*slope
    for i in range(10):
        for j in range(13):
            x=sign*(.066+i*run/10); y=cy-.92+j*.148; z=1.59+rise*(1-abs(x)/run)
            tile=cube('Individual terracotta shingle',(cx+x,y,z+.055),(math.hypot(run,rise)/10+.04,.143,.055),roof if random.random()<.73 else roof2,.017); tile.rotation_euler[1]=sign*slope
cylinder_between('Roof ridge',(cx,cy-1.02,2.33),(cx,cy+1.02,2.33),.092,roof2,vertices=16)
# Boundary markers around one plot; subtle cream-painted posts.
x,y,w,h=plots[0][:4]
for a in [-1,1]:
    for b in [-1,1]:
        cube('White survey-style corner post',(x+a*w/2,y+b*h/2,.30),(.10,.10,.42),edge,.016)
# Naturalistic trees with branching trunks and clustered dense irregular canopies.
def tree(x,y,s):
    z=.12; h=s*.96; base=(x,y,z); top=(x,y,z+h*.68)
    cylinder_between('Tree main trunk',base,top,s*.07,bark,s*.033)
    for k in range(6):
        a=k*2*pi/6+random.uniform(-.25,.25); rad=s*random.uniform(.22,.43); tip=(x+cos(a)*rad,y+sin(a)*rad,z+h*random.uniform(.67,.97))
        cylinder_between('Branch',(x,y,z+h*.42),tip,s*.035,bark,s*.012,7)
        for i in range(7):
            rr=s*random.uniform(.16,.28); off=(random.uniform(-.17,.17)*s,random.uniform(-.17,.17)*s,random.uniform(-.12,.16)*s)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=rr,location=tuple(t+o for t,o in zip(tip,off))); o=bpy.context.object; o.name='Tree leaf cluster'; o.scale=(random.uniform(.85,1.2),random.uniform(.85,1.2),random.uniform(.75,1.18)); o.data.materials.append(random.choice(leaf))
            for p in o.data.polygons:p.use_smooth=True
for data in [(-4.05,2.86,1.46),(-.78,2.85,1.10),(4.10,2.82,1.37),(4.13,-.18,.87),(-4.20,-.18,.91)]:
    tree(*data)
# Tiny stones and patches of grass along the paths.
verts=[]; faces=[]; ids=[]
for _ in range(750):
    # tiny blades on the perimeter, not on paths
    side=random.randrange(4)
    if side<2:x=random.uniform(-4.45,4.45); y=(-1 if side==0 else 1)*random.uniform(3.13,3.30)
    else:x=(-1 if side==2 else 1)*random.uniform(4.32,4.47); y=random.uniform(-3.1,3.1)
    a=len(verts); h=random.uniform(.04,.13); w=random.uniform(.01,.035)
    verts.extend([(x-w,y,.07),(x+w,y,.07),(x+random.uniform(-.035,.035),y+random.uniform(-.04,.04),.07+h)]);faces.append((a,a+1,a+2));ids.append(random.randrange(4))
mesh('Wild grass along cutaway edges',verts,faces,grass,ids)
# Land-record document mounted on a low timber stand in the courtyard, with physical paper.
# A local coordinate system pitches the document toward the camera.
from mathutils import Matrix
origin=Vector((-3.78,.25,.43)); X=Vector((.97,.24,0)); Y=Vector((-.12,.47,.875)).normalized(); Z=X.cross(Y).normalized(); X=Y.cross(Z).normalized()
rot=Matrix((X,Y,Z)).transposed().to_quaternion()
def local(u,v,depth=0):return origin+X*u+Y*v+Z*depth
def panel(name,u,v,depth,w,h,thick,mat,bev=0):
    o=cube(name,local(u,v,depth),(w,h,thick),mat,bev);o.rotation_mode='QUATERNION';o.rotation_quaternion=rot;return o
panel('Timber backing',0,.83,0,1.32,1.72,.065,wood,.025)
panel('Textured blank record paper',0,.83,.052,1.22,1.62,.018,paper,.012)
def title(s,u,v,size,mat):
    c=bpy.data.curves.new('Printed text','FONT');c.body=s;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.0003;o=bpy.data.objects.new('Printed record text',c);bpy.context.collection.objects.link(o);o.location=local(u,v,.065);o.rotation_mode='QUATERNION';o.rotation_quaternion=rot;c.materials.append(mat)
title('LAND RECORD',0,1.45,.115,ink);title('ILLUSTRATION',0,1.30,.067,ink)
for k in range(7):panel('Ruled text line',0,1.13-k*.122,.064,.95,.012,.002,line)
for k in range(3):panel('Table vertical rules',-.46+k*.46,.77,.065,.009,.76,.002,line)
title('KHATIAN',0,.18,.085,ink)
# support legs
for u in [-.49,.49]: cylinder_between('Wooden document support',tuple(local(u,0,-.04)),(origin.x+X.x*u,origin.y+X.y*u+.18,.10),.046,wood)
# Realistic studio lighting with subtle shadow catcher.
scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=72; scene.cycles.use_denoising=False; scene.cycles.max_bounces=7; scene.cycles.diffuse_bounces=4; scene.cycles.glossy_bounces=3
scene.world.use_nodes=True; scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.76,.82,.91,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.38
def area(name,pos,power,size,col):
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
area('Warm softbox / afternoon sun',(-6,-7,12),2000,5,(1,.87,.70)); area('Cool broad fill',(7,-2,8),1000,7,(.80,.89,1)); area('Daylight rim',(2,6,10),1800,5.5,(1,.94,.79))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.68)); floor=bpy.context.object; floor.name='Transparent contact-shadow floor';floor.is_shadow_catcher=True
bpy.ops.object.camera_add(location=(10.3,-13.8,11.5));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.48))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=12.6;scene.camera=cam
scene.render.film_transparent=True;scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x=1320;scene.render.resolution_y=940;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
output=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/khatian-model.png'
scene.render.filepath=output
bpy.ops.render.render(write_still=True)
