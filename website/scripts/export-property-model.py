"""Export the original Blender diorama as an optimized, textured web GLB.
blender -b -t 8 -P scripts/export-property-model.py -- public/brand/property-model.glb
"""
from pathlib import Path
import sys, math, tempfile, struct, zlib
import numpy as np
# Reuse exactly the original scene geometry, before studio camera and lights.
base=Path(__file__).with_name('render-property-model.py')
src=base.read_text().split('# Realistic studio lighting')[0]
exec(compile(src,str(base),'exec'))
print('GEOMETRY READY',flush=True)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/khatian-diorama.blend')
print('SAVED SCENE',flush=True)
# Drop all visible lettering, keep the blank ruled paper as an illustrative prop.
for obj in list(bpy.data.objects):
    if obj.type=='FONT': bpy.data.objects.remove(obj,do_unlink=True)
# Bake reusable, tileable physically based materials into compact real textures.
def png(path, arr):
    h,w,c=arr.shape
    def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    rows=b''.join(b'\0'+row.tobytes() for row in arr)
    Path(path).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(rows,7))+chunk(b'IEND',b''))
def srgb(x):return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,0)**(1/2.4)-.055)
def noise(n, seed):
    rng=np.random.default_rng(seed)
    y,x=np.meshgrid(np.fft.fftfreq(n),np.fft.fftfreq(n),indexing='ij')
    r=np.sqrt(x*x+y*y)
    raw=rng.normal(size=(n,n))
    texture=np.fft.ifft2(np.fft.fft2(raw)*np.exp(-r*r/(2*.043**2))).real
    texture=(texture-texture.mean())/(texture.std()+1e-7)
    detail=rng.normal(size=(n,n))
    return np.clip(.5+texture*.17+detail*.035,0,1)
tmp=Path(tempfile.mkdtemp(prefix='khatian-tex-'))
mats=list(bpy.data.materials)
for idx,mat in enumerate(mats):
    if not mat.use_nodes: continue
    nodes=mat.node_tree.nodes; links=mat.node_tree.links
    bs=nodes.get('Principled BSDF'); ramp=next((n for n in nodes if n.type=='VALTORGB'),None)
    if not ramp or not bs:continue
    lo=np.array(ramp.color_ramp.elements[0].color[:3]); hi=np.array(ramp.color_ramp.elements[-1].color[:3])
    n=128 if 'Rice leaf' in mat.name else 192
    h=noise(n,300+idx); col=lo+h[...,None]*(hi-lo)
    arr=(np.clip(srgb(col),0,1)*255).astype(np.uint8)
    path=tmp/f'color-{idx}.png';png(path,arr)
    image=bpy.data.images.load(str(path));image.pack()
    tex=nodes.new('ShaderNodeTexImage');tex.image=image;tex.extension='REPEAT';links.new(tex.outputs['Color'],bs.inputs['Base Color'])
    # Fine normal relief for soil, plaster, terracotta, branches and stone.
    bump=next((n for n in nodes if n.type=='BUMP'),None)
    if bump and bump.inputs['Strength'].default_value>.13:
        dx=np.roll(h,1,1)-np.roll(h,-1,1);dy=np.roll(h,1,0)-np.roll(h,-1,0)
        normal=np.stack([dx*.7,dy*.7,np.ones_like(h)],axis=2);normal/=np.linalg.norm(normal,axis=2,keepdims=True)
        path=tmp/f'normal-{idx}.png';png(path,((normal*.5+.5)*255).astype(np.uint8))
        ni=bpy.data.images.load(str(path));ni.colorspace_settings.name='Non-Color';ni.pack()
        nt=nodes.new('ShaderNodeTexImage');nt.image=ni;nt.extension='REPEAT'
        normalnode=nodes.new('ShaderNodeNormalMap');normalnode.inputs['Strength'].default_value=.32;links.new(nt.outputs['Color'],normalnode.inputs['Color']);links.new(normalnode.outputs['Normal'],bs.inputs['Normal'])
    else:
        for link in list(bs.inputs['Normal'].links):links.remove(link)
print('TEXTURES READY',flush=True)
# Consolidate evaluated meshes into one mesh per material to keep draw calls low.
# Generate world-aligned UVs and preserve individual face normals/smooth flags.
bpy.context.view_layer.update()
depsgraph=bpy.context.evaluated_depsgraph_get()
groups={}
for o in list(bpy.context.scene.objects):
    if o.type!='MESH':continue
    ev=o.evaluated_get(depsgraph); me=ev.to_mesh(); me.calc_loop_triangles()
    world=o.matrix_world
    for poly in me.polygons:
        mat=me.materials[poly.material_index] if me.materials else None
        if mat is None:continue
        data=groups.setdefault(mat.name,{'mat':mat,'verts':[],'faces':[],'uv':[],'smooth':[]})
        # Reuse shared vertices per object+material, leaving hard boundaries to glTF normals.
        localmap=data.setdefault('map',{})
        normal=(world.to_3x3()@poly.normal).normalized();axis=max(range(3),key=lambda i:abs(normal[i]))
        scale=1.5 if 'Rice leaf' not in mat.name else 4
        f=[]; uv=[]
        for i in poly.vertices:
            key=(o.name,i); co=world@me.vertices[i].co
            if key not in localmap:localmap[key]=len(data['verts']);data['verts'].append(tuple(co))
            f.append(localmap[key])
            coords=[co[k]*scale for k in range(3) if k!=axis]
            uv.append(tuple(coords))
        data['faces'].append(f);data['uv'].append(uv);data['smooth'].append(poly.use_smooth)
    ev.to_mesh_clear()
print('GROUPS READY',len(groups),flush=True)
# Hide and deselect original meshes rather than remove evaluated data.
bpy.ops.object.select_all(action='DESELECT')
for name,g in groups.items():
    m=bpy.data.meshes.new(name);m.from_pydata(g['verts'],[],g['faces']);m.update()
    uv=m.uv_layers.new(name='UVMap')
    for poly,uvs,sm in zip(m.polygons,g['uv'],g['smooth']):
        poly.use_smooth=sm
        for li,uvco in zip(poly.loop_indices,uvs):uv.data[li].uv=uvco
    m.materials.append(g['mat'])
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.select_set(True)
    # glTF leaf surfaces should be visible from either side.
    g['mat'].use_backface_culling=False
print('MERGED MESHES READY',flush=True)
out=sys.argv[sys.argv.index('--')+1]
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,export_tangents=False,export_materials='EXPORT',export_animations=False,export_cameras=False,export_lights=False)
print('Exported',out, 'materials:',len(groups),'polygons:',sum(len(x['faces']) for x in groups.values()))
