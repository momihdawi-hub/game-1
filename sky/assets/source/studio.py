"""Run from sky/assets with Blender 4.3 background mode. Z up, +Y forward."""
import bpy as b, math, random, os, sys
from math import pi, sin, cos
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont
import numpy as np
ops=b.ops
scene=b.context.scene
def reset():
    ops.wm.read_factory_settings(use_empty=True)
    global scene, paints
    scene=b.context.scene
    paints={}
def paint(color):
    if color in paints: return paints[color]
    m=b.data.materials.new(color)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Roughness'].default_value=.56
    if color=='264658':
        bs.inputs['Alpha'].default_value=.42
        bs.inputs['Roughness'].default_value=.12
        m.surface_render_method='BLENDED'
    if color=='f5cd72':m.name='window'
    paints[color]=m
    return m
def mesh(name,v,f,color):
    data=b.data.meshes.new(name)
    data.from_pydata(v,[],f)
    data.update()
    ob=b.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    data.materials.append(paint(color))
    return ob
def box(p,d,c,bevel=0):
    x,y,z=[t/2 for t in d]
    ob=mesh('plate',[(a*x,k*y,h*z) for h in (-1,1) for a,k in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],c)
    ob.location=p
    if bevel:
        mod=ob.modifiers.new('radius','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.harden_normals=True
    return ob
def rod(a,end,r,c,n=8,r2=None):
    axis=Vector(end)-Vector(a)
    ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=axis.length,location=Vector(a)+axis/2)
    ob=b.context.object
    ob.rotation_euler=axis.to_track_quat('Z','Y').to_euler()
    ob.data.materials.append(paint(c))
    for face in ob.data.polygons:face.use_smooth=len(face.vertices)==4
    return ob
def orb(p,d,c,n=10):
    ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=max(3,n//2),location=p)
    ob=b.context.object
    ob.scale=d
    ob.data.materials.append(paint(c))
    for face in ob.data.polygons:face.use_smooth=True
    return ob
def group(name,origin):
    root=b.data.objects.new(name,None)
    scene.collection.objects.link(root)
    root.location=origin
    return root
def attach(ob,root):
    ob.parent=root
    ob.location-=root.location
    return ob
def export(path):
    b.context.view_layer.update()
    ops.export_scene.gltf(filepath=os.path.abspath(path+'.glb'),export_format='GLB',export_apply=True,export_image_format='JPEG',export_image_quality=87,export_yup=True,export_cameras=False,export_lights=False)
def render(path,scale,center,view=(.69,1,.46),samples=10):
    scene.render.engine='CYCLES'
    scene.cycles.samples=samples
    scene.cycles.use_denoising=False
    scene.world=b.data.worlds.new('sky')
    scene.world.color=(.57,.66,.74)
    ops.object.light_add(type='SUN',location=(3,4,8))
    light=b.context.object
    light.data.energy=3.6
    light.data.color=(1,.79,.56)
    light.rotation_euler=(.73,.45,.2)
    ops.object.camera_add()
    cam=b.context.object
    scene.camera=cam
    cam.data.type='ORTHO'
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='AgX'
    canvas=Image.new('RGB',(1190,700),'#aec4cc')
    for i,(angle,w,h,x,y,zoom) in enumerate([(view,800,410,0,0,1),((-.8,-1,.32),800,290,0,410,1.2),((.26,-1,.42),390,700,800,0,1.95)]):
        cam.location=Vector(center)+Vector(angle)*scale*2
        cam.rotation_euler=(-Vector(angle)).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=scale*zoom
        scene.render.resolution_x=w
        scene.render.resolution_y=h
        scene.render.filepath=os.path.abspath('proof/frame.png')
        ops.render.render(write_still=True)
        im=Image.open('proof/frame.png').convert('RGBA')
        canvas.paste(im,(x,y),im)
    canvas.save('proof/'+path+'.webp',quality=86)
    os.remove('proof/frame.png')

def consolidate():
    ops.object.select_all(action='DESELECT')
    for ob in list(scene.objects):
        if ob.type!='MESH' or ob.parent:continue
        b.context.view_layer.objects.active=ob
        ob.select_set(True)
        for mod in list(ob.modifiers):ops.object.modifier_apply(modifier=mod.name)
        ops.object.transform_apply(location=True,rotation=True,scale=True)
        ob.select_set(False)
    for mat in paints.values():
        objects=[o for o in scene.objects if o.type=='MESH' and not o.parent and o.data.materials[0]==mat]
        if len(objects)<2:continue
        for ob in objects:ob.select_set(True)
        b.context.view_layer.objects.active=objects[0]
        ops.object.join()
        ops.object.select_all(action='DESELECT')
def atlas(ob,material,index,cols=2):
    uv=ob.data.uv_layers.active or ob.data.uv_layers.new()
    for pt in uv.data:
        u,v=pt.uv
        pt.uv=((index%cols+.02+.96*u)/cols,(index//cols+.02+.96*v)/cols)
    ob.data.materials[0]=material
    return ob
def texture(path):
    mat=paint('ffffff')
    node=mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=b.data.images.load(os.path.abspath(path))
    mat.node_tree.links.new(node.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    return mat
