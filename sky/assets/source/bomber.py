import sys,os
sys.path.insert(0,os.path.abspath('source'))
from studio import *
import studio
from mathutils import Matrix
Y,R,K,M,B,G='eab039','b63727','25272b','879298','584130','264658'
def skin():
    random.seed(37)
    im=Image.new('RGB',(2048,2048),'#e1a432')
    d=ImageDraw.Draw(im)
    for j in range(16):
        for i in range(12):
            x,y=i*176,j*128
            base=(225,163,46) if j<8 else (239,186,76)
            if 8<=j<12:base=(196,53,34)
            t=random.randint(-11,10)
            if (i,j) in [(4,3),(8,5)]:t=27
            d.rectangle((x,y,x+176,y+128),tuple(v+t for v in base),'#714421',2)
            for a in range(7,175,15):
                for u,v in [(x+a,y+5),(x+5,y+a%128)]:
                    d.ellipse((u-2,v-2,u+2,v+2),'#6a4629')
                    d.point((u,v+2),'#ffdc9e')
    for _ in range(1700):
        x=random.randrange(2048)
        y=random.choice([random.randrange(2048),random.randrange(1528,1552)])
        d.line((x,y,x+random.randrange(2,14),y-2),'#a2997b',random.randrange(1,4))
    for j in range(80):
        y=860+random.randrange(85)
        d.line((0,y,2047,y),random.choice(['#cc953f','#eac783','#cb974f']))
    for x in [680,1368]:
        for _ in range(230):
            a=int(random.gauss(x,40))
            d.line((a,1960,a+random.randrange(-6,7),1960-random.randrange(25,385)),random.choice(['#6a4929','#926731','#bb8132']),2)
    d.polygon([(0,1190),(500,1030),(500,1100),(0,1260)],'#ad3026')

    
    im.paste(im.crop((0,1024,512,1536)).transpose(Image.Transpose.FLIP_LEFT_RIGHT),(512,1024))
    a=np.asarray(im).astype(float)
    lum=a.mean(axis=2)
    dy,dx=np.gradient(lum)
    norm=np.stack([128+dx*.45,128+dy*.45,lum*0+251],axis=2)
    orm=np.stack([np.clip(lum*1.5+75,126,255),166+dx*.3,lum*0+38],axis=2)
    for name,data in [('paint',a),('normal',norm),('orm',orm)]:
        Image.fromarray(data.clip(0,255).astype('uint8')).save('proof/'+name+'.jpg',quality=84)
    mat=paint(Y)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    bs=nodes.get('Principled BSDF')
    def tex(name):
        t=nodes.new('ShaderNodeTexImage')
        t.image=b.data.images.load(os.path.abspath('proof/'+name+'.jpg'))
        if name!='paint':t.image.colorspace_settings.name='Non-Color'
        return t.outputs[0]
    link(tex('paint'),bs.inputs['Base Color'])
    normal=nodes.new('ShaderNodeNormalMap')
    link(tex('normal'),normal.inputs[1])
    link(normal.outputs[0],bs.inputs['Normal'])
    split=nodes.new('ShaderNodeSeparateColor')
    link(tex('orm'),split.inputs[0])
    link(split.outputs[1],bs.inputs['Roughness'])
    link(split.outputs[2],bs.inputs['Metallic'])
def loft(name,sections,c,n,wing=False):
    v=[]
    for station,r,h,z in sections:
        for i in range(n):
            t=2*pi*i/n
            if wing:v.append((station,r*cos(t),z+h*sin(t)))
            else:v.append((r*cos(t),station,z+h*sin(t)))
    f=[]
    for j in range(len(sections)-1):
        for i in range(n):
            a=j*n+i
            k=j*n+(i+1)%n
            face=(a,a+n,k+n,k)
            f.append(face[::-1] if wing else face)
    end=len(v)-n
    f+=[tuple(range(n)),tuple(reversed(range(end,end+n)))]
    if wing:f[-2:]=[tuple(reversed(q)) for q in f[-2:]]
    ob=mesh(name,v,f,c)
    for face in ob.data.polygons:face.use_smooth=True
    return ob
def build(far):
    reset()
    if not far:skin()
    n=8 if far else 24
    bevel=0 if far else .055
    hull=loft('keel',[(-9,.23,.38,1),(-7,.65,.71,.8),(-3,1.33,1.18,.12),(0,1.65,1.72,-.25),(4,1.72,1.85,-.31),(6,1.54,1.47,-.36),(7.45,1.22,1.15,-.35),(8.6,.6,.65,-.34),(8.93,.07,.13,-.25)],Y,n)
    glass=box((0,4.9,1.23),(2.9,2.9,1.6),G,bevel)
    for vertex in glass.data.vertices:
        if vertex.co.z>0:
            vertex.co.x*=.85
            vertex.co.y-=.59
    
    box((0,4.31,2.06),(2.55,3,.16),Y,bevel)
    for x in [-1.44,0,1.44]:rod((x,6.38,.52),(x*.85,5.79,2.06),.05,K,6)
    for s,side in [(-1,'L'),(1,'R')]:
        sec=[(.0,2.02,.43,1.8),(4,1.94,.39,1.88),(9,1.54,.27,2.13),(12.55,1.24,.18,2.35)]
        def wing(rows,color):
            w=loft('foil',[(a*s,r,h,z) for a,r,h,z in rows[::s]],color,n,True)
            w.location.y=.45
            return w
        wing(sec,Y)
        tip=group('wingtip'+side,(12.55*s,.45,2.35))
        attach(wing([sec[-1],(13.74,1.06,.15,2.44),(14,.69,.09,2.47)],R),tip)
        for label,x,y,z,l in [('aileron',10.48,-.88,2.21,4),('flap',5.08,-1.26,1.97,6.5)]:
            root=group(label+side,(s*x,y,z))
            ob=attach(box((s*x,y-.29,z),(l,.13,.58),Y,bevel),root)
            ob.rotation_euler.y=-.056*s
            ob.rotation_euler.z=.079*s
        x=s*4.55
        rod((x,-1.43,2.22),(x,2.64,2.22),.48,Y,n,1.02)
        rod((x,2.6,2.22),(x,3.4,2.22),1.04,R,n)
        rod((x,3.4,2.22),(x,3.43,2.22),.86,K,n)
        prop=group('prop'+side,(x,3.73,2.22))
        attach(rod((x,3.4,2.22),(x,4.25,2.22),.34,M,n,.11),prop)
        for k in range(3):
            t=k*2*pi/3+.3
            blade=attach(orb((x+1.13*sin(t),3.73,2.22+1.13*cos(t)),(.18,.073,1.09),K,6 if far else 12),prop)
            blade.rotation_euler.y=t
        door=group('door'+side,(s*.86,2,-1.83))
        attach(box((s*.44,2,-2),(.88,3.3,.12),M,bevel),door)
        if not far:
            for k in range(12):
                t=k*pi/6
                rod((x+.32*cos(t),3.48,2.22+.32*sin(t)),(x+.78*cos(t),3.48,2.22+.78*sin(t)),.105,B,8)
            rod((x+s*.68,2,2.51),(x+s*.93,.38,2.62),.18,K)
            for y in [3.72,5.23,6.28]:rod((s*1.46,y,.75),(s*1.24,y-.59,2.04),.052,K)
            for y in [-2.7,-.6,1.4]:
                box((s*(1.37 if y<-2 else 1.62),y,.34),(.1,.62,.63),K,.045)
            attach(orb((s*13.94,.47,2.48),(.09,.18,.08),'ff3724' if s<0 else '34e8b1'),tip)
            # A diving ivory tern on the cheek, following the curve of the bow.
            for a in (-1,1):
                rod((s*1.565,5.86,-.13),(s*(1.55-.035*a),5.86+.24*a,.04),.046,'fff1c8',6,.009)
            rod((s*1.565,5.86,-.13),(s*1.57,5.8,-.27),.04,'fff1c8',6,.008)
            for j in range(7):
                orb((s*1.715,3.45+j*.24,.11),(.024,.064,.105),R,8)
            for j in range(5):
                a=x+s*(.63+j*.07)
                rod((a,.9,2.267),(a,-.95+.12*j,2.15),.039,B,6,.008)
            box((s*1.67,1.28,-.41),(.13,1.83,1.34),K,.05)
            for y in [.62,.95,1.98]:rod((s*1.79,y,-.91),(s*1.79,y,.07),.043,M)
    for x,y,side in [(-1.8,1.3,'L'),(1.8,1.3,'R'),(0,6.6,'N')]:
        z=-.4 if x else -1.54
        root=group('gear'+side,(x,y,z))
        attach(rod((x,y,z),(x,y,z-.58),.09,M,6),root)
        attach(rod((x-.17,y,z-.54),(x+.17,y,z-.54),.51 if x else .32,K,n),root)
        attach(rod((x-.18,y,z-.54),(x+.18,y,z-.54),.22,M,8),root)
    attach(box((0,1,-2.23),(.73,.77,.15),M,bevel),group('scoop',(0,.62,-2.23)))
    box((0,-7.3,1.7),(8.4,1.66,.19),Y,bevel)
    attach(box((0,-8.5,1.7),(8.22,.73,.15),Y,bevel),group('elevator',(0,-8.13,1.7)))
    profile=[(-8.6,1),(-4.1,1),(-7.15,5.66),(-7.7,5.96),(-8.6,5.96)]
    fin=mesh('fin',[(x,y,z) for x in [-.14,.14] for y,z in profile],[(4,3,2,1,0),(5,6,7,8,9)]+[(i,(i+1)%5,5+(i+1)%5,5+i) for i in range(5)],Y)
    # Hand-drawn stroke paths keep the identification legible in both LODs.
    for side in (-1,1):
        for stroke in [[(0,1),(.74,1),(.31,.52),(.74,.36),(.62,.06),(.36,0),(0,.12)],[(1,1),(1.72,1),(1.23,0)]]:
            def mark(pt):
                return (side*.156,-7.23+side*(pt[0]-.86),2.03+1.39*pt[1])
            for a,end in zip(stroke,stroke[1:]):
                rod(mark(a),mark(end),.105,K,6)
    if far:
        hull.data.materials.append(paint(R))
        for face in hull.data.polygons:
            if face.center.y>7.4:face.material_index=1
        for side in [-1,1]:
            band=box((side*.145,-7.29,4.11),(.026,2.62,.54),R)
            band.rotation_euler.x=-.29
    attach(box((0,-9,3.48),(.24,.8,4.92),Y,bevel),group('rudder',(0,-8.6,3.48)))
    head=group('pilotHead',(-.63,5.4,1.61))
    attach(orb(tuple(head.location),(.18,.2,.22),'be8159',8),head)
    if not far:
        attach(box((-.63,5.58,1.65),(.38,.08,.1),K,.03),head)
        for x in [-.82,-.44]:attach(orb((x,5.4,1.65),(.07,.1,.13),K),head)
        box((-.63,5.34,1.22),(.56,.44,.56),'565f4b',.1)
        for x in [-.63,.63]:box((x,5,1.25),(.6,.23,1.17),B,.08)
        box((0,6,1.17),(2.5,.36,.53),K,.04)
        for x in range(-5,6):rod((x*.2,5.8,1.28),(x*.2,5.83,1.28),.075,M)
        rod((0,3,1.44),(0,2.85,3),.045,K)
        rod((0,2.85,3),(0,-7.52,5.87),.012,K)
        ops.mesh.primitive_torus_add(major_radius=.14,minor_radius=.034,major_segments=14,minor_segments=6,location=(0,8.88,-.34),rotation=(0,pi/2,0))
        b.context.object.data.materials.append(paint(M))
        studio.scene.view_layers[0].update()
        for ob in list(studio.scene.objects):
            if ob.type!='MESH' or ob.data.materials[0]!=paint(Y):continue
            uv=ob.data.uv_layers.new()
            ob.data.uv_layers.active=uv
            for loop in ob.data.loops:
                x,y,z=ob.matrix_world@ob.data.vertices[loop.vertex_index].co
                u,v=(x+14)/28,.007+(.53+(y-.45)/4.7)*.235
                if ob==hull:
                    u=(y+9.1)/18.2
                    v=.51+.47*(z+2.4)/4.4
                    if y>7.4:u,v=.51+.48*(y-7.4)/1.7,.25+.24*(z+1.9)/3.4
                elif ob==fin:
                    u=.245*(y+8.6)/4.5
                    if x<0:u=.5-u
                    v=.25+.25*(z-1)/5
                elif ob.name.startswith('Cone'):u,v=(y+10)/24,.78+.17*(z-1)/4
                elif not ob.name.startswith('foil'):u,v=(y+10)/24,.6+.28*(z+2)/9
                uv.data[loop.index].uv=(u,v)
            for layer in list(ob.data.uv_layers)[:-1]:ob.data.uv_layers.remove(layer)
    # Freeze local transforms and combine rigid pieces by paint, keeping joints intact.
    ops.object.select_all(action='DESELECT')
    for part in list(studio.scene.objects):
        if part.type!='MESH':continue
        part.select_set(True)
        b.context.view_layer.objects.active=part
        for mod in list(part.modifiers):ops.object.modifier_apply(modifier=mod.name)
        ops.object.transform_apply(location=True,rotation=True,scale=True)
        part.select_set(False)
    for color in studio.paints.values():
        parts=[o for o in studio.scene.objects if o.type=='MESH' and o.parent is None and o.data.materials[0]==color]
        if len(parts)<2:continue
        for part in parts:part.select_set(True)
        b.context.view_layer.objects.active=parts[0]
        ops.object.join()
        ops.object.select_all(action='DESELECT')
    path='bomber-far' if far else 'bomber'
    export('planes/'+path)
    render(path,30,(0,0,1.7))
for far in (False,True):build(far)
